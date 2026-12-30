import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import { createMutationCache } from "@/lib/offlineMutations";

/**
 * A fresh QueryClient per test, with retries off so a rejected query fails
 * on the first attempt instead of waiting out the default back-off.
 *
 * It refuses saves without a connection, as the app's own client does.
 *
 * gcTime: Infinity schedules no garbage-collection timer. A finished mutation
 * otherwise starts a 5-minute one, which keeps Jest from exiting.
 */
export const createTestQueryClient = (): QueryClient =>
  new QueryClient({
    mutationCache: createMutationCache(),
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });

export const queryWrapper = (client: QueryClient) =>
  function QueryWrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
