import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AiSetupGuide } from "@/components/ai-setup-guide";
import { AI_SETUP_PLATFORMS, type AiSetupPlatform } from "@/lib/ai-setup-platforms";

type AiSetupSearch = { platform?: AiSetupPlatform };

function isPlatform(value: unknown): value is AiSetupPlatform {
  return AI_SETUP_PLATFORMS.includes(value as AiSetupPlatform);
}

function AiSetupPage() {
  const navigate = useNavigate();
  const { platform } = Route.useSearch();

  return (
    <div className="mx-auto max-w-2xl pb-24">
      <header className="mb-10">
        <h1 className="text-[1.75rem] font-semibold tracking-tight text-balance">AI setup</h1>
        <p className="mt-1.5 text-sm text-muted">
          Connect your AI assistant to make cards, organize decks, and quiz you.
        </p>
      </header>
      <AiSetupGuide
        platform={platform ?? "claude"}
        onPlatformChange={(next) =>
          void navigate({ to: "/ai-setup", search: { platform: next }, replace: true })
        }
      />
    </div>
  );
}

export const Route = createFileRoute("/_app/ai-setup")({
  validateSearch: (search: Record<string, unknown>): AiSetupSearch => ({
    platform: isPlatform(search.platform) ? search.platform : undefined,
  }),
  head: () => ({ meta: [{ title: "AI setup · Armin" }] }),
  component: AiSetupPage,
});
