import { useEffect, useState } from "react";
import { ConvexHttpClient } from "convex/browser";
import type { FunctionReturnType } from "convex/server";
import { api } from "@armin/backend/api";
import { convexUrl, isBackendConfigured } from "./env";

type AuthFeatures = FunctionReturnType<typeof api.account.authFeatures>;

let loaded: AuthFeatures | undefined;

export function useAuthFeatures() {
  const [features, setFeatures] = useState(loaded);

  useEffect(() => {
    if (!isBackendConfigured) return;
    let active = true;
    void new ConvexHttpClient(convexUrl)
      .query(api.account.authFeatures, {})
      .then((next) => {
        loaded = next;
        if (active) setFeatures(next);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return features;
}

export function isEmailAddress(value: string) {
  return /^[^\s@]+@[^\s@]+$/.test(value.trim());
}

export const INVALID_EMAIL_MESSAGE = "Enter a valid email address.";
