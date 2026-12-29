import { QueryClient, QueryCache, MutationCache } from "@tanstack/react-query";

function logError(error: unknown, context: string) {
  if (import.meta.env.DEV) {
    console.error(`[query-client] ${context}:`, error);
  }
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      logError(error, `Query failed [${String(query.queryKey)}]`);
    },
  }),
  mutationCache: new MutationCache({
    onError: (error) => {
      logError(error, "Mutation failed");
    },
  }),
  defaultOptions: {
    queries: {
      retry: (failureCount, error: unknown) => {
        const status = (error as { status?: number })?.status;
        if (status && status >= 400 && status < 500) return false;
        return failureCount < 2;
      },
      staleTime: 0,
      gcTime: 1000 * 60 * 10,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: { retry: 0 },
  },
});