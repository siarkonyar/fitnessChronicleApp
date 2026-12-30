import type { KeepInView } from "@/hooks/useKeepInView";
import { useLabelEditing } from "@/hooks/useLabelEditing";
import React from "react";
import Card from "../Card";
import { ThemedText } from "../ThemedText";
import { ThemedView } from "../ThemedView";
import { EmptyList } from "../ui/EmptyList";
import LabelList from "./LabelList";

interface UserLabelListProps {
  /** Scrolls the page to an editor that opens, from useKeepInView. */
  keepInView: KeepInView["keep"];
}

export default function UserLabelList({ keepInView }: UserLabelListProps) {
  const editing = useLabelEditing();

  return (
    <Card>
      <ThemedView className="mb-2">
        <ThemedText type="label">LABELS</ThemedText>
        <ThemedText type="subtitle">Your Label Collection</ThemedText>
      </ThemedView>
      <LabelList
        editing={editing}
        onCard
        keepInView={keepInView}
        addControl="button"
        emptyState={
          <EmptyList
            icon="tag"
            title="No labels yet"
            hint="Add a label to organize your training days."
          />
        }
      />
    </Card>
  );
}
