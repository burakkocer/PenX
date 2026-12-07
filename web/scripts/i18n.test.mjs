import ts from "typescript";

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";

const sourceURL = new URL("../src/i18n/index.ts", import.meta.url);
const require = createRequire(sourceURL);
const code = ts.transpileModule(readFileSync(sourceURL, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText;

function load({ saved = null, languages = ["en-US"], language = "en-US", blocked = false, server = false } = {}) {
  const writes = [];
  let reloads = 0;
  const context = { exports: {}, require };
  if (!server) {
    context.document = { documentElement: { lang: "en" } };
    context.window = {
      localStorage: {
        getItem(key) {
          assert.equal(key, "penx.locale");
          if (blocked) throw new Error("Storage blocked");
          return saved;
        },
        setItem(key, value) {
          if (blocked) throw new Error("Storage blocked");
          writes.push([key, value]);
        },
      },
      navigator: { languages, language },
      location: {
        reload: () => {
          reloads++;
        },
      },
    };
  }
  vm.runInNewContext(code, context, { filename: "i18n/index.js" });
  return { api: context.exports, document: context.document, writes, reloads: () => reloads };
}

test("static export remains English and unknown keys fall back safely", () => {
  const { api } = load({ server: true });
  assert.equal(api.locale, "en");
  assert.equal(api.intlLocale, "en-US");
  assert.equal(api.t("Unknown {value}", { value: 3 }), "Unknown 3");
});

test("saved Brazilian Portuguese preference wins and sets the document and Intl locale", () => {
  const { api, document } = load({ saved: "pt-BR", languages: ["tr-TR"] });
  assert.equal(api.locale, "pt-BR");
  assert.equal(api.intlLocale, "pt-BR");
  assert.equal(document.documentElement.lang, "pt-BR");
  assert.equal(api.t("Language"), "Idioma");
  assert.equal(api.t("{count} tasks", { count: 3 }), "3 tarefas");
  assert.equal(api.t("Task #{id}", { id: 7 }), "Tarefa #7");
  assert.equal(api.t("constructor"), "constructor");
  assert.equal(api.t("__proto__"), "__proto__");
});

test("Portuguese browser tags, fallback languages and blocked storage", () => {
  for (const tag of ["pt", "pt-BR", "pt-PT", "PT-br"]) {
    assert.equal(load({ languages: [tag] }).api.locale, "pt-BR");
  }
  assert.equal(load({ saved: "invalid", languages: ["fr-FR", "pt-BR"] }).api.locale, "pt-BR");
  assert.equal(load({ blocked: true, languages: ["pt-BR"] }).api.locale, "pt-BR");
  assert.equal(load({ languages: null, language: "pt-BR" }).api.locale, "pt-BR");
  assert.equal(load({ languages: [], language: "pt-BR" }).api.locale, "en");
});

test("existing English and Turkish preferences and formatting are preserved", () => {
  const english = load({ saved: "en", languages: ["fr-FR"] }).api;
  const turkish = load({ saved: "tr", languages: ["fr-FR"] }).api;
  assert.equal(english.locale, "en");
  assert.equal(english.t("Language"), "Language");
  assert.equal(turkish.locale, "tr");
  assert.equal(turkish.intlLocale, "tr-TR");
  assert.equal(turkish.t("Language"), "Dil");
  assert.equal(load({ languages: ["tr-TR"] }).api.locale, "tr");
});

test("switching persists the existing storage key and reloads once", () => {
  const state = load();
  state.api.setLocale("en");
  assert.equal(state.reloads(), 0);
  state.api.setLocale("tr");
  assert.deepEqual(state.writes, [["penx.locale", "tr"]]);
  assert.equal(state.reloads(), 1);
  const blocked = load({ blocked: true });
  assert.doesNotThrow(() => blocked.api.setLocale("tr"));
  assert.equal(blocked.reloads(), 1);
});

test("switching to Brazilian Portuguese persists the locale and reloads once", () => {
  const state = load();
  state.api.setLocale("pt-BR");
  assert.deepEqual(state.writes, [["penx.locale", "pt-BR"]]);
  assert.equal(state.reloads(), 1);
});
