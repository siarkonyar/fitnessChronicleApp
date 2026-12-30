import { useHairlineColor } from "@/components/exercise/useHairlineColor";
import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useWheelScroll } from "@/hooks/useWheelScroll";
import { formatReps } from "@/lib/setValues";
import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
  type AccessibilityActionEvent,
} from "react-native";

/** The selected value in the middle, with two neighbours on each side. */
const VISIBLE_COLUMNS = 5;

const SIZES = {
  medium: {
    wheel: "h-[52px]",
    column: "h-[49px]",
    selected: "text-xl leading-[28px] font-bold tracking-[-0.4px]",
    neighbour: "text-base font-medium tracking-[-0.32px]",
    /** How wide the selected value and its underline are, in columns. */
    selectedColumns: 1,
  },
  large: {
    wheel: "h-[60px]",
    column: "h-[57px]",
    selected: "text-[26px] leading-[32px] font-bold tracking-[-0.52px]",
    neighbour: "text-sm leading-[20px] font-medium tracking-[-0.28px]",
    // One and a half times the room that is left for each neighbour. Columns
    // stay equally wide, so nothing jumps when the selection changes.
    selectedColumns: (1.5 / 5.5) * VISIBLE_COLUMNS,
  },
};

type WheelSize = keyof typeof SIZES;

export interface HorizontalWheelPickerProps {
  items: readonly string[];
  value: string;
  /** Called when a swipe comes to rest on another item, or one is tapped. */
  onChange: (value: string) => void;
  /** The width of a column. By default five fit in the picker's own width. */
  itemWidth?: number;
  /** "large" where the wheel is the only field. */
  size?: WheelSize;
  accessibilityLabel?: string;
}

function WheelLabel({
  item,
  isSelected,
  size,
}: {
  item: string;
  isSelected: boolean;
  size: WheelSize;
}) {
  const theme = useColorScheme() ?? "light";

  return (
    <SkeletonText
      numberOfLines={1}
      className={`text-center tabular-nums ${SIZES[size][isSelected ? "selected" : "neighbour"]}`}
      style={{ color: Colors[theme][isSelected ? "text" : "mutedText"] }}
    >
      {formatReps(item)}
    </SkeletonText>
  );
}

/** Picks one of the items by swiping it to the middle or tapping it. */
export default function HorizontalWheelPicker({
  items,
  value,
  onChange,
  itemWidth,
  size = "medium",
  accessibilityLabel,
}: HorizontalWheelPickerProps) {
  const theme = useColorScheme() ?? "light";
  const line = useHairlineColor();
  const block = useSkeletonBlock();
  const window = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = useState<number | null>(null);

  const width = measuredWidth ?? window.width;
  const columnWidth = itemWidth ?? width / VISIBLE_COLUMNS;
  const sidePadding = Math.max(0, (width - columnWidth) / 2);
  const selectedWidth = columnWidth * SIZES[size].selectedColumns;
  const selectedIndex = items.indexOf(value);

  const select = (index: number) => {
    const item = items[Math.min(Math.max(0, index), items.length - 1)];
    if (item !== undefined && item !== value) onChange(item);
  };

  const { scrollRef, scrollHandlers } = useWheelScroll({
    isMeasured: measuredWidth !== null,
    columnWidth,
    selectedIndex,
    onSettle: select,
  });

  const handleAction = ({ nativeEvent }: AccessibilityActionEvent) =>
    select(selectedIndex + (nativeEvent.actionName === "increment" ? 1 : -1));

  return (
    <View
      className={`overflow-hidden ${SIZES[size].wheel}`}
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
              left: (width - selectedWidth) / 2,
              width: selectedWidth,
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
        {...scrollHandlers}
      >
        {items.map((item, index) => (
          // Not for screen readers, which adjust the wheel as a whole.
          <Pressable
            key={item}
            testID="wheel-column"
            accessible={false}
            importantForAccessibility="no"
            disabled={block !== null}
            onPress={() => select(index)}
            className={`items-center justify-center ${SIZES[size].column}`}
            style={{ width: columnWidth }}
          >
            {/* May be wider than its column, and stays centred on it. */}
            <View
              style={{
                width: index === selectedIndex ? selectedWidth : columnWidth,
              }}
            >
              <WheelLabel
                item={item}
                isSelected={index === selectedIndex}
                size={size}
              />
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
