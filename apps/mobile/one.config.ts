import type { OneProjectOptions } from "one";

export default {
  app: {
    name: "Armin",
    scheme: "armin",
    version: "0.1.0",
    icon: {
      source: "./assets/icon.png",
      backgroundColor: "#ff2e88",
    },
  },
  react: {
    compiler: true,
  },
  web: {
    defaultRenderMode: "spa",
  },
  native: {
    app: {
      splash: {
        source: "./assets/icon.png",
        width: 96,
        backgroundColor: "#eceeed",
        dark: { backgroundColor: "#141414" },
      },
      ios: {
        bundleId: "app.armincards.mobile",
      },
      android: {
        applicationId: "app.armincards.mobile",
        adaptiveIcon: {
          foreground: "./assets/adaptive-icon.png",
          backgroundColor: "#ff2e88",
        },
      },
    },
  },
} satisfies OneProjectOptions;
