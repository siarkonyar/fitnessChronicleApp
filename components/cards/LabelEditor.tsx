import { Button } from "@/components/Button";
import { useHairlineColor } from "@/components/exercise/useHairlineColor";
import { ThemedBottomSheetTextInput } from "@/components/ThemedBottomSheetTextInput";
import { ThemedTextInput } from "@/components/ThemedTextInput";
import { IconButton } from "@/components/ui/IconButton";
import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { SlideOpen } from "@/components/ui/SlideOpen";
import { Colors } from "@/constants/Colors";
import { useInsideBottomSheet } from "@/context/InsideBottomSheetContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useLabelEditor } from "@/hooks/useLabelEditor";
import type { SavedLabel } from "@/hooks/useLabelRows";
import React, { useState } from "react";
import { Keyboard, View, type TextInputProps } from "react-native";

const MAX_NAME_LENGTH = 100;

interface FieldProps extends TextInputProps {
  caption: string;
  color: string;
  isCentered?: boolean;
}

/** A large text field over a rule, which is orange while it has the focus. */
function Field({ caption, color, isCentered = false, ...input }: FieldProps) {
  const theme = useColorScheme() ?? "light";
  const palette = Colors[theme];
  const line = useHairlineColor();
  const [isFocused, setIsFocused] = useState(false);
  const TextInput = useInsideBottomSheet()
    ? ThemedBottomSheetTextInput
    : ThemedTextInput;

  return (
    <View className={isCentered ? "w-[64px]" : "flex-1 min-w-0"}>
      <TextInput
        {...input}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholderTextColor={`${palette.text}${theme === "dark" ? "52" : "4D"}`}
        selectionColor={palette.highlight}
        cursorColor={palette.highlight}
        returnKeyType="done"
        className={`h-[56px] p-0 border-b-[3px] text-4xl font-bold ${isCentered ? "text-center" : "tracking-[-1.26px]"}`}
        style={{ color, borderColor: isFocused ? palette.highlight : line }}
      />
      <SkeletonText
        className={`pt-[6px] text-sm leading-[20px] ${isCentered ? "text-center" : ""}`}
        style={{ color: palette.mutedText }}
      >
        {caption}
      </SkeletonText>
    </View>
  );
}

interface FormProps {
  /** The label to edit. Leave it out for a new one. */
  label?: SavedLabel;
  /** Focus the name of a label, or the symbol of a new one. */
  hasAutoFocus?: boolean;
  /** Cancelled, saved or deleted. */
  onClose: () => void;
}

function EditorForm({ label, hasAutoFocus = true, onClose }: FormProps) {
  const theme = useColorScheme() ?? "light";
  const palette = Colors[theme];
  const block = useSkeletonBlock();
  const editor = useLabelEditor(label, onClose);
  const isNew = label === undefined;

  const cancel = () => {
    Keyboard.dismiss();
    onClose();
  };

  return (
    <View
      className="mb-[8px] px-[8px] pt-[8px] pb-[12px] border-[2px] rounded-[24px]"
      style={{
        backgroundColor: palette.cardBackground,
        borderColor: block?.borderColor ?? palette.highlight,
      }}
    >
      <View className="flex-row items-center">
        <SkeletonText
          className="mr-auto pl-[12px] text-base font-semibold"
          style={{ color: palette.text }}
        >
          {isNew ? "New label" : "Edit label"}
        </SkeletonText>
        {!isNew && (
          <IconButton
            icon="delete"
            accessibilityLabel="Delete label"
            color={palette.text}
            disabled={editor.isBusy}
            onPress={editor.confirmRemove}
          />
        )}
        <IconButton icon="cancel" color={palette.text} onPress={cancel} />
      </View>
      <View className="flex-row gap-[16px] px-[12px] pt-[8px]">
        <Field
          caption="Letter or emoji"
          accessibilityLabel="Symbol, one letter or emoji"
          value={editor.symbol}
          onChangeText={editor.typeSymbol}
          placeholder="A"
          color={palette.highlight}
          isCentered
          autoFocus={hasAutoFocus && isNew}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <Field
          caption="Name"
          accessibilityLabel="Label name"
          value={editor.name}
          onChangeText={editor.setName}
          placeholder="Leg day"
          color={palette.text}
          autoFocus={hasAutoFocus && !isNew}
          maxLength={MAX_NAME_LENGTH}
        />
      </View>
      <View className="px-[4px] pt-[16px]">
        <Button
          type="primary"
          accessibilityRole="button"
          accessibilityState={{ busy: editor.isBusy }}
          disabled={!editor.canSave}
          onPress={editor.save}
          // Lower than the button's own size, which a class cannot override.
          style={{ minHeight: 48, borderRadius: 24 }}
        >
          {isNew ? "Add label" : "Save label"}
        </Button>
      </View>
    </View>
  );
}

/** How often something has been opened, counting while it renders. */
function useOpenCount(isOpen: boolean): number {
  const [seen, setSeen] = useState({ isOpen, count: 0 });
  if (seen.isOpen !== isOpen) {
    setSeen({ isOpen, count: seen.count + (isOpen ? 1 : 0) });
  }
  return seen.count;
}

export interface LabelEditorProps extends FormProps {
  isOpen: boolean;
}

/** The form for a new label or an existing one, sliding open in place. */
export default function LabelEditor({ isOpen, ...form }: LabelEditorProps) {
  // Opened again while it is still closing, it starts afresh all the same.
  const openCount = useOpenCount(isOpen);

  return (
    <SlideOpen open={isOpen}>
      <EditorForm key={openCount} {...form} />
    </SlideOpen>
  );
}
