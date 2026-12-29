import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { SiteNotFound } from "@/features/site/not-found";

const SandboxPage = import.meta.env.DEV
  ? lazy(() => import("@/features/sandbox/sandbox-page"))
  : null;

function DevSandboxRoute() {
  if (!SandboxPage) return <SiteNotFound />;
  return (
    <Suspense fallback={null}>
      <SandboxPage />
    </Suspense>
  );
}

export const Route = createFileRoute("/dev/sandbox")({
  head: () => ({ meta: [{ title: "UI Sandbox · Armin" }] }),
  component: DevSandboxRoute,
});
