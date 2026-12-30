import {
  SHEET_MAX_HEIGHT_RATIO,
  sheetHandleIndicatorStyle,
  sheetShadowStyle,
  sheetSurfaceStyle,
} from "@/constants/BottomSheetTheme";
import { InsideBottomSheetProvider } from "@/context/InsideBottomSheetContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useCoverPage } from "@/lib/pageCover";
import {
  BottomSheetModal,
  useBottomSheetModal,
  type BottomSheetModalProps,
} from "@gorhom/bottom-sheet";
import React, { forwardRef, useEffect, useEffectEvent } from "react";
import { BackHandler, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BottomSheetBlurBackdrop from "./ui/BottomSheetBlurBackdrop";

/**
 * Empty snap points put the sheet in dynamic-sizing mode, where it grows to fit
 * its content up to `maxDynamicContentSize`. Shared at module scope so the
 * array identity stays stable across renders.
 */
const DYNAMIC_SNAP_POINTS: (string | number)[] = [];

/** Sheet content mounts when the sheet is presented and unmounts on dismissal. */
function PageCover() {
  useCoverPage();
  return null;
}

/**
 * Lets Android's Back button close the sheet instead of the page behind it.
 * The sheet opened last listens last, and so is asked first. An open keyboard
 * takes the button before any of them.
 */
function CloseOnBack() {
  const { dismiss } = useBottomSheetModal();
  const closeTopSheet = useEffectEvent(() => {
    dismiss();
    return true;
  });

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () =>
      closeTopSheet(),
    );
    return () => subscription.remove();
  }, []);

  return null;
}

export type ThemedBottomSheetModalProps = Omit<
  BottomSheetModalProps,
  "children"
> & {
  children?: React.ReactNode;
};

/**
 * The app's bottom sheet. Wraps `BottomSheetModal` with the shared surface
 * treatment — its own elevated background, rounded and bordered top edge, an
 * upward shadow and a blurred backdrop — so a presented sheet reads as a panel
 * above the page rather than as a lighter patch of it.
 *
 * Also supplies the dynamic-sizing defaults every sheet in the app was passing
 * by hand, and provides `InsideBottomSheetContext` so form primitives nested
 * anywhere inside switch to their bottom-sheet variants.
 *
 * Every default here is overridable: caller styles merge over the shared ones,
 * and caller props win outright.
 */
const ThemedBottomSheetModal = forwardRef<
  BottomSheetModal,
  ThemedBottomSheetModalProps
>(function ThemedBottomSheetModal(
  {
    children,
    index = 0,
    snapPoints = DYNAMIC_SNAP_POINTS,
    maxDynamicContentSize,
    backgroundStyle,
    handleIndicatorStyle,
    style,
    ...rest
  },
  ref,
) {
  const theme = useColorScheme() ?? "light";
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  return (
    <BottomSheetModal
      ref={ref}
      index={index}
      snapPoints={snapPoints}
      // A keyboard pushes the sheet up, but never under the status bar.
      topInset={insets.top}
      maxDynamicContentSize={
        maxDynamicContentSize ?? height * SHEET_MAX_HEIGHT_RATIO
      }
      backdropComponent={BottomSheetBlurBackdrop}
      backgroundStyle={[sheetSurfaceStyle(theme), backgroundStyle]}
      handleIndicatorStyle={[
        sheetHandleIndicatorStyle(theme),
        handleIndicatorStyle,
      ]}
      // Shadow values have no Tailwind equivalent in NativeWind and must be
      // supplied as a style object.
      style={[sheetShadowStyle(theme), style]}
      {...rest}
    >
      <PageCover />
      <CloseOnBack />
      <InsideBottomSheetProvider>{children}</InsideBottomSheetProvider>
    </BottomSheetModal>
  );
});

export default ThemedBottomSheetModal;
