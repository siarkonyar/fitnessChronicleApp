import { onlineManager, QueryClient } from "@tanstack/react-query";
import { createMutationCache, OfflineError, WAITS_FOR_CONNECTION } from "../offlineMutations";

const save = jest.fn();
let client: QueryClient;

const start = (meta?: Record<string, unknown>) =>
  client.getMutationCache().build(client, { mutationFn: save, meta }).execute(undefined);

beforeEach(() => {
  save.mockReset().mockResolvedValue("saved");
  client = new QueryClient({
    mutationCache: createMutationCache(),
    defaultOptions: { mutations: { gcTime: Infinity } },
  });
  client.mount();
});

afterEach(() => {
  onlineManager.setOnline(true);
  client.unmount();
  client.clear();
});

test("runs a save while online", async () => {
  await expect(start()).resolves.toBe("saved");
});

test("fails a save at once while offline, and never sends it later", async () => {
  onlineManager.setOnline(false);

  await expect(start()).rejects.toBeInstanceOf(OfflineError);

  onlineManager.setOnline(true);
  await client.resumePausedMutations();
  expect(save).not.toHaveBeenCalled();
});

test("keeps the app's own updates waiting, and runs them once back online", async () => {
  onlineManager.setOnline(false);
  const update = start(WAITS_FOR_CONNECTION);
  await new Promise((resolve) => setImmediate(resolve));
  expect(save).not.toHaveBeenCalled();

  onlineManager.setOnline(true);

  await expect(update).resolves.toBe("saved");
  expect(save).toHaveBeenCalledTimes(1);
});
