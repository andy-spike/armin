import type { OneProjectOptions } from "one";

export default {
  app: {
    name: "Armin",
    scheme: "armin",
    version: "0.1.0",
    icon: {
      source: "./assets/icon.png",
      backgroundColor: "#1C6C66",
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
        backgroundColor: "#fffcf0",
        dark: { backgroundColor: "#100f0f" },
      },
      ios: {
        bundleId: "app.armincards.mobile",
      },
      android: {
        applicationId: "app.armincards.mobile",
      },
    },
  },
} satisfies OneProjectOptions;
