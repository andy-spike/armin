import { useRef, useState, type ReactNode } from "react";
import { style, useWindowSize } from "one";
import { Popover } from "one/ui";
import { hapticSelect } from "../lib/haptics";
import { tokens, uiStyles } from "../lib/theme";
import { useBackDismiss } from "../lib/use-back-dismiss";
import type { MenuAction } from "./ActionMenu";

const ITEM_HEIGHT = 48;
const EDGE_GAP = 24;

const popup = style({
  position: "fixed",
  left: "auto",
  bottom: "auto",
  display: "flex",
  flexDirection: "column",
  minWidth: 200,
  margin: 0,
  padding: 0,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: tokens.outline,
  backgroundColor: tokens.surface,
  animationName: "armin-fade",
  animationDuration: "120ms",
});

const group = style({ display: "flex", flexDirection: "column" });

const groupDivider = style({
  borderTopWidth: 1,
  borderTopStyle: "solid",
  borderTopColor: tokens.border,
});

const item = style({
  display: "flex",
  alignItems: "center",
  height: ITEM_HEIGHT,
  paddingInline: 16,
  borderWidth: 0,
  backgroundColor: { default: "transparent", active: tokens.surfaceSunken },
  color: tokens.ink,
  fontSize: 16,
  fontWeight: 500,
  lineHeight: "20px",
  textAlign: "left",
});

const destructiveItem = style({ color: tokens.again });

export function ActionMenu({
  label,
  groups,
  children,
}: {
  label: string;
  groups: readonly (readonly MenuAction[])[];
  children: ReactNode;
}) {
  const trigger = useRef<One.Element>(null);
  const [position, setPosition] = useState<{ top: number; right: number } | null>(null);
  const { width, height } = useWindowSize();

  useBackDismiss(position !== null, () => setPosition(null));

  const show = () => {
    const rect = trigger.current?.getBoundingClientRect();
    if (!rect) return;
    hapticSelect();
    const menuHeight = groups.flat().length * ITEM_HEIGHT + groups.length + 1;
    setPosition({
      top: Math.max(EDGE_GAP, Math.min(rect.bottom, height - menuHeight - EDGE_GAP)),
      right: width - rect.right,
    });
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={position !== null}
        {...uiStyles.iconTrigger}
        onClick={show}
      >
        {children}
      </button>
      {position ? (
        <Popover.Root
          open
          onOpenChange={(next) => {
            if (!next) setPosition(null);
          }}
        >
          <Popover.Popup role="menu" aria-label={label} {...popup} style={position}>
            {groups.map((actions, index) => (
              <div key={actions[0]?.label} {...style(group, index > 0 && groupDivider)}>
                {actions.map((action) => (
                  <button
                    key={action.label}
                    type="button"
                    role="menuitem"
                    {...style(item, action.destructive && destructiveItem)}
                    onClick={() => {
                      hapticSelect();
                      setPosition(null);
                      action.onSelect();
                    }}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            ))}
          </Popover.Popup>
        </Popover.Root>
      ) : null}
    </>
  );
}
