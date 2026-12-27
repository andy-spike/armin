export type TabIconProps = {
  color: unknown;
  size: number;
  focused: boolean;
};

function iconProps({ color, size }: TabIconProps) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: typeof color === "string" ? color : "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
}

function tint({ color, focused }: TabIconProps) {
  if (!focused) return { fill: "none" };
  return { fill: typeof color === "string" ? color : "currentColor", fillOpacity: 0.2 };
}

export function ReviewTabIcon(props: TabIconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M7 4h10" />
      <rect x="4" y="8" width="16" height="12" rx="2" {...tint(props)} />
      <path d="M8 12.5h8" />
      <path d="M8 16h5" />
    </svg>
  );
}

export function DecksTabIcon(props: TabIconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M12 3.5 21 8l-9 4.5L3 8z" {...tint(props)} />
      <path d="m3 12.25 9 4.5 9-4.5" />
      <path d="m3 16.5 9 4.5 9-4.5" />
    </svg>
  );
}

export function BrowseTabIcon(props: TabIconProps) {
  return (
    <svg {...iconProps(props)}>
      <circle cx="11" cy="11" r="7" {...tint(props)} />
      <path d="m16 16 4.5 4.5" />
    </svg>
  );
}

export function StatsTabIcon(props: TabIconProps) {
  return (
    <svg {...iconProps(props)}>
      <rect x="4" y="12" width="4" height="8" rx="1" {...tint(props)} />
      <rect x="10" y="4" width="4" height="16" rx="1" {...tint(props)} />
      <rect x="16" y="9" width="4" height="11" rx="1" {...tint(props)} />
    </svg>
  );
}
