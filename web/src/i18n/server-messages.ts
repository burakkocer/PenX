// Translates the English error messages the Go backend returns in {"error": "..."}.
//
// The backend keeps returning plain English (its API contract is unchanged); this layer
// maps known messages to the active UI language on the client. Lookup is exact first,
// then by printf-style patterns ("Too many attempts, retry in %d seconds"), whose Turkish
// values use numbered placeholders ({1}, {2}, ...). Unknown or dynamic messages
// (for example wrapped inner errors) are shown unchanged: English is the safe fallback.
import { locale } from "./index";
import trServer from "./server-locales/tr.json";

type Entry = { re: RegExp; value: string };

const SERVER_DICTIONARIES: Record<string, Record<string, string>> = {
  tr: trServer as Record<string, string>,
};

const verbPattern = /%[sdvq]|%%/g;

function toRegExp(format: string): RegExp {
  let out = "";
  let last = 0;
  for (const m of format.matchAll(verbPattern)) {
    out += escapeRe(format.slice(last, m.index));
    out += m[0] === "%%" ? "%" : m[0] === "%d" ? "(-?\\d+)" : m[0] === "%q" ? '"(.*?)"' : "(.+?)";
    last = (m.index ?? 0) + m[0].length;
  }
  out += escapeRe(format.slice(last));
  return new RegExp(`^${out}$`, "s");
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

let cache: { exact: Record<string, string>; patterns: Entry[] } | null = null;

function build() {
  const dict = SERVER_DICTIONARIES[locale] ?? {};
  const exact: Record<string, string> = {};
  const patterns: Entry[] = [];
  for (const [key, value] of Object.entries(dict)) {
    if (key.includes("%")) patterns.push({ re: toRegExp(key), value });
    else exact[key] = value;
  }
  // Longer (more specific) patterns first.
  patterns.sort((a, b) => b.re.source.length - a.re.source.length);
  return { exact, patterns };
}

/** Returns the message in the UI language when a translation is known, otherwise unchanged. */
export function translateServerError(message: string): string {
  if (!SERVER_DICTIONARIES[locale]) return message;
  cache ??= build();
  if (Object.hasOwn(cache.exact, message)) return cache.exact[message];
  for (const { re, value } of cache.patterns) {
    const m = re.exec(message);
    if (m) return value.replace(/\{(\d+)\}/g, (_, n: string) => m[Number(n)] ?? "");
  }
  return message;
}
