/** The sets of an exercise form: closed rows, the open one, and "Add set". */
import SetEditor from "@/components/exercise/SetEditor";
import {
  accentedElements,
  readableText,
  type RenderedTree,
} from "@/components/ui/__tests__/skeletonTestUtils";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { useExerciseSets, type SavedSet } from "@/hooks/useExerciseSets";
import type { Measure } from "@/lib/setValues";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import React from "react";

const mockGetDefaultRepType = jest.fn();
jest.mock("@/lib/offlineStorage", () => ({
  getDefaultRepType: () => mockGetDefaultRepType(),
}));
jest.mock("react-native-reanimated", () =>
  jest.requireActual("@/components/ui/__tests__/reanimatedMock"),
);
jest.mock("@gorhom/bottom-sheet", () =>
  jest.requireActual("@gorhom/bottom-sheet/mock"),
);
// Shows its content only once presented, as the real sheet does.
jest.mock("@/components/ThemedBottomSheetModal", () => {
  const { forwardRef, useImperativeHandle, useState } =
    jest.requireActual("react");
  return forwardRef(function MockSheet(
    { children }: { children: React.ReactNode },
    ref: React.Ref<unknown>,
  ) {
    const [isShown, setIsShown] = useState(false);
    useImperativeHandle(ref, () => ({
      present: () => setIsShown(true),
      dismiss: () => setIsShown(false),
    }));
    return isShown ? children : null;
  });
});
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 34, left: 0, right: 0 }),
}));
jest.mock("@expo/vector-icons", () => ({
  Feather: () => null,
  FontAwesome6: () => null,
}));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

const SAVED: SavedSet[] = [
  { setType: "warmup", value: "40", reps: "12-15" },
  { setType: "normal", value: "60", reps: "9-10" },
  { setType: "normal", value: "62.5", reps: "7-8" },
];

/** The hidden text that gives a number's field its width. */
const widthOf = (index: number) =>
  screen.getAllByTestId("number-width", { includeHiddenElements: true })[index]
    .props.children;

interface FormProps {
  saved?: SavedSet[];
  measure?: Measure;
  repsOnly?: boolean;
}

function Form({ saved = SAVED, measure = "kg", repsOnly }: FormProps) {
  const form = useExerciseSets(saved);
  return <SetEditor form={form} measure={measure} repsOnly={repsOnly} />;
}

async function renderForm(props: FormProps = {}) {
  await render(<Form {...props} />);
  await act(async () => {});
}

const rows = () => screen.getAllByTestId("set-card");
const openRow = (index: number) =>
  fireEvent.press(screen.getAllByTestId("set-row-closed")[index]);

beforeEach(() => {
  mockGetDefaultRepType.mockResolvedValue(false);
});

test("lists the sets, numbering only the normal ones", async () => {
  await renderForm();

  expect(rows()).toHaveLength(3);
  for (const text of ["W", "1", "2", "40", "60", "62.5", "12–15", "9–10"]) {
    expect(screen.getByText(text)).toBeTruthy();
  }
  expect(screen.queryByLabelText("Weight")).toBeNull();
});

test("tints a typed row and leaves a normal one plain", async () => {
  await renderForm();

  expect(rows()[0]).toHaveStyle({
    backgroundColor: `${Colors.light.secondary}24`,
  });
  expect(rows()[1]).toHaveStyle({
    backgroundColor: Colors.light.cardBackground,
  });
});

test("opens one set at a time", async () => {
  await renderForm();

  await openRow(1);
  expect(screen.getByLabelText("Weight").props.value).toBe("60");
  expect(rows()[1]).toHaveStyle({ borderColor: Colors.light.highlight });

  // The open set has no closed row, so this is the third set.
  await openRow(1);
  expect(screen.getByLabelText("Weight").props.value).toBe("62.5");
});

test("adds an empty set and opens it", async () => {
  await renderForm({ saved: [] });

  await fireEvent.press(screen.getByRole("button", { name: "Add set" }));

  expect(rows()).toHaveLength(1);
  expect(screen.getByLabelText("Weight").props.value).toBe("0");
  expect(screen.getByText("Normal")).toBeTruthy();
});

test("copies and removes the open set", async () => {
  await renderForm();
  await openRow(0);

  await fireEvent.press(screen.getByRole("button", { name: "Copy set" }));
  expect(rows()).toHaveLength(4);
  expect(screen.getByLabelText("Weight").props.value).toBe("40");

  await fireEvent.press(screen.getByRole("button", { name: "Remove set" }));
  expect(rows()).toHaveLength(3);
  expect(screen.queryByLabelText("Weight")).toBeNull();
});

test("keeps to the number rules while typing a weight", async () => {
  await renderForm();
  await openRow(1);
  const weight = screen.getByLabelText("Weight");

  await fireEvent(weight, "focus");
  expect(screen.getByLabelText("Weight").props.value).toBe("");

  await fireEvent.changeText(weight, "82.5");
  await fireEvent.changeText(weight, "1000");
  expect(screen.getByLabelText("Weight").props.value).toBe("82.5");

  await fireEvent.changeText(weight, "");
  await fireEvent(weight, "blur");
  expect(screen.getByLabelText("Weight").props.value).toBe("0");
});

test("types whole reps next to the weight when reps are fixed", async () => {
  mockGetDefaultRepType.mockResolvedValue(true);
  await renderForm();
  await openRow(1);
  const reps = screen.getByLabelText("Reps");

  await fireEvent.changeText(reps, "8");
  await fireEvent.changeText(reps, "8.5");

  expect(screen.getByLabelText("Reps").props.value).toBe("8");
  expect(screen.queryByRole("adjustable")).toBeNull();
});

test("picks reps on the wheel when they are ranges", async () => {
  await renderForm();
  await openRow(1);

  await fireEvent(
    screen.getByRole("adjustable", { name: "Reps" }),
    "accessibilityAction",
    { nativeEvent: { actionName: "increment" } },
  );

  expect(
    screen.getByRole("adjustable", { name: "Reps" }).props.accessibilityValue,
  ).toEqual({ text: "10-12" });
});

test("changes the type of the open set in the sheet", async () => {
  await renderForm();
  await openRow(1);

  await fireEvent.press(
    screen.getByRole("button", { name: "Set type: Normal" }),
  );
  expect(screen.getByText("Regular working set")).toBeTruthy();
  expect(
    screen.getByRole("button", { name: /^Normal/, selected: true }),
  ).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: /^Drop/ }));

  expect(screen.queryByText("Regular working set")).toBeNull();
  expect(
    screen.getByRole("button", { name: "Set type: Drop" }),
  ).toBeTruthy();
});

test.each([
  ["time", "s", "Time"],
  ["distance", "km", "Distance"],
  ["steps", "steps", "Steps"],
] as const)("shows %s in %s and no reps", async (measure, unit, label) => {
  await renderForm({ saved: [{ setType: "normal", value: "90" }], measure });

  expect(screen.getByText(unit)).toBeTruthy();
  expect(screen.queryByText("reps")).toBeNull();

  await openRow(0);
  expect(screen.getByLabelText(label).props.value).toBe("90");
  expect(screen.queryByLabelText("Reps")).toBeNull();
});

test("lets a long step count be typed again", async () => {
  await renderForm({
    saved: [{ setType: "normal", value: "8500" }],
    measure: "steps",
  });
  await openRow(0);
  const steps = screen.getByLabelText("Steps");

  await fireEvent(steps, "focus");
  await fireEvent.changeText(steps, "12500");

  expect(screen.getByLabelText("Steps").props.value).toBe("12500");
  expect(steps.props.maxLength).toBeGreaterThanOrEqual(6);
});

test("offers only the types an old log's unit allows", async () => {
  await renderForm({
    saved: [{ setType: "normal", value: "90" }],
    measure: "time",
  });
  await openRow(0);

  await fireEvent.press(
    screen.getByRole("button", { name: "Set type: Normal" }),
  );

  expect(screen.getByRole("button", { name: /^Failure/ })).toBeTruthy();
  expect(screen.queryByRole("button", { name: /^Drop/ })).toBeNull();
  expect(screen.queryByRole("button", { name: /^Failed PR/ })).toBeNull();
});

test("slides a removed set shut, in its place, before it goes", async () => {
  await renderForm();
  await openRow(1);
  jest.useFakeTimers();

  await fireEvent.press(screen.getByRole("button", { name: "Remove set" }));

  expect(rows()).toHaveLength(2);
  const values = screen
    .getAllByText(/^(40|62\.5|kg)$/, { includeHiddenElements: true })
    .map((node) => node.props.children);
  expect(values).toEqual(["40", "kg", "kg", "62.5", "kg"]);

  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  jest.useRealTimers();

  expect(
    screen.getAllByTestId("set-card", { includeHiddenElements: true }),
  ).toHaveLength(2);
});

test("leaves the weight out in reps-only mode", async () => {
  await renderForm({ repsOnly: true });

  expect(screen.getByText("9–10")).toBeTruthy();
  expect(screen.queryByText("60")).toBeNull();
  expect(screen.queryByText("kg")).toBeNull();

  await openRow(1);
  expect(screen.queryByLabelText("Weight")).toBeNull();
  expect(
    screen.getByRole("adjustable", { name: "Reps" }).props.className,
  ).toContain("h-[60px]");
});

test("is a skeleton while loading", async () => {
  await render(
    <SkeletonScope loading>
      <Form />
    </SkeletonScope>,
  );
  await act(async () => {});
  const tree = screen.toJSON() as unknown as RenderedTree;

  expect(readableText(tree)).toEqual([]);
  expect(accentedElements(tree)).toEqual([]);
});

describe("reps that are not one of the ranges", () => {
  const EXACT: SavedSet[] = [{ setType: "normal", value: "60", reps: "12" }];
  const wheel = () => screen.getByRole("adjustable", { name: "Reps" });
  const column = (reps: string) =>
    screen
      .getAllByTestId("wheel-column")
      .findIndex((item) => within(item).queryByText(reps) !== null);

  test("are selected on the wheel and stay in the form", async () => {
    await renderForm({ saved: EXACT });
    await openRow(0);

    expect(wheel().props.accessibilityValue).toEqual({ text: "12" });
    expect(screen.getByTestId("wheel-selection")).toBeTruthy();
    expect(column("12")).toBe(column("12–15") + 1);
  });

  test("can be picked again after another range", async () => {
    await renderForm({ saved: EXACT });
    await openRow(0);

    await fireEvent.press(screen.getByText("5–6"));
    expect(wheel().props.accessibilityValue).toEqual({ text: "5-6" });

    await fireEvent.press(screen.getByText("12"));
    expect(wheel().props.accessibilityValue).toEqual({ text: "12" });
  });

  test("a range shows as it is where reps are typed", async () => {
    mockGetDefaultRepType.mockResolvedValue(true);
    await renderForm();
    await openRow(0);

    expect(screen.getByLabelText("Reps").props.value).toBe("12-15");
  });
});

// On iOS a named return key adds a bar that takes the taps meant for "Add set".
test("adds no bar above the number keyboard on iOS", async () => {
  await renderForm();
  await fireEvent.press(screen.getAllByTestId("set-row-closed")[1]);

  expect(screen.getByLabelText("Weight").props.returnKeyType).toBeUndefined();
});

test("makes room for the whole number while it is typed", async () => {
  mockGetDefaultRepType.mockResolvedValue(true);
  await renderForm();
  await fireEvent.press(screen.getAllByTestId("set-row-closed")[1]);

  await fireEvent.changeText(screen.getByLabelText("Weight"), "102.5");
  await fireEvent.changeText(screen.getByLabelText("Reps"), "38");
  expect([widthOf(0), widthOf(1)]).toEqual(["102.5", "38"]);

  // An empty field shows a 0 to type over.
  await fireEvent.changeText(screen.getByLabelText("Reps"), "");
  expect(widthOf(1)).toBe("0");
});
