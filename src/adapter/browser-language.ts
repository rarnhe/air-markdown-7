export const languageNames = { "zh-CN": "简体中文", en: "English" };
export function chooseLanguage(saved: string | null, system: string) {
  return /^zh(?:[-_]|$)/i.test(saved || system) ? "zh-CN" : "en";
}
export function translate(
  dict: Record<string, string>,
  key: string,
  args: unknown[],
) {
  return (dict[key] ?? key).replace(/\{(\d+)\}/g, (match, index) =>
    index < args.length ? String(args[index]) : match,
  );
}
