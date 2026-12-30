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
import React, { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  Keyboard,
  View,
  type TextInputProps,
  type ViewInstance,
} from "react-native";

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

type Editor = ReturnType<typeof useLabelEditor>;

interface HeadProps {
  editor: Editor;
  isNew: boolean;
  onCancel: () => void;
}

function EditorHead({ editor, isNew, onCancel }: HeadProps) {
  const theme = useColorScheme() ?? "light";
  const { text } = Colors[theme];

  return (
    <View className="flex-row items-center">
      <SkeletonText
        className="mr-auto pl-[12px] text-base font-semibold"
        style={{ color: text }}
      >
        {isNew ? "New label" : "Edit label"}
      </SkeletonText>
      {!isNew && (
        <IconButton
          icon="delete"
          size={20}
          accessibilityLabel="Delete label"
          color={text}
          disabled={editor.isBusy}
          onPress={editor.confirmRemove}
        />
      )}
      <IconButton
        icon="cancel"
        size={20}
        color={text}
        // What was typed must still be there if saving fails.
        disabled={editor.isBusy}
        onPress={onCancel}
      />
    </View>
  );
}

interface FieldsProps {
  editor: Editor;
  autoFocus: "symbol" | "name" | null;
}

function EditorFields({ editor, autoFocus }: FieldsProps) {
  const theme = useColorScheme() ?? "light";
  const { highlight, text } = Colors[theme];

  return (
    <View className="flex-row gap-[16px] px-[12px] pt-[8px]">
      <Field
        caption="Letter or emoji"
        accessibilityLabel="Symbol, one letter or emoji"
        value={editor.symbol}
        onChangeText={editor.typeSymbol}
        placeholder="A"
        color={highlight}
        isCentered
        autoFocus={autoFocus === "symbol"}
        autoCapitalize="characters"
        autoCorrect={false}
      />
      <Field
        caption="Name"
        accessibilityLabel="Label name"
        value={editor.name}
        onChangeText={editor.typeName}
        placeholder="Leg day"
        color={text}
        autoFocus={autoFocus === "name"}
        maxLength={MAX_NAME_LENGTH}
      />
    </View>
  );
}

function SaveButton({ editor, isNew }: { editor: Editor; isNew: boolean }) {
  return (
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
  );
}

export interface LabelEditorProps {
  isOpen: boolean;
  /** The label to edit. Leave it out for a new one. */
  label?: SavedLabel;
  /** Focus the name of a label, or the symbol of a new one. */
  hasAutoFocus?: boolean;
  /**
   * The editor opened. The view is all of it, at its full height from the
   * start. The function returned is called when it closes.
   */
  onOpen?: (view: ViewInstance) => (() => void) | undefined;
  onType?: () => void;
  onBusyChange: (isBusy: boolean) => void;
  /** Saved or deleted, before onClose. */
  onDone?: () => void;
  /** Cancelled, saved or deleted. */
  onClose: () => void;
}

/** Tells the list where the editor is, for as long as it is open. */
function useOpenView(isOpen: boolean, onOpen: LabelEditorProps["onOpen"]) {
  const view = useRef<ViewInstance>(null);
  const handleOpen = useEffectEvent(() =>
    view.current ? onOpen?.(view.current) : undefined,
  );

  useEffect(() => {
    if (isOpen) return handleOpen();
  }, [isOpen]);

  return view;
}

function EditorForm({
  isOpen,
  label,
  hasAutoFocus = true,
  onOpen,
  onType,
  onBusyChange,
  onDone,
  onClose,
}: LabelEditorProps) {
  const theme = useColorScheme() ?? "light";
  const palette = Colors[theme];
  const block = useSkeletonBlock();
  const view = useOpenView(isOpen, onOpen);
  const isNew = label === undefined;

  const editor = useLabelEditor({
    label,
    onType,
    onBusyChange,
    onDone: () => {
      onDone?.();
      onClose();
    },
  });

  const cancel = () => {
    Keyboard.dismiss();
    onClose();
  };

  return (
    <View
      ref={view}
      className="mb-[8px] px-[8px] pt-[8px] pb-[12px] border-[2px] rounded-[24px]"
      style={{
        backgroundColor: palette.cardBackground,
        borderColor: block?.borderColor ?? palette.highlight,
      }}
    >
      <EditorHead editor={editor} isNew={isNew} onCancel={cancel} />
      <EditorFields
        editor={editor}
        autoFocus={hasAutoFocus ? (isNew ? "symbol" : "name") : null}
      />
      <SaveButton editor={editor} isNew={isNew} />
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

/** The form for a new label or an existing one, sliding open in place. */
export default function LabelEditor(props: LabelEditorProps) {
  // Opened again while it is still closing, it starts afresh all the same.
  const openCount = useOpenCount(props.isOpen);

  return (
    <SlideOpen open={props.isOpen}>
      <EditorForm key={openCount} {...props} />
    </SlideOpen>
  );
}
