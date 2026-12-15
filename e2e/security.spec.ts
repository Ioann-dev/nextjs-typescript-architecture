import { expect, test, uniqueTitle } from "./fixtures";

const pages = ["/", "/architecture", "/components", "/tasks"] as const;

test.describe("HTTP security headers", () => {
  for (const path of pages) {
    test(`${path} sends the security headers and no framework banner`, async ({
      request,
    }) => {
      const headers = (await request.get(path)).headers();

      expect(headers["x-content-type-options"]).toBe("nosniff");
      expect(headers["x-frame-options"]).toBe("DENY");
      expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
      expect(headers["strict-transport-security"]).toMatch(/max-age=\d+/);
      expect(headers["x-powered-by"]).toBeUndefined();

      const csp = headers["content-security-policy"] ?? "";
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("default-src 'self'");
    });
  }

  test("build assets send only nosniff, keeping static responses small", async ({
    request,
  }) => {
    const html = await (await request.get("/")).text();
    const asset = html.match(/\/_next\/static\/chunks\/[^"]+\.js/)?.[0];
    expect(asset).toBeTruthy();

    const headers = (await request.get(asset ?? "")).headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["content-security-policy"]).toBeUndefined();
    expect(headers["permissions-policy"]).toBeUndefined();
  });

  test("API responses carry the headers and are not cacheable", async ({ request }) => {
    const response = await request.get("/api/tasks");
    expect(response.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response.headers()["cache-control"]).toBe("no-store");
  });
});

test.describe("Content-Security-Policy compatibility", () => {
  test("no page, dialog or interaction triggers a CSP violation or console error", async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(`console: ${message.text()}`);
    });
    page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
    await page.addInitScript(() => {
      document.addEventListener("securitypolicyviolation", (event) => {
        console.error(`CSP violation: ${event.violatedDirective} ${event.blockedURI}`);
      });
    });

    for (const path of pages) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
    }

    // Interactions that inject styles/scripts at runtime: theme switch, dialog, menu.
    await page.goto("/components");
    await page.getByRole("radio", { name: "Dark" }).check({ force: true });
    await page.getByRole("button", { name: "Open dialog" }).click();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Actions" }).click();
    await page.keyboard.press("Escape");
    await page.goto("/tasks");
    await page.getByRole("button", { name: "New task" }).first().click();
    await expect(page.getByRole("dialog", { name: "New task" })).toBeVisible();

    expect(problems).toEqual([]);
  });

  test("the theme initialiser (inline script) still runs under the policy", async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem("theme", "dark"));
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});

test.describe("untrusted input", () => {
  test("markup in a task title is displayed as text and never executes", async ({
    page,
    request,
  }) => {
    const payload = `<img src=x onerror="window.__xss=1"><script>window.__xss=2</script> ${uniqueTitle("xss")}`;
    const response = await request.post("/api/tasks", {
      data: {
        title: payload,
        description: "<b onmouseover=alert(1)>x</b>",
        status: "todo",
        priority: "low",
      },
    });
    const { id } = (await response.json()) as { id: string };

    let dialogs = 0;
    page.on("dialog", async (dialog) => {
      dialogs += 1;
      await dialog.dismiss();
    });
    await page.goto(`/tasks?q=${encodeURIComponent("xss")}`);
    await expect(
      page.getByRole("rowheader", { name: new RegExp("xss") }).first(),
    ).toContainText("<img src=x");

    expect(
      await page.evaluate(() => (window as unknown as { __xss?: number }).__xss),
    ).toBeUndefined();
    expect(await page.locator("main img[src='x']").count()).toBe(0);
    expect(dialogs).toBe(0);
    await request.delete(`/api/tasks/${id}`);
  });

  test("a cross-site mutation is refused and changes nothing", async ({
    request,
    task,
  }) => {
    const response = await request.patch(`/api/tasks/${task.id}`, {
      data: { status: "done" },
      headers: { "Sec-Fetch-Site": "cross-site" },
    });
    expect(response.status()).toBe(403);

    const current = await request.get(`/api/tasks/${task.id}`);
    expect(((await current.json()) as { status: string }).status).toBe("todo");
  });

  test("API errors are structured JSON without stack traces or file paths", async ({
    request,
  }) => {
    const bad = await request.post("/api/tasks", {
      headers: { "Content-Type": "application/json" },
      data: Buffer.from("{not json"),
    });
    const text = await bad.text();
    expect(bad.status()).toBe(400);
    expect(text).not.toMatch(/at .+\(|node_modules|\.ts:|\/Users\/|\/home\//);
    expect(JSON.parse(text)).toHaveProperty("error.code");

    expect((await request.get("/api/tasks/%2e%2e%2fetc")).status()).toBe(404);
  });
});
