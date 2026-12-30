export interface DialogPort {
  /** Empty string means cancelled. No browser-supplied path is accepted. */
  pick(): string;
}
