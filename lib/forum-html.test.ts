import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  forumBodyToPlainExcerpt,
  htmlToPlainTextForModeration,
  isForumHtmlEmptyForPublish,
  isProbablyForumHtml,
  plainTextToForumHtml,
  sanitizeForumHtml,
} from "@/lib/forum-html";

describe("sanitizeForumHtml", () => {
  it("elimina script", () => {
    const s = sanitizeForumHtml('<p>Hola</p><script>alert(1)</script><p>x</p>');
    assert.ok(!s.toLowerCase().includes("script"));
    assert.ok(s.includes("Hola"));
  });

  it("permite negrita y enlaces http", () => {
    const s = sanitizeForumHtml(
      '<p><strong>Hola</strong> <a href="https://ejemplo.com">link</a></p>',
    );
    assert.ok(s.includes("<strong>"));
    assert.ok(s.includes('href="https://ejemplo.com"'));
  });
});

describe("htmlToPlainTextForModeration", () => {
  it("extrae texto para moderación", () => {
    const plain = htmlToPlainTextForModeration("<p>Hola <strong>mundo</strong></p>");
    assert.equal(plain, "Hola mundo");
  });

  it("incluye insulto dentro de strong para política", () => {
    const html = "<p>Sos un <strong>pelotudo</strong> malo</p>";
    const plain = htmlToPlainTextForModeration(sanitizeForumHtml(html));
    assert.ok(plain.includes("pelotudo"));
  });
});

describe("isProbablyForumHtml", () => {
  it("detecta HTML típico", () => {
    assert.equal(isProbablyForumHtml("solo texto sin tags"), false);
    assert.equal(isProbablyForumHtml("<p>Publicación</p>"), true);
  });
});

describe("isForumHtmlEmptyForPublish", () => {
  it("considera vacío solo párrafo vacío", () => {
    assert.equal(isForumHtmlEmptyForPublish("<p></p>"), true);
    assert.equal(isForumHtmlEmptyForPublish("<p><br></p>"), true);
    assert.equal(isForumHtmlEmptyForPublish("<p>Hola</p>"), false);
  });
});

describe("forumBodyToPlainExcerpt", () => {
  it("para HTML devuelve texto sin tags", () => {
    const ex = forumBodyToPlainExcerpt("<p>Una <strong>prueba</strong> larga ".repeat(10) + "</p>", 40);
    assert.ok(!ex.includes("<"));
    assert.ok(ex.length <= 42);
  });

  it("con bodyFormat html trata el cuerpo como HTML aunque no parezca heurístico", () => {
    const ex = forumBodyToPlainExcerpt("<p>x</p>", 10, "html");
    assert.equal(ex, "x");
  });

  it("con bodyFormat plain no interpreta tags", () => {
    const ex = forumBodyToPlainExcerpt("<p>hola</p>", 50, "plain");
    assert.ok(ex.includes("<"));
  });
});

describe("plainTextToForumHtml", () => {
  it("escapa y preserva saltos de línea", () => {
    const h = plainTextToForumHtml('a < b\nlinea2');
    assert.ok(h.startsWith("<p>"));
    assert.ok(h.includes("&lt;"));
    assert.ok(h.includes("<br>"));
  });
});
