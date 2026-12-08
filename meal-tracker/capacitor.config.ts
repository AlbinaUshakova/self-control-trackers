import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.albinaushakova.eatlog",
  appName: "EatLog",
  webDir: "dist",
  backgroundColor: "#faf8f5",
  ios: { contentInset: "never", preferredContentMode: "mobile", webContentsDebuggingEnabled: false },
  server: {
    androidScheme: "https"
  }
};

export default config;
