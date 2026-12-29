import type { ReactNode } from "react";
import { Link, style, type Href } from "one";
import { tokens, uiStyles } from "../lib/theme";

const base = style({
  position: "relative",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  minHeight: 44,
  paddingInline: 16,
  paddingBlock: 10,
  borderRadius: 0,
  borderWidth: 1,
  borderStyle: "solid",
  fontSize: 16,
  fontWeight: 500,
  lineHeight: "20px",
  textAlign: "center",
  transitionProperty: "background-color, border-color, color",
  transitionDuration: "80ms",
});

const variants = {
  primary: style({
    borderColor: { default: tokens.accent, hover: tokens.accentDeep, active: tokens.accentDeep },
    backgroundColor: {
      default: tokens.accent,
      hover: tokens.accentDeep,
      active: tokens.accentDeep,
    },
    color: tokens.onAccent,
  }),
  outline: style({
    borderColor: tokens.borderStrong,
    backgroundColor: {
      default: tokens.surface,
      hover: tokens.surfaceSunken,
      active: tokens.surfaceSunken,
    },
    color: tokens.ink,
  }),
  destructive: style({
    borderColor: { default: tokens.again, active: tokens.accentDeep },
    backgroundColor: { default: tokens.again, active: tokens.accentDeep },
    color: tokens.onAccent,
  }),
  ghost: style({
    borderColor: "transparent",
    backgroundColor: "transparent",
    color: { default: tokens.muted, hover: tokens.ink, active: tokens.ink },
    minWidth: 44,
    paddingInline: 0,
  }),
};

const disabledStyle = style({
  borderColor: tokens.border,
  backgroundColor: tokens.surfaceSunken,
  color: tokens.muted,
});

const disabledQuiet = style({ color: tokens.faint });

const alignEnd = style({ justifyContent: "flex-end" });

const largeStyle = style({ minHeight: 52, fontSize: 17, width: "100%" });

const actionStyle = style(uiStyles.actionLabel, { minHeight: 60 });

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
  action = false,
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
  action?: boolean;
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
        action && actionStyle,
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
