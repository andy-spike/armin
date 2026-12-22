import type * as React from "react";
import { useEffect, useRef, useState } from "react";

import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const resizeCallbacks = new WeakMap<Element, () => void>();
let sharedObserver: ResizeObserver | undefined;

function observeSize(element: Element, onResize: () => void) {
  sharedObserver ??= new ResizeObserver((entries) => {
    for (const entry of entries) resizeCallbacks.get(entry.target)?.();
  });
  resizeCallbacks.set(element, onResize);
  sharedObserver.observe(element);
  return () => {
    sharedObserver?.unobserve(element);
    resizeCallbacks.delete(element);
  };
}

export function useIsTruncated<T extends HTMLElement>(label: string | undefined) {
  const ref = useRef<T>(null);
  const [truncated, setTruncated] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return observeSize(el, () =>
      setTruncated(el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight + 1),
    );
  }, [label, truncated]);

  return { ref, truncated };
}

export function TruncatedLabel({
  label,
  tooltip = label,
  side = "top",
  className,
}: {
  label: string;
  tooltip?: React.ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
}) {
  const { ref, truncated } = useIsTruncated<HTMLSpanElement>(label);

  const span = (
    <span ref={ref} className={cn("block min-w-0 flex-1 truncate text-left", className)}>
      {label}
    </span>
  );

  if (!truncated) return span;
  return (
    <Tooltip content={tooltip} side={side}>
      {span}
    </Tooltip>
  );
}

export function ClampedLabel({
  label,
  lines,
  side = "top",
  className,
}: {
  label: string;
  lines: 2 | 3;
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
}) {
  const { ref, truncated } = useIsTruncated<HTMLSpanElement>(label);

  const span = (
    <span
      ref={ref}
      className={cn(
        "block min-w-0 break-words",
        lines === 2 ? "line-clamp-2" : "line-clamp-3",
        className,
      )}
    >
      {label}
    </span>
  );

  if (!truncated) return span;
  return (
    <Tooltip content={label} side={side}>
      {span}
    </Tooltip>
  );
}
