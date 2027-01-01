import { test } from "node:test";
import assert from "node:assert/strict";
import { cabeceras, mismoOrigen, redDe } from "../lib/seguridad.ts";
import { nivelHablado, realzar } from "../lib/realce.ts";

const pedido = (h: Record<string, string>, method = "POST") => new Request("https://ab-cartas.vercel.app/api/x", { method, headers: { host: "ab-cartas.vercel.app", ...h } });

test("solo la propia página puede cambiar cosas", () => {
  assert.ok(mismoOrigen(pedido({ origin: "https://ab-cartas.vercel.app", "sec-fetch-site": "same-origin" })));
  assert.ok(mismoOrigen(pedido({})), "una herramienta sin navegador no manda origen");
  assert.ok(mismoOrigen(pedido({ origin: "https://otro.com" }, "GET")));
  assert.ok(!mismoOrigen(pedido({ origin: "https://otro.com" })));
  assert.ok(!mismoOrigen(pedido({ origin: "null" })));
  assert.ok(!mismoOrigen(pedido({ "sec-fetch-site": "cross-site" })));
});

test("las direcciones IPv6 se cuentan por bloque", () => {
  assert.equal(redDe("2001:db8:aa:bb:1:2:3:4"), redDe("2001:0db8:00aa:00bb::9"));
  assert.notEqual(redDe("2001:db8:aa:bb::1"), redDe("2001:db8:aa:cc::1"));
  assert.equal(redDe("::ffff:10.0.0.7"), "10.0.0.7");
  assert.equal(redDe("10.0.0.7"), "10.0.0.7");
  assert.equal(redDe(""), "local");
});

test("las cabeceras bloquean marcos ajenos y no permiten eval en producción", () => {
  const h = Object.fromEntries(cabeceras(false).map((c) => [c.key, c.value]));
  assert.match(h["Content-Security-Policy"], /frame-ancestors 'self'/);
  assert.match(h["Content-Security-Policy"], /object-src 'none'/);
  assert.doesNotMatch(h["Content-Security-Policy"], /'unsafe-eval'/);
  assert.match(h["Permissions-Policy"], /microphone=\(self\)/);
  assert.ok(h["Strict-Transport-Security"]);
});

test("la voz sube de volumen sin pasarse del tope", () => {
  const x = new Float32Array(8000).map((_, i) => Math.sin(i / 7) * (i % 900 === 0 ? 0.9 : 0.12)), antes = nivelHablado(x);
  const g = realzar(x);
  assert.ok(g > 1.5 && nivelHablado(x) > antes * 1.5);
  assert.ok(x.every((v) => Math.abs(v) <= 0.97));
  const mudo = new Float32Array(100); assert.equal(realzar(mudo), 1);
});
