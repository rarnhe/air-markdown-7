type DocumentData = { text: string; images: Map<string, string> };
export function createReader(fold: (value: string) => DocumentData) {
  return async function read(file: Blob) {
    const fallback = async () => fold(await file.text());
    if (!window.Worker || file.size < 131072) return fallback();
    let worker: Worker | undefined;
    try {
      worker = new Worker("/worker.js");
      const result = await new Promise<DocumentData>((resolve, reject) => {
        worker!.onmessage = (e) => (e.data ? resolve(e.data) : reject());
        worker!.onerror = reject;
        worker!.onmessageerror = reject;
        worker!.postMessage(file);
      });
      return result;
    } catch {
      return fallback();
    } finally {
      worker?.terminate();
    }
  };
}
