declare function renderMathInElement(
  element: HTMLElement,
  options: object,
): void;
renderMathInElement(document.body, {
  delimiters: [
    { left: "$$", right: "$$", display: true },
    { left: "$", right: "$", display: false },
  ],
  throwOnError: false,
});
