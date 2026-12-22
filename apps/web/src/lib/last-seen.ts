import type { QueryKey } from "@tanstack/react-query";
import { getFunctionName, type FunctionReference, type FunctionReturnType } from "convex/server";

const MAX_REMEMBERED = 100;
const remembered = new Map<string, unknown>();

function identity(name: unknown, args: unknown) {
  const entries = Object.entries(args as Record<string, unknown>)
    .filter(([key]) => key !== "now")
    .sort(([a], [b]) => (a < b ? -1 : 1));
  return JSON.stringify([name, entries]);
}

export function rememberResult([kind, name, args]: QueryKey, data: unknown) {
  if (kind !== "convexQuery" || !args || typeof args !== "object") return;
  const key = identity(name, args);
  remembered.delete(key);
  remembered.set(key, data);
  if (remembered.size > MAX_REMEMBERED) remembered.delete(remembered.keys().next().value!);
}

export function lastSeen<Query extends FunctionReference<"query">>(query: Query, args: object) {
  return remembered.get(identity(getFunctionName(query), args)) as
    | FunctionReturnType<Query>
    | undefined;
}
