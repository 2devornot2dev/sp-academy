// lib/books/reading-pair.ts
export type BookPairMode = "target-native" | "native-target" | "native-native";

export function parseBookPairMode(raw?: string | null): BookPairMode {
  if (raw === "native-target") return "native-target";
  if (raw === "native-native") return "native-native";
  return "target-native";
}

export function shortLangCode(locale?: string | null): string {
  return (locale || "en-US").split("-")[0].toUpperCase();
}

export function buildBookReaderHref(slug: string, mode: BookPairMode): string {
  if (mode === "target-native") return `/books/${slug}`;
  return `/books/${slug}?mode=${mode}`;
}

export function getBookPairOptions(targetLang: string, nativeLang: string) {
  const t = shortLangCode(targetLang);
  const n = shortLangCode(nativeLang);

  return [
    {
      mode: "target-native" as const,
      label: `${t}→${n}`,
      title: `Read in ${t} with ${n} hints (checkpoints & progress)`,
    },
    {
      mode: "native-target" as const,
      label: `${n}→${t}`,
      title: `Read in ${n} with ${t} hints`,
    },
    {
      mode: "native-native" as const,
      label: n,
      title: `Pure ${n} story mode (no checkpoints)`,
    },
  ];
}