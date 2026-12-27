import { useMemo, useState } from "react";
import { style, useRouter } from "one";
import { Dialog } from "one/ui";
import { useQuery } from "convex/react";
import { api } from "@armin/backend/api";
import { plural } from "../lib/format";
import { hapticSelect } from "../lib/haptics";
import { tokens, uiStyles } from "../lib/theme";
import { Button, buttonStyle } from "./Button";

const CRAM_STATES = [
  { value: 0, label: "New" },
  { value: 1, label: "Learning" },
  { value: 2, label: "Review" },
  { value: 3, label: "Relearning" },
];

const ALL_STATES = [0, 1, 2, 3];

const body = style({
  display: "flex",
  flexDirection: "column",
  gap: 18,
  maxHeight: "65vh",
  overflowX: "hidden",
  overflowY: "auto",
});

const chipGrid = style({
  display: "flex",
  flexWrap: "wrap",
  gap: 8,
});

const chip = style({
  display: "inline-flex",
  alignItems: "center",
  minHeight: 38,
  paddingInline: 14,
  borderRadius: 999,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: tokens.ui3,
  backgroundColor: tokens.paper,
  color: tokens.muted,
  fontSize: 14,
  fontWeight: 500,
});

const chipSelected = style({
  borderColor: tokens.accent,
  backgroundColor: tokens.accentTint,
  color: tokens.accentDeep,
});

const toggleRow = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  minHeight: 44,
  paddingBlock: 6,
  borderWidth: 0,
  backgroundColor: "transparent",
  color: tokens.ink,
  textAlign: "left",
});

const pillSwitch = style({
  flexShrink: 0,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  minWidth: 52,
  height: 30,
  paddingInline: 10,
  borderRadius: 999,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: tokens.ui3,
  backgroundColor: tokens.bg2,
  color: tokens.muted,
  fontSize: 12,
  fontWeight: 600,
});

const pillSwitchOn = style({
  borderColor: tokens.accent,
  backgroundColor: tokens.accent,
  color: tokens.onAccent,
});

export function CramDialog({
  deckId,
  open,
  onOpenChange,
}: {
  deckId: string;
  open: boolean;
  onOpenChange: (next: boolean) => void;
}) {
  const router = useRouter();
  const [states, setStates] = useState<number[]>(ALL_STATES);
  const [tag, setTag] = useState<string | null>(null);
  const [forgotten, setForgotten] = useState(false);
  const [forgottenDaysInput, setForgottenDaysInput] = useState("7");
  const [includeLocked, setIncludeLocked] = useState(false);
  const [maxInput, setMaxInput] = useState("");

  const deckTags = useQuery(api.flashcards.listDeckTags, open ? { deckId } : "skip");

  const parsedDays = Number.parseInt(forgottenDaysInput.trim(), 10);
  const forgottenDays =
    Number.isFinite(parsedDays) && parsedDays >= 1 && parsedDays <= 365 ? parsedDays : 7;
  const maxTrimmed = maxInput.trim();
  const parsedMax = Number.parseInt(maxTrimmed, 10);
  const maxValid = maxTrimmed === "" || (Number.isFinite(parsedMax) && parsedMax >= 1);

  const sortedStates = useMemo(() => [...states].sort((a, b) => a - b), [states]);

  const countResult = useQuery(
    api.cram.count,
    open
      ? {
          deckId,
          states: sortedStates,
          tag: tag ?? undefined,
          forgottenWithinDays: forgotten ? forgottenDays : undefined,
          includeLocked,
        }
      : "skip",
  );

  const count = countResult?.count ?? 0;
  const canStart = countResult !== undefined && count > 0 && states.length > 0 && maxValid;

  const toggleState = (value: number) => {
    hapticSelect();
    setStates((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value],
    );
  };

  const handleStart = () => {
    if (!canStart) return;
    const params = new URLSearchParams();
    params.set("states", sortedStates.join(","));
    if (tag) params.set("tag", tag);
    if (forgotten) params.set("forgotten", String(forgottenDays));
    if (includeLocked) params.set("locked", "1");
    if (maxTrimmed) params.set("max", String(parsedMax));
    onOpenChange(false);
    void router.push(`/cram/${deckId}?${params.toString()}` as never);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} presentation="adaptive">
      <Dialog.Viewport>
        <Dialog.Backdrop {...uiStyles.dialogBackdrop} />
        <Dialog.Popup {...uiStyles.dialogPopup}>
          <Dialog.Title {...uiStyles.sectionHeading}>Practice this deck</Dialog.Title>
          <Dialog.Description {...uiStyles.metaText} style={{ marginTop: -12 }}>
            Cram matching cards without changing their FSRS schedule.
          </Dialog.Description>

          <div {...body}>
            <div {...uiStyles.field}>
              <span {...uiStyles.labelText}>Card states</span>
              <div {...chipGrid}>
                {CRAM_STATES.map((option) => {
                  const selected = states.includes(option.value);
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      {...style(chip, selected && chipSelected)}
                      onClick={() => toggleState(option.value)}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {deckTags && deckTags.length > 0 ? (
              <div {...uiStyles.field}>
                <span {...uiStyles.labelText}>Tag</span>
                <div {...chipGrid}>
                  <button
                    type="button"
                    aria-pressed={tag === null}
                    {...style(chip, tag === null && chipSelected)}
                    onClick={() => {
                      hapticSelect();
                      setTag(null);
                    }}
                  >
                    Any tag
                  </button>
                  {deckTags.map((name) => {
                    const selected = tag === name;
                    return (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={selected}
                        {...style(chip, selected && chipSelected)}
                        onClick={() => {
                          hapticSelect();
                          setTag(selected ? null : name);
                        }}
                      >
                        #{name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div {...uiStyles.field}>
              <label htmlFor="cram-max" {...uiStyles.labelText}>
                Max cards (optional)
              </label>
              <input
                id="cram-max"
                type="number"
                inputMode="numeric"
                {...uiStyles.input}
                value={maxInput}
                placeholder="All matching"
                onChange={(event) => setMaxInput(event.target.value)}
              />
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={forgotten}
              {...toggleRow}
              onClick={() => {
                hapticSelect();
                setForgotten((prev) => !prev);
              }}
            >
              <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <span style={{ fontSize: 15, fontWeight: 500 }}>Forgotten recently</span>
                <span {...uiStyles.metaText}>Only cards rated Again lately</span>
              </span>
              <span {...style(pillSwitch, forgotten && pillSwitchOn)}>
                {forgotten ? "On" : "Off"}
              </span>
            </button>

            {forgotten ? (
              <div {...uiStyles.field}>
                <label htmlFor="cram-days" {...uiStyles.labelText}>
                  Within the last (days)
                </label>
                <input
                  id="cram-days"
                  type="number"
                  inputMode="numeric"
                  {...uiStyles.input}
                  value={forgottenDaysInput}
                  onChange={(event) => setForgottenDaysInput(event.target.value)}
                />
              </div>
            ) : null}

            <button
              type="button"
              role="switch"
              aria-checked={includeLocked}
              {...toggleRow}
              onClick={() => {
                hapticSelect();
                setIncludeLocked((prev) => !prev);
              }}
            >
              <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <span style={{ fontSize: 15, fontWeight: 500 }}>Include locked cards</span>
                <span {...uiStyles.metaText}>Cards whose prerequisites aren’t learned yet</span>
              </span>
              <span {...style(pillSwitch, includeLocked && pillSwitchOn)}>
                {includeLocked ? "On" : "Off"}
              </span>
            </button>
          </div>

          <p {...uiStyles.metaText}>
            {countResult === undefined
              ? "Counting matching cards…"
              : count === 0
                ? "No cards match these filters."
                : `${plural(count, "card")} ready to practice.`}
          </p>

          <div {...uiStyles.dialogActions}>
            <Dialog.Close {...buttonStyle("outline")}>Cancel</Dialog.Close>
            <Button disabled={!canStart} onClick={handleStart}>
              Start practice
            </Button>
          </div>
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Root>
  );
}
