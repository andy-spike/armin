import { createRouter } from "@tanstack/react-router";
import { QueryClient, type QueryFunctionContext } from "@tanstack/react-query";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { ConvexQueryClient } from "@convex-dev/react-query";
import { ConvexProvider } from "convex/react";
import { routeTree } from "./routeTree.gen";
import { setConvexClient } from "@/lib/data/client";
import { createAuthSession } from "@/lib/auth/auth-session";
import { syncLiveResults } from "@/lib/data/query-client";
import { startStudyClock, studyClockNow } from "@/features/review/study-clock";
import { preloadRenderedLanding } from "@/features/landing/lazy-landing";
import { RouteError, RouteNotFound } from "@/components/route-status";

export function getRouter() {
  const convexUrl = import.meta.env.VITE_CONVEX_URL as string | undefined;
  if (!convexUrl) throw new Error("VITE_CONVEX_URL is not set");
  const onServer = typeof window === "undefined";

  const convexQueryClient = new ConvexQueryClient(convexUrl, {
    expectAuth: true,
    initialAuthTokenReuse: true,
    dangerouslyUseInconsistentQueriesDuringSSR: true,
  });
  setConvexClient(convexQueryClient.convexClient);
  const runQuery = convexQueryClient.queryFn();

  const queryClient: QueryClient = new QueryClient({
    defaultOptions: {
      queries: {
        queryKeyHashFn: convexQueryClient.hashFn(),
        queryFn: onServer
          ? async (query: QueryFunctionContext) => {
              await authSession.authenticateServer();
              return runQuery(query);
            }
          : runQuery,
        staleTime: 30_000,
        refetchOnWindowFocus: true,
        retry: false,
      },
      hydrate: { queries: { retry: 1, retryDelay: 0 } },
    },
  });
  convexQueryClient.connect(queryClient);
  if (!onServer) syncLiveResults(queryClient, convexQueryClient);
  const authSession = createAuthSession(convexQueryClient);

  const router = createRouter({
    routeTree,
    defaultPreload: "intent",
    context: { queryClient, convexQueryClient, authSession },
    scrollRestoration: true,
    defaultErrorComponent: RouteError,
    defaultNotFoundComponent: RouteNotFound,
    dehydrate: () => ({ auth: authSession.dehydrate(), studyNow: studyClockNow() }),
    hydrate: async ({ auth, studyNow }) => {
      if (auth.checked) startStudyClock(studyNow);
      authSession.hydrate(auth);
      await preloadRenderedLanding();
    },
    Wrap: ({ children }) => (
      <ConvexProvider client={convexQueryClient.convexClient}>{children}</ConvexProvider>
    ),
  });

  setupRouterSsrQueryIntegration({
    router,
    queryClient,
    dehydrateOptions: {
      shouldDehydrateQuery: ({ state }) =>
        state.status === "success" || state.fetchStatus === "fetching",
    },
  });
  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
  interface StaticDataRouteOption {
    fullbleed?: boolean;
    site?: boolean;
  }
}
