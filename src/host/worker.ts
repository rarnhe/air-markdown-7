import { foldImages } from "../core/media.ts";
self.onmessage = async (event: MessageEvent<Blob>) => {
  try {
    self.postMessage(foldImages(await event.data.text()));
  } catch {
    self.postMessage(null);
  }
};
