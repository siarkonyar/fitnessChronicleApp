import ExerciseNameSuggestions from "@/components/exercise/ExerciseNameSuggestions";
import { FieldError } from "@/components/ui/FieldError";
import { TitleInput } from "@/components/ui/TitleInput";
import { queryKeys } from "@/constants/QueryKeys";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { deleteExerciseName } from "@/lib/firebase/exercise";
import { exerciseNamesQuery } from "@/lib/queries/exercise";
import { toStoredName } from "@/lib/exerciseNames";
import { toTitleCase } from "@/lib/utils";
import { MAX_EXERCISE_NAME_LENGTH } from "@/types/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useMemo, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, View } from "react-native";
import exerciseNames from "../../types/exercise_names_master.json";

/** How many names each group of the list shows. */
const MAX_NAMES = 8;
/** Lets a tap on the list land before losing the focus closes it. */
const CLOSE_DELAY_MS = 150;

export interface ExerciseNameInputProps {
  /** Shown as it is. Give a stored, lower-case name in title case. */
  title: string;
  setTitle: (title: string) => void;
  /** What is wrong with the name, shown below it. */
  error?: string;
}

/** The names that contain the search, the closest in length first. */
const matchNames = (names: readonly string[], search: string): string[] =>
  names
    .filter((name) => name.toLowerCase().includes(search))
    .sort((a, b) => a.length - b.length || a.localeCompare(b))
    .slice(0, MAX_NAMES);

/** The names to offer for what has been typed, and a way to forget one. */
function useNameSuggestions(title: string) {
  // Names deleted from the suggestions, hidden at once rather than after the
  // exercise-name query refetches.
  const [deletedNames, setDeletedNames] = useState<string[]>([]);
  const queryClient = useQueryClient();
  const { handleMutationError } = useServerErrorHandler();

  const { data } = useQuery(exerciseNamesQuery);

  const { mutate: deleteName } = useMutation({
    mutationFn: deleteExerciseName,
    onError: (error, name) => {
      setDeletedNames((prev) => prev.filter((deleted) => deleted !== name));
      handleMutationError(error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.exerciseNames.all,
      });
    },
  });

  // Both lists follow from what has been typed, so they are computed here
  // rather than copied into state by an effect.
  const search = title.trim().length > 0 ? title.toLowerCase() : null;

  const builtIn = useMemo(
    () => (search === null ? [] : matchNames(exerciseNames, search)),
    [search],
  );

  const saved = useMemo(() => {
    if (search === null || !Array.isArray(data)) return [];
    // Old versions kept capital letters, so one name can be stored twice.
    const names = new Set(data.map((item) => toStoredName(item.name)));
    return matchNames(
      [...names].filter((name) => !deletedNames.includes(name)),
      search,
    );
  }, [search, data, deletedNames]);

  const removeSaved = (name: string) => {
    setDeletedNames((prev) => [...prev, name]);
    deleteName(name);
  };

  return { saved, builtIn, removeSaved };
}

/** The exercise's name as a large title that can be typed or picked. */
export default function ExerciseNameInput({
  title,
  setTitle,
  error,
}: ExerciseNameInputProps) {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const { saved, builtIn, removeSaved } = useNameSuggestions(title);

  // Typing happens only while the field is focused, so it opens the list;
  // the list itself stays hidden while it has nothing to show.
  const handleTitleChange = (text: string) => {
    setTitle(text);
    setShowSuggestions(true);
  };

  const handlePick = (name: string) => {
    setTitle(toTitleCase(name));
    setShowSuggestions(false);
    Keyboard.dismiss();
  };

  const handleFocus = () => {
    setIsFocused(true);
    setShowSuggestions(true);
  };

  const handleBlur = () => {
    setIsFocused(false);
    setTimeout(() => setShowSuggestions(false), CLOSE_DELAY_MS);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="relative"
    >
      <View>
        <TitleInput
          accessibilityLabel="Exercise name"
          // Capitalised for show only. Not with textTransform: iOS writes its
          // result into the field, turns "DB" into "Db", and reports that back
          // as typed.
          value={isFocused ? title : toTitleCase(title)}
          onChangeText={handleTitleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder="Exercise name"
          maxLength={MAX_EXERCISE_NAME_LENGTH}
        />
        {showSuggestions && saved.length + builtIn.length > 0 && (
          <ExerciseNameSuggestions
            saved={saved}
            builtIn={builtIn}
            onPick={handlePick}
            onRemoveSaved={removeSaved}
          />
        )}
      </View>
      {error !== undefined && <FieldError message={error} />}
    </KeyboardAvoidingView>
  );
}
