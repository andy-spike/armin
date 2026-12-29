import { useEffect, useState } from "react";
import { Layers, Sparkles } from "lucide-react";
import { State } from "@armin/core/scheduler";
import { DEFAULT_APPEARANCE, resolveSlot } from "@armin/core/themes";
import { Badge, StateBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, FormDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Progress } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";
import { Tooltip } from "@/components/ui/tooltip";
import { FlashcardTypeBadge } from "@/features/cards/flashcard-type-badge";
import { AnswerBar } from "@/features/review/answer-bar";
import { factoryKeymap } from "@/lib/keybindings/registry";
import { applyTheme } from "@/lib/theme";
import { useTheme } from "@/theme/theme-provider";
import type { Grade } from "@/types/view-models";

const SAMPLE_INTERVALS = new Map<Grade, string>([
  [1, "10m"],
  [2, "2d"],
  [3, "6d"],
  [4, "14d"],
]);

const SAMPLE_KEYMAP = factoryKeymap();

const PREVIEW_THEMES = [
  { value: "armin-light", label: "Light" },
  { value: "armin-dark", label: "Dark" },
  { value: "flexoki-paper", label: "Flexoki" },
  { value: "vscode-monokai", label: "Monokai" },
];

function SandboxSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 border border-border bg-surface p-5">
      <h2 className="text-sm font-semibold tracking-wide text-muted uppercase">{title}</h2>
      {children}
    </section>
  );
}

export default function SandboxPage() {
  const toast = useToast();
  const { resolved } = useTheme();
  const [themeId, setThemeId] = useState("armin-light");
  const [busy, setBusy] = useState(false);
  const [flipped, setFlipped] = useState(true);
  const [checked, setChecked] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [draftName, setDraftName] = useState("Thermodynamics");
  const [lastRated, setLastRated] = useState<string | null>(null);

  useEffect(() => {
    applyTheme(
      resolveSlot({ ...DEFAULT_APPEARANCE, lightTheme: themeId, darkTheme: themeId }, "light"),
    );
    return () => applyTheme(resolved);
  }, [themeId, resolved]);

  return (
    <div className="h-dvh overflow-y-auto bg-bg text-ink">
      <main className="mx-auto max-w-4xl space-y-6 px-6 py-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <h1 className="page-title">UI Sandbox</h1>
            <p className="mt-1 text-sm text-muted">
              Dev-only visual fixture page for verifying primitives, states, and layout.
            </p>
          </div>
          <Segmented
            aria-label="Preview theme"
            options={PREVIEW_THEMES}
            value={themeId}
            onChange={setThemeId}
          />
        </header>

        <SandboxSection title="Buttons, badges & controls">
          <div className="flex flex-wrap items-center gap-2">
            <Button busy={busy} onClick={() => setBusy((v) => !v)}>
              Primary
            </Button>
            <Button variant="outline" busy={busy}>
              Outline
            </Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive" busy={busy}>
              Destructive
            </Button>
            <Tooltip content="Toggle busy state on buttons">
              <Button variant="outline" size="sm" onClick={() => setBusy((v) => !v)}>
                {busy ? "Stop busy" : "Show busy"}
              </Button>
            </Tooltip>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge>Default</Badge>
            <StateBadge state={State.New} />
            <StateBadge state={State.Learning} />
            <StateBadge state={State.Review} />
            <StateBadge state={State.Relearning} />
            <StateBadge state={State.New} locked />
            <FlashcardTypeBadge type="basic" />
            <FlashcardTypeBadge type="basic_reversed" />
            <FlashcardTypeBadge type="cloze" />
            <FlashcardTypeBadge type="type_answer" />
            <FlashcardTypeBadge type="image_occlusion" />
            <FlashcardTypeBadge type="concept" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Input
                aria-label="Deck name"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
              />
              <Progress value={68} max={100} label="Deck mastery" />
            </div>
            <div className="flex items-center justify-between border border-border px-3 py-2">
              <span className="text-sm">Autoplay audio</span>
              <Switch aria-label="Autoplay audio" checked={checked} onCheckedChange={setChecked} />
            </div>
          </div>
        </SandboxSection>

        <SandboxSection title="Review bar & markdown / KaTeX">
          <div className="space-y-4">
            <div className="border border-border bg-bg p-5">
              <MarkdownContent
                content={
                  "State **Euler's identity** and explain why $e^{i\\pi} + 1 = 0$ connects five fundamental constants across analysis, algebra, and geometry.\n\n$$\\int_0^{\\infty} e^{-x^2} \\, dx = \\frac{\\sqrt{\\pi}}{2}$$"
                }
                className="text-base"
              />
            </div>
            <AnswerBar
              keymap={SAMPLE_KEYMAP}
              flipped={flipped}
              reviewed={false}
              isTypeAnswer={false}
              isCorrect={false}
              canGoBack
              canGoForward
              rateDisabled={false}
              showIntervals
              intervalLabels={SAMPLE_INTERVALS}
              onPrev={() => {}}
              onNext={() => {}}
              onReveal={() => setFlipped(true)}
              onRate={(grade) => {
                setLastRated(`Rated ${grade}`);
                setFlipped(false);
              }}
            />
            {lastRated && <p className="text-xs text-muted">{lastRated}</p>}
          </div>
        </SandboxSection>

        <SandboxSection title="Dialogs & toasts">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setFormOpen(true)}>
              Open FormDialog
            </Button>
            <Button variant="outline" onClick={() => setConfirmOpen(true)}>
              Open ConfirmDialog
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                toast({
                  tone: "success",
                  title: "Saved",
                  description: "Fixture toast notification.",
                })
              }
            >
              Success toast
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                toast({
                  tone: "error",
                  title: "Not saved: changed elsewhere",
                  description: "Fixture conflict toast.",
                })
              }
            >
              Error toast
            </Button>
          </div>
        </SandboxSection>

        <SandboxSection title="Empty & loading states">
          <div className="grid gap-4 sm:grid-cols-2">
            <EmptyState
              icon={Layers}
              title="No flashcards yet"
              description="Add your first flashcard or import an Anki deck to get started."
              action={
                <Button size="sm">
                  <Sparkles className="h-4 w-4" /> Add flashcard
                </Button>
              }
            />
            <div className="space-y-3 border border-border p-4">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-20 w-full" />
            </div>
          </div>
        </SandboxSection>
      </main>

      <FormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Sample form dialog"
        description="Static submit label with built-in busy state and keyboard submit."
        submitLabel="Save"
        submitDisabled={!draftName.trim()}
        onSubmit={() => {
          toast({ tone: "success", title: "Saved", description: draftName });
          setFormOpen(false);
        }}
      >
        <Input value={draftName} onChange={(e) => setDraftName(e.target.value)} />
      </FormDialog>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Delete sample deck?"
        description="This preview shows the standard destructive ConfirmDialog."
        confirmLabel="Delete deck"
        variant="destructive"
        onConfirm={() => {
          toast({ tone: "error", title: "Deleted sample" });
          setConfirmOpen(false);
        }}
      />
    </div>
  );
}
