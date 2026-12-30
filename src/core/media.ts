export function foldImages(source: string) {
  const images = new Map<string, string>(),
    reverse = new Map<string, string>();
  const text = source.replace(
    /data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+/gi,
    (value) => {
      if (value.length < 128) return value;
      const seen = reverse.get(value);
      if (seen) return seen;
      const key = "⟦Base64图片#" + (images.size + 1) + "已折叠⟧";
      reverse.set(value, key);
      images.set(key, value);
      return key;
    },
  );
  return { text, images };
}
