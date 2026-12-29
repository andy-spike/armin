import { Fragment, type ReactNode } from "react";
import { Menu } from "one/ui";
import { uiStyles } from "../lib/theme";

export type MenuAction = {
  label: string;
  destructive?: boolean;
  onSelect: () => void;
};

export function ActionMenu({
  label,
  groups,
  children,
}: {
  label: string;
  groups: readonly (readonly MenuAction[])[];
  children: ReactNode;
}) {
  return (
    <Menu.Root>
      <Menu.Trigger aria-label={label} {...uiStyles.iconTrigger}>
        {children}
      </Menu.Trigger>
      <Menu.Popup side="bottom" align="end">
        {groups.map((group, index) => (
          <Fragment key={group[0]?.label}>
            {index > 0 ? <Menu.Separator /> : null}
            {group.map((action) => (
              <Menu.Item key={action.label} onClick={action.onSelect}>
                {action.label}
              </Menu.Item>
            ))}
          </Fragment>
        ))}
      </Menu.Popup>
    </Menu.Root>
  );
}
