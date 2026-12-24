/**
 * Replaces the types bundled with @react-native-masked-view/masked-view 0.3.2
 * (the latest). They extend React Native's `NativeMethods`, which 0.87 removed,
 * so `MaskedView` no longer type-checks as a component. Delete this file once
 * masked-view publishes types that work without `NativeMethods`.
 *
 * Keep this file free of top-level imports: they would turn it into a module
 * augmentation, which cannot replace the bundled default export.
 */
declare module "@react-native-masked-view/masked-view" {
  import type { ComponentType, ReactElement } from "react";
  import type { ViewProps } from "react-native";

  export interface MaskedViewProps extends ViewProps {
    maskElement: ReactElement;
    androidRenderingMode?: "software" | "hardware";
  }

  const MaskedView: ComponentType<MaskedViewProps>;
  export default MaskedView;
}
