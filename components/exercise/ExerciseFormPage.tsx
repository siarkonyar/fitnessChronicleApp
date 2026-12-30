import { Button } from "@/components/Button";
import ExerciseNameInput from "@/components/exercise/ExerciseNameInput";
import PreviousSessions, {
  type Session,
} from "@/components/exercise/PreviousSessions";
import SetEditor from "@/components/exercise/SetEditor";
import UnitToggle from "@/components/exercise/UnitToggle";
import FormPage from "@/components/ui/FormPage";
import SectionHeading from "@/components/ui/SectionHeading";
import {
  SAMPLE_EXERCISE_LOGS,
  SAMPLE_FORM_SETS,
} from "@/constants/skeletonSamples";
import type { ExerciseForm } from "@/hooks/useExerciseForm";
import {
  exerciseNameError,
  toExerciseLog,
  type ExerciseLog,
} from "@/lib/exerciseForm";
import React, { useRef, useState } from "react";
import { Alert, Keyboard, View, type ScrollViewInstance } from "react-native";

export interface ExerciseFormPageProps {
  title: string;
  form: ExerciseForm;
  saveLabel: string;
  savingLabel: string;
  /** Shown below the name when it is missing. */
  missingNameError: string;
  isSaving: boolean;
  /** Turns the button off for a reason of the page's own, besides no sets. */
  canSave?: boolean;
  /**
   * Called only for a form with a valid name and at least one set, and not again
   * before its promise settles.
   */
  onSave: (exercise: ExerciseLog) => Promise<void>;
  /** Previous sessions can be copied into the form. */
  copyable?: boolean;
  /** Draws the page as a skeleton while the exercise loads. */
  isLoading?: boolean;
}

/** Copies the session's sets, asking first when that would replace others. */
function copySession(form: ExerciseForm, session: Session, onDone: () => void) {
  const copy = () => {
    form.loadSets(session.sets);
    onDone();
  };

  Keyboard.dismiss();
  if (form.sets.sets.length === 0) {
    copy();
    return;
  }
  Alert.alert(
    "Replace your sets?",
    "The sets of this session will replace the ones you entered.",
    [
      { text: "Cancel", style: "cancel" },
      { text: "Replace", style: "destructive", onPress: copy },
    ],
  );
}

function SetsSection({
  form,
  isLoading,
}: Pick<ExerciseFormPageProps, "form" | "isLoading">) {
  const { measure, setMeasure, sets } = form;

  return (
    <>
      <View className="mt-[20px] min-h-[52px] pb-[8px] flex-row items-center justify-between">
        <SectionHeading>Sets</SectionHeading>
        {(measure === "kg" || measure === "lbs") && (
          <UnitToggle value={measure} onChange={setMeasure} />
        )}
      </View>
      <SetEditor
        form={
          isLoading ? { ...sets, sets: SAMPLE_FORM_SETS, openId: null } : sets
        }
        measure={measure}
      />
    </>
  );
}

/** The page behind Log Exercise and Edit Exercise. */
export default function ExerciseFormPage({
  title,
  form,
  saveLabel,
  savingLabel,
  missingNameError,
  isSaving,
  canSave = true,
  onSave,
  copyable = false,
  isLoading = false,
}: ExerciseFormPageProps) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  // Two quick taps both arrive before isSaving can turn the button off.
  const isSubmitting = useRef(false);
  const [nameError, setNameError] = useState<string>();
  const hasSets = form.sets.sets.length > 0;

  const scrollToTop = () => scrollRef.current?.scrollTo({ y: 0 });

  const changeTitle = (text: string) => {
    form.setTitle(text);
    setNameError(undefined);
  };

  const save = async () => {
    if (isSubmitting.current) return;
    const error = exerciseNameError(form.title, missingNameError);
    if (error) {
      setNameError(error);
      scrollToTop();
      return;
    }
    isSubmitting.current = true;
    try {
      await onSave(toExerciseLog(form.title, form.sets.sets, form.measure));
    } finally {
      isSubmitting.current = false;
    }
  };

  return (
    <FormPage
      title={title}
      isLoading={isLoading}
      scrollRef={scrollRef}
      action={
        <Button
          type="primary"
          accessibilityRole="button"
          onPress={save}
          disabled={!hasSets || !canSave || isSaving}
        >
          {isSaving ? savingLabel : saveLabel}
        </Button>
      }
    >
      {/* Above the sets, which its list of names hangs over. */}
      <View className="z-10 mt-[28px]">
        <ExerciseNameInput
          title={isLoading ? SAMPLE_EXERCISE_LOGS[0].activity : form.title}
          setTitle={changeTitle}
          error={nameError}
        />
      </View>

      <SetsSection form={form} isLoading={isLoading} />

      {form.title.trim().length > 0 && (
        <PreviousSessions
          title={form.title}
          onCopy={
            copyable
              ? (session) => copySession(form, session, scrollToTop)
              : undefined
          }
        />
      )}
    </FormPage>
  );
}
