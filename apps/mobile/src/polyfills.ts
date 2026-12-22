import { getRandomValues, randomUUID } from "expo-crypto";

if (!globalThis.crypto) {
  Object.defineProperty(globalThis, "crypto", {
    value: {},
    configurable: true,
  });
}

if (typeof globalThis.crypto.randomUUID !== "function") {
  Object.defineProperty(globalThis.crypto, "randomUUID", {
    value: randomUUID,
    configurable: true,
  });
}

if (typeof globalThis.crypto.getRandomValues !== "function") {
  Object.defineProperty(globalThis.crypto, "getRandomValues", {
    value: getRandomValues,
    configurable: true,
  });
}
