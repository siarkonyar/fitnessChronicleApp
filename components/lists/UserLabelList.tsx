import { useLabelEditing } from "@/hooks/useLabelEditing";
import React from "react";
import Card from "../Card";
import { ThemedText } from "../ThemedText";
import { ThemedView } from "../ThemedView";
import LabelList from "./LabelList";

export default function UserLabelList() {
  const editing = useLabelEditing();

  return (
    <Card>
      <ThemedView className="mb-2">
        <ThemedText type="label">LABELS</ThemedText>
        <ThemedText type="subtitle">Your Label Collection</ThemedText>
      </ThemedView>
      <LabelList editing={editing} onCard />
    </Card>
  );
}
