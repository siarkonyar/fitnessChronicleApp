import type { Colors } from "@/constants/Colors";
import { measureHasReps, type Measure } from "@/lib/setValues";
import type { SetSchema } from "@/types/types";
import type { z } from "zod";

export type SetType = z.infer<typeof SetSchema>["setType"];

export interface SetTypeInfo {
  id: SetType;
  /** Letters in the set's mark. Empty for normal sets, which are numbered. */
  mark: string;
  name: string;
  note: string;
  /** The colour token of its tints; normal sets have none. */
  color: keyof typeof Colors.light | null;
}

const INFO: Record<SetType, Omit<SetTypeInfo, "id">> = {
  normal: {
    mark: "",
    name: "Normal",
    note: "Regular working set",
    color: null,
  },
  warmup: {
    mark: "W",
    name: "Warmup",
    note: "Light weight preparation",
    color: "secondary",
  },
  failure: {
    mark: "F",
    name: "Failure",
    note: "Pushed to muscle failure",
    color: "highlight",
  },
  drop: {
    mark: "D",
    name: "Drop",
    note: "Reduce weight and continue",
    color: "accentBlue",
  },
  pr: {
    mark: "PR",
    name: "Personal record",
    note: "New personal best achieved",
    color: "success",
  },
  failedpr: {
    mark: "FPR",
    name: "Failed PR attempt",
    note: "Attempted but couldn’t complete",
    color: "danger",
  },
};

export const getSetType = (id: SetType): SetTypeInfo => ({ id, ...INFO[id] });

/** Every set type, in the order the set type sheet lists them. */
export const SET_TYPES: readonly SetTypeInfo[] = (
  Object.keys(INFO) as SetType[]
).map(getSetType);

/** These say something about the weight, so SetSchema wants one with them. */
const WEIGHT_TYPES: readonly SetType[] = ["drop", "failedpr"];

/** The set types that a set in this unit can have. */
export const setTypesFor = (measure: Measure): readonly SetTypeInfo[] =>
  measureHasReps(measure)
    ? SET_TYPES
    : SET_TYPES.filter(({ id }) => !WEIGHT_TYPES.includes(id));

/**
 * For each set, how many normal sets there are up to and including it, which
 * is the number a normal set shows. Other types do not count.
 */
export function numberNormalSets(
  sets: readonly { setType: SetType }[],
): number[] {
  return sets.map(
    (_, index) =>
      sets.slice(0, index + 1).filter((set) => set.setType === "normal").length,
  );
}
