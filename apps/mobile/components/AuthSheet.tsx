import { useState, type ReactNode } from "react";
import { style } from "one";
import { tokens, uiStyles } from "../lib/theme";
import { ArminMark, ArminWordmark } from "./Brand";

const column = style({
  display: "flex",
  flexDirection: "column",
  width: "100%",
  maxWidth: 420,
  marginInline: "auto",
  marginBlock: "auto",
  paddingBlock: 12,
});

const brand = style({
  display: "flex",
  alignItems: "center",
  gap: 12,
  marginBottom: 24,
});

const sheet = style({
  display: "flex",
  flexDirection: "column",
  padding: 24,
  backgroundColor: tokens.surface,
});

export const authStyles = {
  input: style({
    display: "block",
    width: "100%",
    minWidth: 0,
    minHeight: 48,
    paddingInline: 14,
    paddingBlock: 10,
    borderWidth: 0,
    borderBottomWidth: 3,
    borderStyle: "solid",
    borderColor: tokens.ink,
    borderRadius: 0,
    backgroundColor: tokens.bg,
    color: tokens.ink,
    caretColor: tokens.ink,
    fontSize: 17,
    lineHeight: "24px",
  }),
  label: style({
    margin: 0,
    color: tokens.ink,
    fontSize: 15,
    fontWeight: 700,
    lineHeight: "20px",
  }),
  error: style({
    margin: 0,
    paddingBlock: 10,
    paddingInline: 14,
    backgroundColor: tokens.rateAgain,
    color: tokens.onRateAgain,
    fontSize: 15,
    fontWeight: 600,
    lineHeight: "21px",
  }),
  code: style({
    fontFamily: tokens.fontMono,
    fontSize: "0.875em",
    overflowWrap: "anywhere",
  }),
};

const passwordBox = style({ position: "relative" });

const revealButton = style({
  position: "absolute",
  top: 0,
  right: 0,
  bottom: 0,
  display: "flex",
  alignItems: "center",
  minWidth: 44,
  paddingInline: 14,
  borderWidth: 0,
  borderRadius: 0,
  backgroundColor: "transparent",
  color: tokens.muted,
  fontSize: 15,
  fontWeight: 500,
});

export function PasswordInput({
  id,
  value,
  autoComplete,
  placeholder,
  onChange,
}: {
  id: string;
  value: string;
  autoComplete: "current-password" | "new-password";
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div {...passwordBox}>
      <input
        id={id}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        autoCapitalize="none"
        {...authStyles.input}
        style={{ paddingInlineEnd: 68 }}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      <button
        type="button"
        aria-label={visible ? "Hide password" : "Show password"}
        {...revealButton}
        onClick={() => setVisible((current) => !current)}
      >
        {visible ? "Hide" : "Show"}
      </button>
    </div>
  );
}

export function AuthSheet({ back, children }: { back?: ReactNode; children: ReactNode }) {
  return (
    <main {...uiStyles.screen}>
      <div {...uiStyles.content}>
        {back}
        <div {...column}>
          <div {...brand}>
            <ArminMark size={40} />
            <ArminWordmark height={30} />
          </div>
          <section {...sheet}>{children}</section>
        </div>
      </div>
    </main>
  );
}
