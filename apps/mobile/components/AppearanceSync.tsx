import { useEffect } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "@armin/backend/api";
import { DEFAULT_APPEARANCE, type Appearance } from "@armin/core/themes";
import { applyAppearance, resetThemes, restoreScheme } from "../lib/appearance";

export function AppearanceSync() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const remote = useQuery(api.appearance.get, isAuthenticated ? {} : "skip");

  useEffect(restoreScheme, []);

  useEffect(() => {
    if (remote !== undefined) applyAppearance(remote ?? DEFAULT_APPEARANCE);
  }, [remote]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) resetThemes();
  }, [isLoading, isAuthenticated]);

  return null;
}

export function useSaveAppearance() {
  const save = useMutation(api.appearance.set).withOptimisticUpdate((store, next) => {
    store.setQuery(api.appearance.get, {}, next);
  });
  return (next: Appearance) => save(next);
}
