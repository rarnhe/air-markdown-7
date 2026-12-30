export interface FilePort {
  /** Only create a new file. Never replace an existing document. */
  createAndRead(dir: string, name: string, text: string): string;
}
