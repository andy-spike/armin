export const DAY = 86_400_000;

export const count = (amount: number, unit: string) =>
  `${amount} ${unit}${amount === 1 ? "" : "s"}`;

export function span(wait: number) {
  if (wait < DAY / 2) return count(Math.round(wait / 60_000), "minute");
  const days = Math.round(wait / DAY);
  if (days < 100) return count(days, "day");
  if (days < 700) return count(Math.round(days / 30.4), "month");
  return `${(days / 365).toFixed(1)} years`;
}
