import type { ReactNode } from "react";
import { Link, style, type Href } from "one";
import { tokens } from "../lib/theme";

const base = style({
  position: "relative",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  minHeight: 44,
  paddingInline: 16,
  paddingBlock: 10,
  borderRadius: 8,
  borderWidth: 1,
  borderStyle: "solid",
  fontSize: 15,
  fontWeight: 500,
  lineHeight: "20px",
  textAlign: "center",
  transitionProperty: "background-color, border-color, color",
  transitionDuration: "80ms",
});

const variants = {
  primary: style({
    borderColor: { default: tokens.accent, active: tokens.accentDeep },
    backgroundColor: { default: tokens.accent, active: tokens.accentDeep },
    color: tokens.onAccent,
  }),
  outline: style({
    borderColor: tokens.ui3,
    backgroundColor: { default: tokens.paper, active: tokens.bg2 },
    color: tokens.ink,
  }),
  ghost: style({
    borderColor: "transparent",
    backgroundColor: "transparent",
    color: { default: tokens.muted, active: tokens.ink },
    minWidth: 44,
    paddingInline: 0,
  }),
};

const disabledStyle = style({
  borderColor: tokens.ui,
  backgroundColor: tokens.ui,
  color: tokens.muted,
});

const disabledQuiet = style({ color: tokens.markRest });

const alignEnd = style({ justifyContent: "flex-end" });

const largeStyle = style({ minHeight: 52, fontSize: 16, width: "100%" });

const spinnerSlot = style({
  position: "absolute",
  top: 0,
  right: 14,
  bottom: 0,
  display: "flex",
  alignItems: "center",
});

type Variant = keyof typeof variants;

export function buttonStyle(variant: Variant = "primary", large = false) {
  return style(base, variants[variant], large && largeStyle);
}

export function Button({
  variant = "primary",
  type = "button",
  large = false,
  align = "center",
  busy = false,
  disabled = false,
  label,
  onClick,
  children,
}: {
  variant?: Variant;
  type?: "button" | "submit";
  large?: boolean;
  align?: "center" | "end";
  busy?: boolean;
  disabled?: boolean;
  label?: string;
  onClick?: () => void;
  children: ReactNode;
}) {
  const muted = disabled && !busy;
  return (
    <button
      type={type}
      aria-label={label}
      aria-busy={busy || undefined}
      disabled={disabled || busy}
      onClick={onClick}
      {...style(
        base,
        variants[variant],
        large && largeStyle,
        align === "end" && alignEnd,
        muted && (variant === "primary" ? disabledStyle : disabledQuiet),
      )}
    >
      {children}
      {busy ? (
        <span aria-hidden="true" {...spinnerSlot}>
          <span className="armin-spinner" />
        </span>
      ) : null}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  large = false,
  onPressIn,
  children,
}: {
  href: Href;
  variant?: Variant;
  large?: boolean;
  onPressIn?: () => void;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      onPointerDown={onPressIn}
      onTouchStart={onPressIn}
      {...buttonStyle(variant, large)}
    >
      {children}
    </Link>
  );
}
