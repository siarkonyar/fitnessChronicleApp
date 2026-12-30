/** The sets of one exercise form: which there are and which one is open. */
import { useExerciseSets } from "@/hooks/useExerciseSets";
import { act, renderHook } from "@testing-library/react-native";
import { Keyboard } from "react-native";

const mockGetDefaultRepType = jest.fn();
jest.mock("@/lib/offlineStorage", () => ({
  getDefaultRepType: () => mockGetDefaultRepType(),
}));

const SAVED = [
  { measure: "kg", setType: "warmup", value: "40", reps: "12-15" },
  { measure: "kg", setType: "normal", value: "60", reps: "9-10" },
] as const;

beforeEach(() => {
  mockGetDefaultRepType.mockResolvedValue(false);
});

async function renderSets(saved?: Parameters<typeof useExerciseSets>[0]) {
  const view = await renderHook(() => useExerciseSets(saved));
  await act(async () => {});
  return view.result;
}

test("starts empty, with nothing open", async () => {
  const result = await renderSets();

  expect(result.current.sets).toEqual([]);
  expect(result.current.openId).toBeNull();
});

test("starts from saved sets, all closed", async () => {
  const result = await renderSets(SAVED);

  expect(result.current.sets).toMatchObject([
    { setType: "warmup", value: "40", reps: "12-15" },
    { setType: "normal", value: "60", reps: "9-10" },
  ]);
  expect(result.current.openId).toBeNull();
});

test("fills in what a saved set does not have", async () => {
  const timed = { measure: "time", setType: "normal" } as const;
  const result = await renderSets([timed]);

  expect(result.current.sets).toMatchObject([
    { setType: "normal", value: "0", reps: "1" },
  ]);
});

test("shows a number that was saved empty as 0", async () => {
  const result = await renderSets([{ setType: "normal", value: "", reps: "" }]);

  expect(result.current.sets).toMatchObject([{ value: "0", reps: "0" }]);
});

test("adds a normal set of 0 with 1 rep and opens it", async () => {
  const result = await renderSets(SAVED);

  await act(async () => result.current.addSet());

  const added = result.current.sets[2];
  expect(added).toMatchObject({ setType: "normal", value: "0", reps: "1" });
  expect(result.current.openId).toBe(added.id);
});

test("copies a set to the end and opens the copy", async () => {
  const result = await renderSets(SAVED);
  const [warmup] = result.current.sets;

  await act(async () => result.current.copySet(warmup.id));

  const copy = result.current.sets[2];
  expect(copy).toEqual({ ...warmup, id: copy.id });
  expect(copy.id).not.toBe(warmup.id);
  expect(result.current.openId).toBe(copy.id);
});

test("copies a number that is being retyped as 0, as the field itself does", async () => {
  const result = await renderSets(SAVED);
  const [first] = result.current.sets;
  await act(async () => result.current.updateSet(first.id, { value: "" }));

  await act(async () => result.current.copySet(first.id));

  expect(result.current.sets[2].value).toBe("0");
});

test("keeps one set open at a time", async () => {
  const result = await renderSets(SAVED);
  const [first, second] = result.current.sets;

  await act(async () => result.current.openSet(first.id));
  await act(async () => result.current.openSet(second.id));

  expect(result.current.openId).toBe(second.id);
});

test("closes the open set", async () => {
  const result = await renderSets(SAVED);
  await act(async () => result.current.openSet(result.current.sets[0].id));

  await act(async () => result.current.openSet(null));

  expect(result.current.openId).toBeNull();
});

test("removes a set and leaves all others closed", async () => {
  const result = await renderSets(SAVED);
  const [first, second] = result.current.sets;
  await act(async () => result.current.openSet(first.id));

  await act(async () => result.current.removeSet(first.id));

  expect(result.current.sets).toEqual([second]);
  expect(result.current.openId).toBeNull();
});

test("changes only the named part of one set", async () => {
  const result = await renderSets(SAVED);
  const [first, second] = result.current.sets;

  await act(async () =>
    result.current.updateSet(second.id, { value: "62.5" }),
  );

  expect(result.current.sets).toEqual([first, { ...second, value: "62.5" }]);
});

test("replaces every set and closes the open one", async () => {
  const result = await renderSets(SAVED);
  await act(async () => result.current.addSet());

  await act(async () => result.current.replaceSets([SAVED[1]]));

  expect(result.current.sets).toMatchObject([{ value: "60" }]);
  expect(result.current.openId).toBeNull();
});

test("never gives two sets the same id", async () => {
  const result = await renderSets(SAVED);

  await act(async () => {
    result.current.addSet();
    result.current.addSet();
    result.current.replaceSets([...SAVED, ...SAVED, ...SAVED]);
    result.current.addSet();
  });

  const ids = result.current.sets.map((set) => set.id);
  expect(ids).toHaveLength(7);
  expect(new Set(ids).size).toBe(7);
});

test("puts the keyboard away when the open set changes", async () => {
  const dismiss = jest.spyOn(Keyboard, "dismiss");
  const result = await renderSets(SAVED);
  const [first] = result.current.sets;

  await act(async () => result.current.openSet(first.id));
  await act(async () => result.current.copySet(first.id));
  await act(async () => result.current.removeSet(first.id));
  await act(async () => result.current.addSet());

  expect(dismiss).toHaveBeenCalledTimes(4);
  dismiss.mockRestore();
});

test.each([
  [false, "range"],
  [true, "fixed"],
])("reads the rep type from Settings: fixed %p gives %p", async (isFixed, repType) => {
  mockGetDefaultRepType.mockResolvedValue(isFixed);

  const result = await renderSets();

  expect(result.current.repType).toBe(repType);
});
