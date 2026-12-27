import { useState } from "react";
import { style, useRouter } from "one";
import { useMutation, useQuery } from "convex/react";
import { api } from "@armin/backend/api";
import { AuthGate } from "../components/AuthGate";
import { BackButton } from "../components/BackButton";
import { Button } from "../components/Button";
import { authClient } from "../lib/auth-client";
import { deviceTimeZone, errorMessage } from "../lib/format";
import { hapticSelect } from "../lib/haptics";
import { tokens, uiStyles } from "../lib/theme";

const section = style({
  display: "flex",
  flexDirection: "column",
  marginTop: 32,
});

const rowValue = style({
  minWidth: 0,
  fontSize: 15,
  lineHeight: "22px",
  color: tokens.ink,
  textAlign: "right",
  overflowWrap: "anywhere",
  fontVariantNumeric: "tabular-nums",
});

const fieldGrid = style({
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: 12,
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

function SchedulingEditor({
  initialRetention,
  initialNewPerDay,
  initialReviewsPerDay,
  initialAutoplay,
}: {
  initialRetention: number;
  initialNewPerDay: number;
  initialReviewsPerDay: number | null;
  initialAutoplay: boolean;
}) {
  const [retention, setRetention] = useState(String(initialRetention));
  const [newPerDay, setNewPerDay] = useState(String(initialNewPerDay));
  const [reviewsPerDay, setReviewsPerDay] = useState(
    initialReviewsPerDay == null ? "" : String(initialReviewsPerDay),
  );
  const [autoplay, setAutoplay] = useState(initialAutoplay);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const updateSettings = useMutation(api.settings.update);

  const dirty =
    retention !== String(initialRetention) ||
    newPerDay !== String(initialNewPerDay) ||
    reviewsPerDay !== (initialReviewsPerDay == null ? "" : String(initialReviewsPerDay)) ||
    autoplay !== initialAutoplay;

  const handleSave = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const nextRetention = Number(retention.trim()) / 100;
      const nextNew = Number(newPerDay.trim());
      const nextReviews = reviewsPerDay.trim() === "" ? null : Number(reviewsPerDay.trim());
      if (!Number.isFinite(nextRetention) || nextRetention < 0.7 || nextRetention > 0.99) {
        setError("Target retention must be between 70% and 99%.");
        setSaving(false);
        return;
      }
      if (!Number.isInteger(nextNew) || nextNew < 0 || nextNew > 9999) {
        setError("New cards a day must be a whole number.");
        setSaving(false);
        return;
      }
      if (nextReviews !== null && (!Number.isInteger(nextReviews) || nextReviews < 1)) {
        setError("Reviews a day must be at least 1, or blank for no limit.");
        setSaving(false);
        return;
      }
      await updateSettings({
        requestRetention: nextRetention,
        newReviewUnitsPerDay: nextNew,
        reviewsPerDay: nextReviews,
        autoplayAudio: autoplay,
      });
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err));
    }
    setSaving(false);
  };

  return (
    <form onSubmit={(event) => void handleSave(event)} {...uiStyles.form} style={{ marginTop: 14 }}>
      <div {...fieldGrid}>
        <div {...uiStyles.field}>
          <label htmlFor="set-retention" {...uiStyles.labelText}>
            Target retention (%)
          </label>
          <input
            id="set-retention"
            type="number"
            inputMode="numeric"
            {...uiStyles.input}
            value={retention}
            onChange={(event) => {
              setRetention(event.target.value);
              setSaved(false);
            }}
          />
        </div>
        <div {...uiStyles.field}>
          <label htmlFor="set-new" {...uiStyles.labelText}>
            New cards / day
          </label>
          <input
            id="set-new"
            type="number"
            inputMode="numeric"
            {...uiStyles.input}
            value={newPerDay}
            onChange={(event) => {
              setNewPerDay(event.target.value);
              setSaved(false);
            }}
          />
        </div>
      </div>

      <div {...uiStyles.field}>
        <label htmlFor="set-reviews" {...uiStyles.labelText}>
          Reviews / day (blank for no limit)
        </label>
        <input
          id="set-reviews"
          type="number"
          inputMode="numeric"
          {...uiStyles.input}
          value={reviewsPerDay}
          placeholder="No limit"
          onChange={(event) => {
            setReviewsPerDay(event.target.value);
            setSaved(false);
          }}
        />
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={autoplay}
        {...toggleRow}
        onClick={() => {
          hapticSelect();
          setAutoplay((prev) => !prev);
          setSaved(false);
        }}
      >
        <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <span style={{ fontSize: 15, fontWeight: 500 }}>Autoplay audio</span>
          <span {...uiStyles.metaText}>Play audio clips when a card appears</span>
        </span>
        <span {...style(pillSwitch, autoplay && pillSwitchOn)}>{autoplay ? "On" : "Off"}</span>
      </button>

      {error ? (
        <p role="alert" {...uiStyles.errorText}>
          {error}
        </p>
      ) : null}

      <div
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}
      >
        <p {...uiStyles.metaText}>{saved ? "Saved." : "FSRS plans reviews from these targets."}</p>
        <Button type="submit" busy={saving} disabled={!dirty}>
          Save
        </Button>
      </div>
    </form>
  );
}

function SettingsContent() {
  const router = useRouter();
  const viewer = useQuery(api.account.viewer);
  const settings = useQuery(api.settings.get);
  const setTimeZone = useMutation(api.account.setTimeZone);
  const [signingOut, setSigningOut] = useState(false);
  const [syncingTz, setSyncingTz] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const localTz = deviceTimeZone();
  const libraryTz = viewer?.library?.timeZone;
  const canSyncTz = Boolean(libraryTz && localTz && libraryTz !== localTz);

  const handleSyncTz = async () => {
    if (!canSyncTz || syncingTz) return;
    setSyncingTz(true);
    setError(null);
    try {
      await setTimeZone({ timeZone: localTz });
    } catch (err) {
      setError(errorMessage(err));
    }
    setSyncingTz(false);
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setError(null);
    try {
      await authClient.signOut();
      await router.replace("/sign-in");
    } catch (err) {
      setError(errorMessage(err));
    }
    setSigningOut(false);
  };

  const plan = viewer?.library?.plan;

  return (
    <main {...uiStyles.screen}>
      <section {...uiStyles.content}>
        <BackButton label="Stats" fallback="/stats" />
        <h1 {...uiStyles.displayHeading} style={{ marginTop: 4 }}>
          Settings
        </h1>

        <section {...section}>
          <h2 {...uiStyles.sectionHeading}>Account</h2>
          <div {...uiStyles.ruledList} style={{ marginTop: 10 }}>
            <div {...uiStyles.ruledRow}>
              <span {...uiStyles.mutedText}>Email</span>
              <span {...rowValue}>{viewer?.email ?? "—"}</span>
            </div>
            <div {...uiStyles.ruledRow}>
              <span {...uiStyles.mutedText}>Plan</span>
              <span {...rowValue}>{plan ? `${plan[0].toUpperCase()}${plan.slice(1)}` : "—"}</span>
            </div>
            <div {...uiStyles.ruledRow}>
              <span {...uiStyles.mutedText}>Time zone</span>
              <span {...rowValue}>{libraryTz?.replaceAll("_", " ") ?? "—"}</span>
            </div>
          </div>
          {canSyncTz ? (
            <div style={{ marginTop: 12 }}>
              <Button variant="outline" busy={syncingTz} onClick={() => void handleSyncTz()}>
                Use device time zone ({localTz.replaceAll("_", " ")})
              </Button>
            </div>
          ) : null}
        </section>

        <section {...section}>
          <h2 {...uiStyles.sectionHeading}>Scheduling</h2>
          {settings ? (
            <SchedulingEditor
              key={`${settings.requestRetention}-${settings.newReviewUnitsPerDay}-${settings.reviewsPerDay ?? "none"}-${settings.autoplayAudio}`}
              initialRetention={Math.round(settings.requestRetention * 100)}
              initialNewPerDay={settings.newReviewUnitsPerDay}
              initialReviewsPerDay={settings.reviewsPerDay}
              initialAutoplay={settings.autoplayAudio}
            />
          ) : (
            <p {...uiStyles.mutedText} style={{ marginTop: 10 }}>
              Loading scheduling settings…
            </p>
          )}
        </section>

        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 40 }}>
          <Button variant="outline" large busy={signingOut} onClick={() => void handleSignOut()}>
            <span style={{ color: tokens.danger }}>Sign out</span>
          </Button>
          {error ? (
            <p role="alert" {...uiStyles.errorText}>
              {error}
            </p>
          ) : null}
        </div>
      </section>
    </main>
  );
}

export default function SettingsScreen() {
  return (
    <AuthGate>
      <SettingsContent />
    </AuthGate>
  );
}
