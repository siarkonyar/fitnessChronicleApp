import { Button } from "@/components/Button";
import AddProgramDayCard from "@/components/cards/AddProgramDayCard";
import { AddRow } from "@/components/ui/AddRow";
import { FieldError } from "@/components/ui/FieldError";
import FormPage from "@/components/ui/FormPage";
import SectionHeading from "@/components/ui/SectionHeading";
import { SLIDE_END_MS, SlideOpen } from "@/components/ui/SlideOpen";
import { TitleInput } from "@/components/ui/TitleInput";
import { useProgramForm, type ProgramFormState } from "@/hooks/useProgramForm";
import { useSlidingRows } from "@/hooks/useSlidingRows";
import type { ProgramDay } from "@/lib/programForm";
import React, { useEffect, useRef, useState } from "react";
import { Alert, Keyboard, View, type ScrollViewInstance } from "react-native";

export interface ProgramFormProps {
  /** The title of the page. */
  title: string;
  /** One 44 point control at the right of the header. */
  headerRight?: React.ReactNode;
  /** What to start with, like initialDays. Later changes are ignored. */
  initialName?: string;
  initialDays?: readonly ProgramDay[];
  saveLabel: string;
  savingLabel: string;
  /** Shown below the name when it is missing. */
  nameError: string;
  isSaving: boolean;
  /** Turns the button off for a reason of the page's own, besides no days. */
  canSave?: boolean;
  /**
   * Called only for a form with a name and at least one day, and not again
   * before its promise settles.
   */
  onSave: (name: string, days: ProgramDay[]) => Promise<void>;
}

function askToDeleteDay(onDelete: () => void) {
  Keyboard.dismiss();
  Alert.alert("Delete Day", "Are you sure you want to delete this day?", [
    { text: "Cancel", style: "cancel" },
    { text: "Delete", style: "destructive", onPress: onDelete },
  ]);
}

/** The page has its new height once it has not changed for this long. */
const REST_MS = 80;

/** Scrolls to the end once a new day has slid in and the page is at rest. */
function useScrollToNewDay(
  scrollRef: React.RefObject<ScrollViewInstance | null>,
) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const dueAt = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  /** Scrolls after this time, or later if it already waits longer. */
  const scrollAfter = (delay: number) => {
    const now = Date.now();
    dueAt.current = Math.max(dueAt.current, now + delay);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      dueAt.current = 0;
      scrollRef.current?.scrollToEnd({ animated: true });
    }, dueAt.current - now);
  };

  return {
    scrollToNewDay: () => scrollAfter(SLIDE_END_MS),
    /** The day may start to slide late, so its last step counts. */
    handleContentSizeChange: () => {
      if (dueAt.current > 0) scrollAfter(REST_MS);
    },
  };
}

function DayCards({ form }: { form: ProgramFormState }) {
  const { rows, dropRow } = useSlidingRows(form.days);

  return rows.map(({ item: day, number, isNew, isLeaving }) => (
    <SlideOpen
      key={day.id}
      open={!isLeaving}
      appear={isNew}
      onClosed={() => dropRow(day.id)}
    >
      <View className="pb-[10px]">
        <AddProgramDayCard
          number={number}
          day={day}
          onChooseLabel={(label) => form.chooseLabel(day.id, label)}
          onToggleRest={() => form.toggleRestDay(day.id)}
          onSaveExercise={(exerciseId, exercise) =>
            form.saveExercise(day.id, exerciseId, exercise)
          }
          onRemoveExercise={(exerciseId) =>
            form.removeExercise(day.id, exerciseId)
          }
          onDelete={() => askToDeleteDay(() => form.removeDay(day.id))}
        />
      </View>
    </SlideOpen>
  ));
}

/** The page behind Create Program and Edit Program. */
export default function ProgramForm({
  title,
  headerRight,
  initialName,
  initialDays,
  saveLabel,
  savingLabel,
  nameError,
  isSaving,
  canSave = true,
  onSave,
}: ProgramFormProps) {
  const form = useProgramForm(initialName, initialDays);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { scrollToNewDay, handleContentSizeChange } =
    useScrollToNewDay(scrollRef);
  // Two quick taps both arrive before isSaving can turn the button off.
  const isSubmitting = useRef(false);
  const [isNameMissing, setIsNameMissing] = useState(false);

  const changeName = (name: string) => {
    form.setName(name);
    setIsNameMissing(false);
  };

  const addDay = () => {
    form.addDay();
    scrollToNewDay();
  };

  const save = async () => {
    if (isSubmitting.current) return;
    const name = form.name.trim();
    if (!name) {
      setIsNameMissing(true);
      scrollRef.current?.scrollTo({ y: 0 });
      return;
    }
    isSubmitting.current = true;
    try {
      await onSave(name, form.toDays());
    } finally {
      isSubmitting.current = false;
    }
  };

  return (
    <FormPage
      title={title}
      headerRight={headerRight}
      scrollRef={scrollRef}
      onContentSizeChange={handleContentSizeChange}
      action={
        <Button
          type="primary"
          accessibilityRole="button"
          onPress={save}
          disabled={form.days.length === 0 || !canSave || isSaving}
        >
          {isSaving ? savingLabel : saveLabel}
        </Button>
      }
    >
      <View className="mt-[28px]">
        <TitleInput
          accessibilityLabel="Program name"
          placeholder="Program name"
          value={form.name}
          onChangeText={changeName}
        />
        {isNameMissing && <FieldError message={nameError} />}
      </View>
      <View className="pt-[24px] pb-[8px]">
        <SectionHeading>Days</SectionHeading>
      </View>
      <DayCards form={form} />
      <AddRow label="Add day" onPress={addDay} />
    </FormPage>
  );
}
