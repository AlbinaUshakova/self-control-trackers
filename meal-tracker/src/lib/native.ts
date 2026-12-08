import { Capacitor, registerPlugin } from "@capacitor/core";

export const isNativeIOS = Capacitor.isNativePlatform() && Capacitor.getPlatform() === "ios";

interface NativeAPI {
  readState(): Promise<{ initialized: boolean; values: Record<string, string> }>;
  writeState(options: { values: Record<string, string> }): Promise<void>;
  shareFile(options: { fileName: string; content: string; title: string }): Promise<{ completed: boolean }>;
  openTemporaryChat(options: { prompt: string }): Promise<void>;
}

export const Native = registerPlugin<NativeAPI>("EatLogNative");

export async function shareTextFile(fileName: string, content: string, mimeType: string, title: string) {
  if (isNativeIOS) return (await Native.shareFile({ fileName, content, title })).completed;
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
