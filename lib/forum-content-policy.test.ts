import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assertContentPolicyAllowed, normalizeForForumMatch } from "@/lib/forum-content-policy";

describe("normalizeForForumMatch", () => {
  it("quita tildes", () => {
    assert.equal(normalizeForForumMatch("PÚTA"), "puta");
    assert.equal(normalizeForForumMatch("Mierda"), "mierda");
  });
});

describe("assertContentPolicyAllowed", () => {
  it("permite texto neutro", () => {
    const r = assertContentPolicyAllowed({
      title: "Busco electricista",
      body: "Hola, necesito revisar el tablero en Palermo. Gracias.",
      guestName: null,
    });
    assert.equal(r.ok, true);
  });

  it("rechaza insulto en el cuerpo", () => {
    const r = assertContentPolicyAllowed({
      body: "Sos un pelotudo",
    });
    assert.equal(r.ok, false);
    if (!r.ok) {
      assert.equal(r.code, "CONTENT_POLICY");
      assert.ok(r.message.length > 0);
    }
  });

  it("rechaza variante con tilde", () => {
    const r = assertContentPolicyAllowed({
      body: "Qué PÚTA suerte",
    });
    assert.equal(r.ok, false);
  });

  it("rechaza nombre de invitado", () => {
    const r = assertContentPolicyAllowed({
      body: "Comentario limpio",
      guestName: "mierda total",
    });
    assert.equal(r.ok, false);
  });

  it("rechaza frase bloqueada", () => {
    const r = assertContentPolicyAllowed({
      body: "Che hijo de puta no me gustó",
    });
    assert.equal(r.ok, false);
  });

  it("no bloquea subcadena accidental dentro de palabra larga", () => {
    const r = assertContentPolicyAllowed({
      body: "Necesito disputar una factura con el consorcio.",
    });
    assert.equal(r.ok, true);
  });

  it("reseña: revisa comentario + trabajo + tiempo como un solo cuerpo", () => {
    const r = assertContentPolicyAllowed({
      body: ["Todo bien", "Instalación de luz", "medio día"].join("\n"),
    });
    assert.equal(r.ok, true);
    const bad = assertContentPolicyAllowed({
      body: ["Buen trabajo", "mierda en el zócalo"].join("\n"),
    });
    assert.equal(bad.ok, false);
  });
});
