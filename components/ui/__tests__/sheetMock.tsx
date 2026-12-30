/**
 * A stand-in for ThemedBottomSheetModal that draws the head, the content and
 * the footer where the real sheet does, and only while it is presented. Use:
 *
 *   jest.mock("@/components/ThemedBottomSheetModal", () =>
 *     jest.requireActual("@/components/ui/__tests__/sheetMock"));
 */
import type { ThemedBottomSheetModalProps } from "@/components/ThemedBottomSheetModal";
import { InsideBottomSheetProvider } from "@/context/InsideBottomSheetContext";
import React, { useImperativeHandle, useState } from "react";

type MockSheetProps = Pick<
  ThemedBottomSheetModalProps,
  "children" | "handleComponent" | "footerComponent" | "onDismiss"
> & { ref?: React.Ref<unknown> };

export default function MockSheet({
  ref,
  children,
  handleComponent,
  footerComponent,
  onDismiss,
}: MockSheetProps) {
  const [isShown, setIsShown] = useState(false);
  useImperativeHandle(ref, () => ({
    present: () => setIsShown(true),
    dismiss: () => {
      setIsShown(false);
      if (isShown) onDismiss?.();
    },
  }));
  if (!isShown) return null;

  const Handle = handleComponent as React.ComponentType;
  const Footer = footerComponent as React.ComponentType;
  return (
    <InsideBottomSheetProvider>
      <Handle />
      {children}
      <Footer />
    </InsideBottomSheetProvider>
  );
}
