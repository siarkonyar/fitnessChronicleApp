/** Pull to refresh loads what is on the screen again. */
import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import { useRefresh } from "@/hooks/useRefresh";
import { useQuery } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";

const load = jest.fn();

const setUp = async () => {
  const client = createTestQueryClient();
  const view = await renderHook(
    () => ({
      page: useQuery({ queryKey: ["page"], queryFn: () => load() }),
      ...useRefresh(),
    }),
    { wrapper: queryWrapper(client) },
  );
  return { ...view, client };
};

beforeEach(() => load.mockReset().mockResolvedValue("old"));

test("shows new data, and the spinner until it is there", async () => {
  const { result, client } = await setUp();
  await waitFor(() => expect(result.current.page.data).toBe("old"));
  // A list of a page that is not on the screen.
  const loadHidden = jest.fn(async () => "hidden");
  await client.prefetchQuery({ queryKey: ["hidden"], queryFn: loadHidden });

  let finish: (value: string) => void = () => undefined;
  load.mockReturnValue(new Promise((resolve) => (finish = resolve)));
  await act(async () => void result.current.onRefresh());
  expect(result.current.refreshing).toBe(true);

  await act(async () => finish("new"));
  await waitFor(() => expect(result.current.refreshing).toBe(false));
  expect(result.current.page.data).toBe("new");
  expect(loadHidden).toHaveBeenCalledTimes(1);
});

test("ends when loading fails, and keeps the old data", async () => {
  const { result } = await setUp();
  await waitFor(() => expect(result.current.page.data).toBe("old"));
  load.mockRejectedValue(new Error("unavailable"));

  await act(async () => result.current.onRefresh());

  expect(result.current.refreshing).toBe(false);
  expect(result.current.page.data).toBe("old");
});
