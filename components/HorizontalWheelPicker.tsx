import { useHairlineColor } from "@/components/exercise/useHairlineColor";
import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { formatReps } from "@/lib/setValues";
import React, { useEffect, useRef, useState } from "react";
import {
  ScrollView,
  useWindowDimensions,
  View,
  type AccessibilityActionEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from "react-native";

/** The selected value in the middle, with two neighbours on each side. */
const VISIBLE_COLUMNS = 5;

export interface HorizontalWheelPickerProps {
  items: readonly string[];
  value: string;
  /** Called when the wheel comes to rest on another item. */
  onChange: (value: string) => void;
  /** The width of a column. By default five fit in the picker's own width. */
  itemWidth?: number;
  accessibilityLabel?: string;
}

function WheelLabel({
  item,
  isSelected,
}: {
  item: string;
  isSelected: boolean;
}) {
  const theme = useColorScheme() ?? "light";

  return (
    <SkeletonText
      numberOfLines={1}
      className={
        isSelected
          ? "text-xl leading-[28px] font-bold tracking-[-0.4px] tabular-nums"
          : "text-base font-medium tracking-[-0.32px] tabular-nums"
      }
      style={{ color: Colors[theme][isSelected ? "text" : "mutedText"] }}
    >
      {formatReps(item)}
    </SkeletonText>
  );
}

/** Picks one of the items by swiping it to the middle. */
export default function HorizontalWheelPicker({
  items,
  value,
  onChange,
  itemWidth,
  accessibilityLabel,
}: HorizontalWheelPickerProps) {
  const theme = useColorScheme() ?? "light";
  const line = useHairlineColor();
  const block = useSkeletonBlock();
  const window = useWindowDimensions();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [measuredWidth, setMeasuredWidth] = useState<number | null>(null);

  const width = measuredWidth ?? window.width;
  const columnWidth = itemWidth ?? width / VISIBLE_COLUMNS;
  const sidePadding = Math.max(0, (width - columnWidth) / 2);
  const selectedIndex = items.indexOf(value);

  // Follows the value, with a visible move only when the value itself changed.
  const shownIndex = useRef(-1);
  useEffect(() => {
    if (selectedIndex === -1) return;
    const animated =
      shownIndex.current !== -1 && shownIndex.current !== selectedIndex;
    shownIndex.current = selectedIndex;

    const frame = requestAnimationFrame(() =>
      scrollRef.current?.scrollTo({ x: selectedIndex * columnWidth, animated }),
    );
    return () => cancelAnimationFrame(frame);
  }, [selectedIndex, columnWidth]);

  const select = (index: number) => {
    const item = items[Math.min(Math.max(0, index), items.length - 1)];
    if (item !== undefined && item !== value) onChange(item);
  };

  const handleSettle = ({
    nativeEvent,
  }: NativeSyntheticEvent<NativeScrollEvent>) =>
    select(Math.round(nativeEvent.contentOffset.x / columnWidth));

  const handleAction = ({ nativeEvent }: AccessibilityActionEvent) =>
    select(selectedIndex + (nativeEvent.actionName === "increment" ? 1 : -1));

  return (
    <View
      className="h-[52px] overflow-hidden"
      style={block}
      onLayout={({ nativeEvent }) =>
        setMeasuredWidth(nativeEvent.layout.width || null)
      }
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: value }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={handleAction}
    >
      <View
        className="absolute left-0 right-0 bottom-0 h-[3px]"
        style={[{ backgroundColor: line }, block]}
      />
      {selectedIndex !== -1 && (
        <View
          testID="wheel-selection"
          className="absolute bottom-0 h-[3px]"
          style={[
            {
              left: sidePadding,
              width: columnWidth,
              backgroundColor: Colors[theme].highlight,
            },
            block,
          ]}
        />
      )}
      <ScrollView
        ref={scrollRef}
        testID="wheel-scroll"
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        decelerationRate="fast"
        snapToOffsets={items.map((_, index) => index * columnWidth)}
        contentContainerStyle={{ paddingHorizontal: sidePadding }}
        onMomentumScrollEnd={handleSettle}
      >
        {items.map((item, index) => (
          <View
            key={item}
            testID="wheel-column"
            className="h-[49px] items-center justify-center"
            style={{ width: columnWidth }}
          >
            <WheelLabel item={item} isSelected={index === selectedIndex} />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
