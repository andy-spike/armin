import { useEffect, useRef, useState } from "react";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { MCP_ENDPOINT } from "@/features/settings/mcp-endpoint";
import { Band, GuideLink, Prompt } from "@/features/site/band";

const PERMISSIONS = ["Read", "Write", "Import", "Study"] as const;
type Permission = (typeof PERMISSIONS)[number];

const ACTIONS: { label: string; needs: Permission | null }[] = [
  { label: "Find and read your decks, cards and stats", needs: "Read" },
  { label: "Create and edit cards", needs: "Write" },
  { label: "Link prerequisites", needs: "Write" },
  { label: "Turn an Anki file into decks, with a preview you approve", needs: "Import" },
  { label: "Quiz you and record the rating you give", needs: "Study" },
  { label: "Permanently delete anything", needs: null },
  { label: "Reschedule your cards", needs: null },
  { label: "Export your library", needs: null },
];

const COMMANDS = [
  {
    id: "claude-code",
    label: "Claude Code",
    command: `claude mcp add --transport http --scope user armin ${MCP_ENDPOINT}`,
  },
  { id: "codex", label: "Codex", command: `codex mcp add armin --url ${MCP_ENDPOINT}` },
];

function Command({ command }: { command: string }) {
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async () => {
    const done = await navigator.clipboard.writeText(command).then(
      () => "yes" as const,
      () => "no" as const,
    );
    setCopied(done);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 2000);
  };
  return (
    <div className="lp-command">
      <code>{command}</code>
      <button type="button" className="site-button site-button-small" onClick={() => void copy()}>
        <span aria-live="polite">
          {copied === "yes" ? "Copied" : copied === "no" ? "Select it" : "Copy"}
        </span>
      </button>
    </div>
  );
}

export function AssistantsBand() {
  const [allowed, setAllowed] = useState<Permission[]>([...PERMISSIONS]);
  const toggle = (permission: Permission) =>
    setAllowed(
      allowed.includes(permission)
        ? allowed.filter((other) => other !== permission)
        : [...allowed, permission],
    );
  return (
    <Band
      title="Your AI can help. You hold the keys."
      why={
        <>
          <p>
            Connect <strong>ChatGPT, Claude, Gemini</strong>, or a coding agent, and ask it to write
            cards, link them, or quiz you.
          </p>
          <p>
            You approve what it may do. Disconnect it and access <strong>ends right away</strong>.
          </p>
        </>
      }
      guide={<GuideLink path="guides/ai-assistants/">AI assistants guide</GuideLink>}
    >
      <Prompt act="switch a permission off.">What each permission lets it do.</Prompt>
      <div className="lp-keys">
        {PERMISSIONS.map((permission) => (
          <button
            key={permission}
            type="button"
            aria-pressed={allowed.includes(permission)}
            onClick={() => toggle(permission)}
          >
            {permission}
          </button>
        ))}
      </div>
      <table className="site-table">
        <tbody>
          {ACTIONS.map(({ label, needs }) => {
            const on = needs !== null && allowed.includes(needs);
            return (
              <tr key={label} data-off={!on || undefined}>
                <th scope="row">{label}</th>
                <td>
                  <span className={needs === null ? "site-never" : on ? "site-yes" : "site-no"}>
                    {needs === null ? "never" : on ? "can" : "off"}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Tabs defaultValue="claude-code" className="site-tabs lp-connect">
        <TabsList aria-label="Connect a coding agent">
          {COMMANDS.map(({ id, label }) => (
            <TabsTab key={id} value={id}>
              {label}
            </TabsTab>
          ))}
        </TabsList>
        {COMMANDS.map(({ id, command }) => (
          <TabsPanel key={id} value={id}>
            <Command command={command} />
          </TabsPanel>
        ))}
      </Tabs>
    </Band>
  );
}
