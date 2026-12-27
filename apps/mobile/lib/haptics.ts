import { One } from "one";

export function hapticSelect() {
  if (process.env.ONE_PLATFORM === "android") {
    One.Haptics.performAndroidHaptics("segment-tick");
    return;
  }
  One.Haptics.selection();
}

export function hapticReveal() {
  if (process.env.ONE_PLATFORM === "android") {
    One.Haptics.performAndroidHaptics("clock-tick");
    return;
  }
  One.Haptics.selection();
}

export function hapticRate(rating: 1 | 2 | 3 | 4) {
  if (process.env.ONE_PLATFORM === "android") {
    if (rating === 1) {
      One.Haptics.performAndroidHaptics("reject");
    } else if (rating === 2) {
      One.Haptics.performAndroidHaptics("keyboard-tap");
    } else {
      One.Haptics.performAndroidHaptics("confirm");
    }
    return;
  }
  One.Haptics.impact(rating === 1 ? "medium" : "light");
}

export function hapticAction() {
  if (process.env.ONE_PLATFORM === "android") {
    One.Haptics.performAndroidHaptics("context-click");
    return;
  }
  One.Haptics.impact("light");
}
