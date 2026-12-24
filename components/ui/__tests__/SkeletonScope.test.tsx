/** Skeleton mode: the real components, painted as blocks while loading. */
import { Button } from "@/components/Button";
import { ThemedText } from "@/components/ThemedText";
import {
  SkeletonScope,
  useIsSkeleton,
  useSkeletonPulse,
} from "@/components/ui/SkeletonScope";
import {
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react-native";
import React, { useState } from "react";
import {
  AccessibilityInfo,
  NativeModules,
  Pressable,
  Text,
} from "react-native";
import { layoutOf, readableText, type RenderedTree } from "./skeletonTestUtils";

const tree = () => screen.toJSON() as unknown as RenderedTree;

function Counter() {
  const [count, setCount] = useState(0);
  return (
    <Pressable onPress={() => setCount(count + 1)}>
      <ThemedText>{`count:${count}`}</ThemedText>
    </Pressable>
  );
}

function Mode() {
  return <Text>{useIsSkeleton() ? "skeleton" : "content"}</Text>;
}

const page = (loading: boolean) => (
  <SkeletonScope loading={loading}>
    <ThemedText type="title">
      Title <ThemedText>nested</ThemedText>
    </ThemedText>
    <Button onPress={() => undefined}>Save</Button>
  </SkeletonScope>
);

test("hides every piece of text while loading and shows it afterwards", async () => {
  const view = await render(page(true));
  expect(readableText(tree())).toEqual([]);

  await view.rerender(page(false));
  expect(readableText(tree())).toEqual(["Title ", "nested", "Save"]);
});

test("reports text that skips the skeleton-aware components", async () => {
  await render(
    <SkeletonScope loading>
      <Text>forgotten</Text>
    </SkeletonScope>,
  );

  expect(readableText(tree())).toEqual(["forgotten"]);
});

test("keeps the same layout in both states", async () => {
  const view = await render(page(true));
  const loading = layoutOf(tree());

  await view.rerender(page(false));

  expect(loading).toEqual(layoutOf(tree()));
});

test("announces loading once and hides the blocks from screen readers", async () => {
  await render(page(true));

  expect(screen.getByLabelText("Loading")).toBeTruthy();
  expect(screen.queryByText("Save")).toBeNull();
  expect(
    screen.getByText("Save", { includeHiddenElements: true }),
  ).toBeTruthy();
});

test("announces the start of loading once, however many scopes load", async () => {
  const announce = jest.mocked(AccessibilityInfo.announceForAccessibility);
  announce.mockClear();
  const nested = (loading: boolean) => (
    <SkeletonScope loading={loading}>
      <SkeletonScope loading={loading}>
        <ThemedText>Title</ThemedText>
      </SkeletonScope>
    </SkeletonScope>
  );

  const view = await render(nested(true));
  await view.rerender(nested(false));

  expect(announce.mock.calls).toEqual([["Loading"]]);
});

test("ignores presses while loading", async () => {
  const onPress = jest.fn();
  await render(
    <SkeletonScope loading>
      <Button onPress={onPress}>Save</Button>
    </SkeletonScope>,
  );

  await fireEvent.press(
    screen.getByText("Save", { includeHiddenElements: true }),
  );

  expect(onPress).not.toHaveBeenCalled();
});

test("keeps component state when loading ends", async () => {
  const counter = (loading: boolean) => (
    <SkeletonScope loading={loading}>
      <Counter />
    </SkeletonScope>
  );
  const view = await render(counter(false));
  await fireEvent.press(screen.getByText("count:0"));

  await view.rerender(counter(true));
  await view.rerender(counter(false));

  expect(screen.getByText("count:1")).toBeTruthy();
});

test("stays a skeleton inside a loading parent", async () => {
  await render(
    <SkeletonScope loading>
      <SkeletonScope loading={false}>
        <Mode />
      </SkeletonScope>
    </SkeletonScope>,
  );

  expect(
    screen.getByText("skeleton", { includeHiddenElements: true }),
  ).toBeTruthy();
});

test("returns to full opacity when a fade reports its end late", async () => {
  // Like the native side, and unlike the default mock, each animation reports
  // the value it ended on. The test decides when.
  const reports: (() => void)[] = [];
  jest
    .mocked(NativeModules.NativeAnimatedModule.startAnimatingNode)
    .mockImplementation(
      (
        _id: number,
        _node: number,
        { toValue }: { toValue: number },
        onEnd: (result: { finished: boolean; value: number }) => void,
      ) => reports.push(() => onEnd({ finished: true, value: toValue })),
    );
  const { result, rerender } = await renderHook(
    ({ isActive }: { isActive: boolean }) => useSkeletonPulse(isActive),
    { initialProps: { isActive: true } },
  );
  await waitFor(() => expect(reports).toHaveLength(1));

  await rerender({ isActive: false });
  reports[0]();
  await waitFor(() => expect(reports).toHaveLength(2));
  reports[1]();

  expect(JSON.stringify(result.current)).toBe("1");
});
