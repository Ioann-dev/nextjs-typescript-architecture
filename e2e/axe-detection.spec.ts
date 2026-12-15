import { expect, test } from "@playwright/test";

import { findViolations } from "./axe";

/**
 * Proves the accessibility audit can fail. The page-level audits in
 * accessibility.spec.ts only mean something if this same helper reports real
 * problems when they exist, so each fixture below breaks exactly one rule.
 * Fixtures are inline HTML, isolated from the application.
 */
const doc = (
  body: string,
  { lang = 'lang="en"', title = "<title>Fixture</title>" } = {},
) =>
  `<!doctype html><html ${lang}><head><meta charset="utf-8">${title}</head><body><main>${body}</main></body></html>`;

const fixtures: { name: string; html: string; expectedRule: string }[] = [
  {
    name: "image without alternative text",
    html: doc('<h1>Page</h1><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">'),
    expectedRule: "image-alt",
  },
  {
    name: "button without an accessible name",
    html: doc("<h1>Page</h1><button></button>"),
    expectedRule: "button-name",
  },
  {
    name: "form control without a label",
    html: doc('<h1>Page</h1><input type="text">'),
    expectedRule: "label",
  },
  {
    name: "insufficient colour contrast",
    html: doc(
      '<h1>Page</h1><p style="color:#bbbbbb;background:#ffffff">Hard to read</p>',
    ),
    expectedRule: "color-contrast",
  },
  {
    name: "document without a language",
    html: doc("<h1>Page</h1>", { lang: "" }),
    expectedRule: "html-has-lang",
  },
  {
    name: "link without discernible text",
    html: doc('<h1>Page</h1><a href="/x"></a>'),
    expectedRule: "link-name",
  },
  {
    name: "invalid ARIA attribute value",
    html: doc(
      '<h1>Page</h1><div role="checkbox" aria-checked="maybe" tabindex="0">x</div>',
    ),
    expectedRule: "aria-valid-attr-value",
  },
  {
    name: "zoom disabled by the viewport meta tag",
    html: doc("<h1>Page</h1>", {
      title:
        '<title>Fixture</title><meta name="viewport" content="width=device-width, user-scalable=no">',
    }),
    expectedRule: "meta-viewport",
  },
];

test.describe("axe audit helper detects intentional violations", () => {
  for (const fixture of fixtures) {
    test(`reports ${fixture.expectedRule}: ${fixture.name}`, async ({ page }) => {
      await page.setContent(fixture.html);
      const violations = await findViolations(page);
      expect(violations.map((violation) => violation.rule)).toContain(
        fixture.expectedRule,
      );
    });
  }

  test("reports nothing for a correct fixture (no false positives)", async ({ page }) => {
    await page.setContent(
      doc(`
        <h1>Accessible page</h1>
        <img alt="Logo" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">
        <label for="name">Name</label><input id="name" type="text">
        <button type="button">Save</button>
        <a href="/x">Read more</a>
        <p style="color:#1a2120;background:#fff">Readable text</p>`),
    );
    expect(await findViolations(page)).toEqual([]);
  });
});
