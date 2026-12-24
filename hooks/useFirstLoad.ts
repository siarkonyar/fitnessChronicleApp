import { useQueries, type UseQueryOptions } from "@tanstack/react-query";

/**
 * Whether any of these queries is loading for the first time: nothing cached
 * yet and a request in flight. False for background refreshes, errors and
 * offline, so a skeleton never covers data the user already has or hides a
 * problem.
 *
 * Costs no extra request when a component inside uses the same options.
 */
export function useFirstLoad(
  // Each query has its own data type, and only the loading flag is read.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  queries: UseQueryOptions<any, any, any, any>[],
): boolean {
  return useQueries({
    queries,
    combine: (results) => results.some((result) => result.isLoading),
  });
}
