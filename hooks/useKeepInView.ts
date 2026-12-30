import { SLIDE_END_MS } from "@/components/ui/SlideOpen";
import { offsetToShow } from "@/lib/scrollIntoView";
import { useEffect, useEffectEvent, useRef, type RefObject } from "react";
import {
  Keyboard,
  type LayoutChangeEvent,
  type ScrollViewInstance,
  type ViewInstance,
} from "react-native";

/** A page that moves with the keyboard is laid out again on every frame. */
const REST_MS = 50;

export interface KeepInViewOptions {
  /** How much of the page's start is covered, such as by a glass header. */
  topInset?: number;
  /** How much of the page's end is covered, such as by the tab bar. */
  bottomInset?: number;
  /** The keyboard covers the page. A sheet gets smaller instead. */
  isKeyboardOver?: boolean;
  /**
   * The page is in a sheet, which takes back any scrolling while it opens.
   * Nothing is scrolled to before onSheetChange says that it is open.
   */
  isInSheet?: boolean;
}

export interface KeepInView {
  /**
   * Scrolls to a panel that opens, and again whenever the keyboard takes its
   * room, until the returned function is called. With `now` off it waits for
   * the keyboard.
   */
  keep: (panel: ViewInstance, options: { now: boolean }) => () => void;
  /** For the scroll view. */
  onLayout: (event: LayoutChangeEvent) => void;
  /** For the sheet around the scroll view, with `isInSheet`. */
  onSheetChange: (index: number) => void;
}

const frameOf = (view: Pick<ViewInstance, "measureInWindow">) =>
  new Promise<{ y: number; height: number }>((resolve) => {
    view.measureInWindow((_x, y, _width, height) => resolve({ y, height }));
  });

/** Where to scroll the page to show the panel, or null to leave it. */
async function measureOffset(
  panel: ViewInstance,
  page: ScrollViewInstance,
  content: Pick<ViewInstance, "measureInWindow">,
  { topInset = 0, bottomInset = 0, isKeyboardOver = false }: KeepInViewOptions,
) {
  const [panelFrame, pageFrame, contentFrame] = await Promise.all(
    [panel, page, content].map(frameOf),
  );
  const pageEnd = pageFrame.y + pageFrame.height;
  const keyboard = isKeyboardOver ? Keyboard.metrics() : undefined;
  const covered = keyboard?.height ? pageEnd - keyboard.screenY : 0;

  return offsetToShow({
    top: panelFrame.y - contentFrame.y,
    height: panelFrame.height,
    offset: pageFrame.y - contentFrame.y,
    covered: topInset,
    visible: pageFrame.height - topInset - Math.max(bottomInset, covered),
  });
}

/** Keeps one open panel of a scroll view in sight, such as an editor. */
export function useKeepInView(
  scrollRef: RefObject<ScrollViewInstance | null>,
  options: KeepInViewOptions = {},
): KeepInView {
  const panelRef = useRef<ViewInstance | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const dueAt = useRef(0);
  const height = useRef(0);
  const isOpening = useRef(options.isInSheet ?? false);
  const isWaiting = useRef(false);

  const show = async () => {
    if (isOpening.current) {
      isWaiting.current = true;
      return;
    }
    const panel = panelRef.current;
    const page = scrollRef.current;
    const content = page?.getInnerViewRef();
    if (!panel || !page || !content) return;

    const y = await measureOffset(panel, page, content, options);
    // It may have closed by now.
    if (y === null || panelRef.current !== panel) return;
    page.scrollTo({ y, animated: true });
  };

  /** Shows the panel after this time, or later if it already waits longer. */
  const showAfter = (delay: number) => {
    const now = Date.now();
    dueAt.current = Math.max(dueAt.current, now + delay);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void show(), dueAt.current - now);
  };

  const stop = () => {
    clearTimeout(timer.current);
    dueAt.current = 0;
    isWaiting.current = false;
    panelRef.current = null;
  };

  const handleKeyboard = useEffectEvent(() => {
    if (panelRef.current) showAfter(REST_MS);
  });
  const handleGone = useEffectEvent(stop);

  useEffect(() => {
    const subscription = Keyboard.addListener("keyboardDidShow", () =>
      handleKeyboard(),
    );
    return () => {
      subscription.remove();
      handleGone();
    };
  }, []);

  return {
    keep: (panel, { now }) => {
      stop();
      panelRef.current = panel;
      if (now) showAfter(SLIDE_END_MS);
      return () => {
        if (panelRef.current === panel) stop();
      };
    },
    onLayout: ({ nativeEvent }) => {
      const isSmaller = nativeEvent.layout.height < height.current;
      height.current = nativeEvent.layout.height;
      if (isSmaller && panelRef.current) showAfter(REST_MS);
    },
    onSheetChange: (index) => {
      isOpening.current = index < 0;
      if (isOpening.current || !isWaiting.current) return;
      isWaiting.current = false;
      if (panelRef.current) showAfter(REST_MS);
    },
  };
}
