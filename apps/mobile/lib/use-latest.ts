import { useState } from "react";

export function useLatest<T>(value: T | undefined) {
  const [latest, setLatest] = useState(value);
  if (value !== undefined && value !== latest) setLatest(value);
  return value === undefined ? latest : value;
}
