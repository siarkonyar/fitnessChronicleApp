import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

/**
 * Pull to refresh for a tab: loads everything that is on the screen again.
 *
 * Hidden tabs run no effects, so their queries are not active. Without a
 * connection it ends at once and what was loaded before stays.
 */
export function useRefresh() {
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      // Each part of the page reports its own errors.
      await queryClient.refetchQueries({ type: "active" });
    } finally {
      setRefreshing(false);
    }
  };

  return { refreshing, onRefresh };
}
