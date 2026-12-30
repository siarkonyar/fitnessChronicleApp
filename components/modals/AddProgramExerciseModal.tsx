import { Button } from "@/components/Button";
import ExerciseNameInput from "@/components/exercise/ExerciseNameInput";
import SetEditor from "@/components/exercise/SetEditor";
import { CalendarIcon } from "@/components/ui/CalendarIcon";
import FormLayout from "@/components/ui/FormLayout";
import SectionHeading from "@/components/ui/SectionHeading";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { SheetModalProvider } from "@/context/SheetBlurTargetContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useOpenCount } from "@/hooks/useOpenCount";
import { useProgramExerciseForm } from "@/hooks/useProgramExerciseForm";
import { exerciseNameError } from "@/lib/exerciseForm";
import type { ProgramExercise } from "@/lib/programForm";
import React, { useRef, useState } from "react";
import {
  Modal,
  Pressable,
  View,
  type ScrollViewInstance,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

interface SheetContentProps {
  /** Counts from 1. */
  dayNumber: number;
  /** The exercise to edit. Without one, the sheet adds a new one. */
  initialExercise?: ProgramExercise;
  onClose: () => void;
  /** Called once, before the sheet closes. */
  onSave: (exercise: ProgramExercise) => void;
}

export interface AddProgramExerciseModalProps extends SheetContentProps {
  visible: boolean;
}

function Header({
  title,
  dayNumber,
  onCancel,
}: {
  title: string;
  dayNumber: number;
  onCancel: () => void;
}) {
  const theme = useColorScheme() ?? "light";

  return (
    <View className="min-h-[50px] flex-row items-center">
      <Pressable
        accessibilityRole="button"
        onPress={onCancel}
        className="min-w-[72px] h-[44px] justify-center active:opacity-70"
      >
        <SkeletonText
          className="text-base font-semibold"
          style={{ color: Colors[theme].text }}
        >
          Cancel
        </SkeletonText>
      </Pressable>
      <SkeletonText
        accessibilityRole="header"
        className="flex-1 text-base font-semibold text-center"
        style={{ color: Colors[theme].mutedText }}
      >
        {title}
      </SkeletonText>
      <View
        accessible
        accessibilityLabel={`Day ${dayNumber}`}
        className="min-w-[72px] items-end"
      >
        <CalendarIcon top="DAY" number={dayNumber} on="row" />
      </View>
    </View>
  );
}

function SheetContent({
  dayNumber,
  initialExercise,
  onClose,
  onSave,
}: SheetContentProps) {
  const form = useProgramExerciseForm(initialExercise);
  const scrollRef = useRef<ScrollViewInstance>(null);
  // The button takes taps until the sheet has slid away.
  const isSaved = useRef(false);
  const [nameError, setNameError] = useState<string>();
  const { isEditing, sets } = form;
  const canSave = sets.sets.length > 0 && form.hasChanged;

  const changeTitle = (title: string) => {
    form.setTitle(title);
    setNameError(undefined);
  };

  const save = () => {
    if (isSaved.current) return;
    const error = exerciseNameError(
      form.title,
      `Enter an exercise name to ${isEditing ? "save" : "add"} it`,
    );
    if (error) {
      setNameError(error);
      scrollRef.current?.scrollTo({ y: 0 });
      return;
    }
    isSaved.current = true;
    onSave(form.exercise);
    onClose();
  };

  return (
    <FormLayout
      scrollRef={scrollRef}
      header={
        <Header
          title={isEditing ? "Edit exercise" : "Add exercise"}
          dayNumber={dayNumber}
          onCancel={onClose}
        />
      }
      action={
        <Button
          type="primary"
          accessibilityRole="button"
          onPress={save}
          disabled={!canSave}
        >
          {isEditing ? "Save changes" : "Add exercise"}
        </Button>
      }
    >
      {/* Above the sets, which its list of names hangs over. */}
      <View className="z-10 mt-[22px]">
        <ExerciseNameInput
          title={form.title}
          setTitle={changeTitle}
          error={nameError}
        />
      </View>
      <View className="mt-[20px] pb-[8px]">
        <SectionHeading>Sets</SectionHeading>
      </View>
      <SetEditor form={sets} measure={form.measure} repsOnly />
    </FormLayout>
  );
}

/** A full-screen sheet to add an exercise to a program day, or to edit one. */
export default function AddProgramExerciseModal({
  visible,
  onClose,
  ...content
}: AddProgramExerciseModalProps) {
  // iOS keeps the content until the sheet has slid away.
  const openCount = useOpenCount(visible);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SheetModalProvider>
          <SheetContent key={openCount} onClose={onClose} {...content} />
        </SheetModalProvider>
      </GestureHandlerRootView>
    </Modal>
  );
}
