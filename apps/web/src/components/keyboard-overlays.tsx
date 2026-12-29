import { useMemo, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { KeybindingHint } from "@/components/keybinding-hint";
import { useKeybindings, useScope } from "@/keybindings/keybindings-provider";
import { COMMANDS, COMMAND_BY_ID, COMMAND_GROUPS } from "@/lib/keybindings/registry";

export function KeyboardOverlays() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [cheatsheetOpen, setCheatsheetOpen] = useState(false);

  useScope("global", {
    "palette.open": () => setPaletteOpen(true),
    "cheatsheet.open": () => setCheatsheetOpen(true),
  });

  return (
    <>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <Cheatsheet open={cheatsheetOpen} onClose={() => setCheatsheetOpen(false)} />
    </>
  );
}

type PaletteItem = { value: string; label: string };

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { keymap, activeScopes, runCommand } = useKeybindings();

  const items = useMemo<PaletteItem[]>(
    () =>
      COMMANDS.filter((c) => !c.hiddenInPalette).map((c) => ({
        value: c.id,
        label: c.label,
      })),
    [],
  );

  const choose = (id: string) => {
    const cmd = COMMAND_BY_ID.get(id);
    if (!cmd || !activeScopes.has(cmd.scope)) return;
    onClose();
    runCommand(id);
  };

  return (
    <Dialog open={open} onClose={onClose} ariaLabel="Command palette" className="max-w-xl p-0">
      <Command items={items} aria-label="Command palette">
        <CommandInput aria-label="Search commands" placeholder="Type a command…" autoFocus />
        <CommandEmpty>No commands found.</CommandEmpty>
        <CommandList>
          {(item: PaletteItem) => {
            const cmd = COMMAND_BY_ID.get(item.value);
            if (!cmd) return null;
            const runnable = activeScopes.has(cmd.scope);
            return (
              <CommandItem
                key={item.value}
                value={item}
                disabled={!runnable}
                onClick={() => choose(item.value)}
              >
                <span className="text-muted">{cmd.group}</span>
                <span className="text-border-strong">/</span>
                <span>{cmd.label}</span>
                <CommandShortcut>
                  {runnable ? (
                    <KeybindingHint binding={keymap[item.value] ?? ""} />
                  ) : (
                    <span className="text-xs text-muted">unavailable here</span>
                  )}
                </CommandShortcut>
              </CommandItem>
            );
          }}
        </CommandList>
      </Command>
    </Dialog>
  );
}

function Cheatsheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { keymap, activeScopes } = useKeybindings();

  return (
    <Dialog open={open} onClose={onClose} title="Keyboard shortcuts" className="max-w-2xl">
      <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
        {COMMAND_GROUPS.map(({ group, commands: cmds }) => {
          const active = activeScopes.has(cmds[0].scope);
          return (
            <section key={group}>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                {group}
                {!active && <span className="ml-2 font-normal normal-case">(inactive)</span>}
              </h3>
              <ul>
                {cmds.map((cmd) => (
                  <li
                    key={cmd.id}
                    className="flex items-center justify-between gap-4 py-1.5 text-sm"
                  >
                    <span className={active ? "text-ink" : "text-muted"}>{cmd.label}</span>
                    <KeybindingHint binding={keymap[cmd.id] ?? ""} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </Dialog>
  );
}
