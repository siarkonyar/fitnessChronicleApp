/** Logged exercises are kept on the phone until they are saved online. */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { onlineManager } from "@tanstack/react-query";
import { makeLog } from "../firebase/__tests__/fixtures";

const mockAdd = jest.fn();
let mockUid = "alice";
let mockNextId = 0;
jest.mock("@/lib/firebase/exercise", () => ({
  addExerciseLog: (...args: unknown[]) => mockAdd(...args),
  isSignedInAs: (uid: string) => uid === mockUid,
  newExerciseLogId: () => `log-${(mockNextId += 1)}`,
}));
jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock",
  ),
);
jest.mock("@react-native-firebase/firestore", () => ({
  Timestamp: class {},
}));

type App = typeof import("../sendExercises") &
  typeof import("../pendingExercises");

/** The app as it starts, with nothing in its memory. */
function startApp(): App {
  let app: App | undefined;
  jest.isolateModules(() => {
    jest.doMock("@tanstack/react-query", () => ({ onlineManager }));
    app = {
      ...jest.requireActual("../pendingExercises"),
      ...jest.requireActual("../sendExercises"),
    };
  });
  return app!;
}

const onSent = jest.fn();
const log = makeLog({ activity: "squat", date: "2026-06-10" });

beforeEach(async () => {
  jest.clearAllMocks();
  jest.spyOn(console, "warn").mockImplementation(() => undefined);
  await AsyncStorage.clear();
  mockUid = "alice";
  mockAdd.mockReset().mockResolvedValue("id");
  onlineManager.setOnline(true);
});

afterEach(() => {
  onlineManager.setOnline(true);
});

test("saves online at once and keeps nothing behind", async () => {
  const app = startApp();

  expect(await app.submitExercise("alice", log, onSent)).toBe("saved");

  expect(onSent).toHaveBeenCalledWith(log);
  expect(await app.loadPendingExercises("alice")).toEqual([]);
});

test("an exercise logged offline is sent once after the app was closed", async () => {
  onlineManager.setOnline(false);
  const app = startApp();
  expect(await app.submitExercise("alice", log, onSent)).toBe("pending");
  expect(app.pendingExercisesOf("alice")).toHaveLength(1);
  expect(mockAdd).not.toHaveBeenCalled();

  const restarted = startApp();
  expect(restarted.pendingExercisesOf("alice")).toEqual([]);
  await restarted.sendPendingExercises("alice", onSent);
  expect(mockAdd).not.toHaveBeenCalled();
  expect(restarted.pendingExercisesOf("alice")).toMatchObject([{ log }]);

  onlineManager.setOnline(true);
  await restarted.sendPendingExercises("alice", onSent);
  await restarted.sendPendingExercises("alice", onSent);

  expect(mockAdd).toHaveBeenCalledTimes(1);
  expect(mockAdd).toHaveBeenCalledWith(log, {
    id: expect.any(String),
    loggedAt: expect.any(Date),
  });
  expect(onSent).toHaveBeenCalledWith(log);
  expect(restarted.pendingExercisesOf("alice")).toEqual([]);
});

test("stops waiting when the connection is lost, and does not send it twice", async () => {
  let finish: (id: string) => void = () => undefined;
  mockAdd.mockReturnValue(new Promise((resolve) => (finish = resolve)));
  const app = startApp();
  const submitted = app.submitExercise("alice", log, onSent);
  while (mockAdd.mock.calls.length === 0) await Promise.resolve();

  onlineManager.setOnline(false);
  expect(await submitted).toBe("pending");
  onlineManager.setOnline(true);
  await app.sendPendingExercises("alice", onSent);
  expect(mockAdd).toHaveBeenCalledTimes(1);

  finish("id");
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(app.pendingExercisesOf("alice")).toEqual([]);
  expect(onSent).toHaveBeenCalledTimes(1);
});

test("closing the app during a save sends it again under the same id", async () => {
  mockAdd.mockReturnValue(new Promise(() => undefined));
  void startApp().submitExercise("alice", log, onSent);
  while (mockAdd.mock.calls.length === 0) await Promise.resolve();

  mockAdd.mockResolvedValue("id");
  await startApp().sendPendingExercises("alice", onSent);

  const ids = mockAdd.mock.calls.map(([, options]) => options.id);
  expect(ids).toHaveLength(2);
  expect(new Set(ids).size).toBe(1);
});

test.each(["unavailable", "firestore/unavailable"])(
  "keeps the exercise when the server cannot be reached (%s)",
  async (code) => {
    mockAdd.mockRejectedValue(Object.assign(new Error("offline"), { code }));
    const app = startApp();

    expect(await app.submitExercise("alice", log, onSent)).toBe("pending");
    expect(app.pendingExercisesOf("alice")).toHaveLength(1);
  },
);

test("reports a refused save and leaves the exercise to the form", async () => {
  mockAdd.mockRejectedValue(new Error("permission-denied"));
  const app = startApp();

  await expect(app.submitExercise("alice", log, onSent)).rejects.toThrow(
    "permission-denied",
  );
  expect(app.pendingExercisesOf("alice")).toEqual([]);
});

test("one exercise that cannot be sent does not hold up the next", async () => {
  onlineManager.setOnline(false);
  const app = startApp();
  await app.submitExercise("alice", log, onSent);
  await app.submitExercise("alice", makeLog({ activity: "row" }), onSent);
  onlineManager.setOnline(true);
  mockAdd.mockRejectedValueOnce(new Error("refused"));

  await app.sendPendingExercises("alice", onSent);

  expect(app.pendingExercisesOf("alice")).toMatchObject([{ log }]);
});

test("never sends one account's exercise from another", async () => {
  onlineManager.setOnline(false);
  const app = startApp();
  await app.submitExercise("alice", log, onSent);
  onlineManager.setOnline(true);
  mockUid = "bob";

  await app.sendPendingExercises("bob", onSent);
  await app.sendPendingExercises("alice", onSent);

  expect(mockAdd).not.toHaveBeenCalled();
  expect(app.pendingExercisesOf("bob")).toEqual([]);
  expect(app.pendingExercisesOf("alice")).toHaveLength(1);
});
