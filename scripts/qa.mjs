import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs/promises";
import { spawn } from "node:child_process";

const base = process.env.QA_BASE_URL || "http://localhost:5173";
const pages = [
  ["/", "home"],
  ["/services/", "services"],
  ["/about/", "about"],
  ["/faq/", "faq"],
  ["/contact/", "contact"],
];
const serviceIds = [
  "niagara-falls-tour",
  "wine-tasting",
  "private-charter",
  "corporate-event",
  "special-event",
  "shuttle-service",
  "other",
];
const checks = [];
const consoleErrors = [];
const check = (condition, message) => {
  if (!condition) throw new Error(message);
  checks.push(message);
};
await fs.mkdir("qa/screenshots", { recursive: true });
const browser = await chromium.launch({ headless: true });
let testServer;
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => consoleErrors.push(error.message));
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type()))
      consoleErrors.push(message.text());
  });
  for (const width of [320, 375, 390, 430, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [path, name] of pages) {
      await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      const layout = await page.evaluate(() => ({
        width: innerWidth,
        document: document.documentElement.scrollWidth,
        headings: document.querySelectorAll("h1").length,
        clipped: [...document.querySelectorAll("h1,h2,h3,.button")].filter(
          (element) =>
            !element.closest("[inert]") &&
            element.getBoundingClientRect().right > innerWidth + 1,
        ).length,
      }));
      check(
        layout.document <= layout.width + 1 && !layout.clipped,
        `${name}: no overflow or clipped headings at ${width}px`,
      );
      check(layout.headings === 1, `${name}: one semantic H1 at ${width}px`);
    }
  }
  const accessibility = [];
  for (const [width, height, label] of [
    [1440, 1000, "desktop"],
    [390, 844, "mobile"],
  ]) {
    await page.setViewportSize({ width, height });
    for (const [path, name] of pages) {
      await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: `qa/screenshots/${name}-${label}-viewport.png`,
      });
      const height = await page.evaluate(
        () => document.documentElement.scrollHeight,
      );
      for (let y = 0; y < height; y += 750) {
        await page.evaluate((y) => window.scrollTo(0, y), y);
        await page.waitForTimeout(40);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(80);
      await page.screenshot({
        path: `qa/screenshots/${name}-${label}-full.png`,
        fullPage: true,
      });
      const images = await page.evaluate(() =>
        [...document.images]
          .filter((image) => !image.complete || !image.naturalWidth)
          .map((image) => image.src),
      );
      check(!images.length, `${name}: all images loaded on ${label}`);
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      accessibility.push({
        page: name,
        viewport: label,
        violations: result.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.map((n) => ({
            target: n.target,
            summary: n.failureSummary,
          })),
        })),
      });
    }
  }
  await fs.writeFile(
    "qa/accessibility.json",
    JSON.stringify(accessibility, null, 2),
  );
  check(
    accessibility.every((result) => result.violations.length === 0),
    "All ten desktop/mobile accessibility scans have zero automated WCAG violations",
  );
  for (const route of ["services", "about", "faq", "contact"]) {
    await page.goto(`${base}/${route}`);
    check(
      (await page.locator('.desktop-nav a[aria-current="page"]').count()) === 1,
      `${route}: direct slashless URL preserves active navigation`,
    );
  }

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(base, { waitUntil: "networkidle" });
  const cities = [
    "Niagara Falls",
    "Windsor",
    "Hamilton",
    "Toronto",
    "Kingston",
    "Ottawa",
    "Montr\u00e9al",
    "Qu\u00e9bec City",
  ];
  for (let i = 0; i < cities.length; i++) {
    await page.locator(".destination-index button").nth(i).click();
    check(
      (await page.locator(".destination-caption h3").textContent()) ===
        cities[i],
      `Destination ${cities[i]} updates photo/title selection`,
    );
  }
  await page.locator(".destination-index button").last().press("ArrowDown");
  check(
    (await page.locator("#destination-tab-0").getAttribute("aria-selected")) ===
      "true",
    "Destination keyboard navigation wraps correctly",
  );
  await page.locator(".destination-visual").evaluate((element) => {
    for (const [type, key, x] of [
      ["touchstart", "touches", 300],
      ["touchend", "changedTouches", 100],
    ]) {
      const event = new Event(type, { bubbles: true });
      Object.defineProperty(event, key, { value: [{ clientX: x }] });
      element.dispatchEvent(event);
    }
  });
  check(
    (await page.locator("#destination-tab-1").getAttribute("aria-selected")) ===
      "true",
    "Destination swipe advances selection",
  );
  for (let i = 0; i < 3; i++) {
    await page.locator(".fleet-tabs button").nth(i).click();
    check(
      (await page.locator(".capacity-number").innerText()) ===
        ["54", "14", "14"][i],
      `Fleet ${i + 1} updates passenger capacity`,
    );
    check(
      (await page.locator(".fleet-image").getAttribute("src")).includes(
        ["prevost", "sprinter", "ford"][i],
      ),
      `Fleet ${i + 1} updates correct image`,
    );
  }
  await page.locator(".fleet-tabs button").last().press("ArrowRight");
  check(
    (await page.locator("#fleet-tab-0").getAttribute("aria-selected")) ===
      "true",
    "Fleet keyboard navigation wraps correctly",
  );

  for (const id of serviceIds) {
    await page.goto(`${base}/contact/?service=${id}#general-inquiries`);
    await page.waitForFunction(
      (value) => document.querySelector("#service")?.value === value,
      id,
    );
    check(
      (await page.locator("#service").inputValue()) === id,
      `${id}: URL preselects correct inquiry category`,
    );
  }
  for (const id of serviceIds.slice(0, 6)) {
    await page.goto(`${base}/services/#${id}`);
    await page.locator(`#${id} a.button`).click();
    await page.waitForURL(/contact/);
    await page.waitForFunction(
      (value) => document.querySelector("#service")?.value === value,
      id,
    );
    check(
      (await page.locator("#service").inputValue()) === id,
      `${id}: service CTA routes to correct inquiry`,
    );
  }
  await page.goto(`${base}/contact/#general-inquiries`);
  await page.getByRole("button", { name: "Send Message", exact: true }).click();
  check(
    (await page.locator(".field-error").count()) === 4,
    "Empty form shows all four required field errors",
  );
  check(
    await page
      .locator("#full-name")
      .evaluate((element) => document.activeElement === element),
    "Validation focuses first invalid field",
  );
  await page.locator("#full-name").fill("Quality Assurance");
  await page.locator("#email").fill("qa@example.com");
  await page.locator("#phone").fill("647-555-0100");
  await page.locator("#message").fill("Test only: a private charter inquiry.");
  await page.getByRole("button", { name: "Send Message", exact: true }).click();
  check(
    (await page.locator(".form-error").innerText()).includes(
      "has not been sent",
    ),
    "Unconfigured form honestly reports no delivery",
  );
  check(
    (await page.locator(".form-success").count()) === 0,
    "Unconfigured form never displays a false success",
  );
  check(
    (await page.locator(".form-error a").getAttribute("href")).includes(
      "Website%20General%20Inquiry",
    ),
    "Email fallback includes correct recipient and subject",
  );
  check(
    (await page.locator("#message").inputValue()) ===
      "Test only: a private charter inquiry.",
    "Submission failure preserves the visitor message",
  );

  await page.goto(`${base}/faq/`);
  for (let i = 0; i < 10; i++) {
    const question = page.locator(`#question-${i}`);
    if ((await question.getAttribute("aria-expanded")) !== "true")
      await question.click();
    check(
      (await question.getAttribute("aria-expanded")) === "true",
      `FAQ ${i + 1} expands accessibly`,
    );
    await question.click();
    check(
      (await question.getAttribute("aria-expanded")) === "false",
      `FAQ ${i + 1} collapses accessibly`,
    );
  }
  await page.locator("#question-1").press("Space");
  check(
    (await page.locator("#question-1").getAttribute("aria-expanded")) ===
      "true",
    "FAQ supports keyboard activation",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base);
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.waitForTimeout(150);
  check(
    await page.evaluate(() => document.body.style.overflow === "hidden"),
    "Mobile menu locks document scrolling",
  );
  const dialog = page.getByRole("dialog", { name: "Navigation" });
  const dialogLinks = dialog.locator("a,button");
  await dialogLinks.last().focus();
  await page.keyboard.press("Tab");
  check(
    await dialogLinks.first().evaluate((el) => el === document.activeElement),
    "Mobile menu traps forward keyboard focus",
  );
  await page.keyboard.press("Escape");
  check(
    await page
      .getByRole("button", { name: "Open navigation" })
      .evaluate((el) => el === document.activeElement),
    "Escape closes menu and restores focus",
  );
  check(
    await page.evaluate(() => document.body.style.overflow !== "hidden"),
    "Closing menu restores document scrolling",
  );
  await page.getByRole("button", { name: "Open navigation" }).click();
  await dialog.locator("nav a").nth(1).click();
  await page.waitForURL(/services/);
  check(
    (await page.locator(".mobile-menu.is-open").count()) === 0,
    "Mobile page navigation closes menu",
  );
  check(
    (await page.locator("main").getAttribute("inert")) === null,
    "Navigation releases background focus lock",
  );
  await page.goto(`${base}/contact/#general-inquiries`, {
    waitUntil: "networkidle",
  });
  await page.evaluate(() => window.scrollBy({ top: -80, behavior: "instant" }));
  await page.getByRole("button", { name: "Open navigation" }).click();
  await dialog
    .getByRole("link", { name: "Request a Quote", exact: true })
    .click();
  await page.waitForFunction(
    () => !document.querySelector(".mobile-menu.is-open"),
  );
  check(
    (await page.locator(".mobile-menu.is-open").count()) === 0,
    "Mobile quote closes the menu even when already on the exact contact URL",
  );
  await page.waitForFunction(
    () => document.activeElement?.id === "general-inquiries",
  );
  check(
    await page
      .locator("#general-inquiries")
      .evaluate((el) => document.activeElement === el),
    "Quote anchor transfers accessible focus to the inquiry section",
  );

  const motionContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "no-preference",
  });
  const motionPage = await motionContext.newPage();
  await motionPage.goto(base, { waitUntil: "networkidle" });
  await motionPage.waitForTimeout(1500);
  const storyTop = await motionPage
    .locator(".movement-story")
    .evaluate((el) => el.getBoundingClientRect().top + scrollY);
  await motionPage.evaluate(
    (y) => window.scrollTo({ top: y - 580, behavior: "instant" }),
    storyTop,
  );
  await motionPage.waitForTimeout(950);
  const before = await motionPage
    .locator(".journey-photo-track")
    .evaluate((el) => getComputedStyle(el).transform);
  await motionPage.evaluate(
    (y) => window.scrollTo({ top: y + 300, behavior: "instant" }),
    storyTop,
  );
  await motionPage.waitForTimeout(950);
  const after = await motionPage
    .locator(".journey-photo-track")
    .evaluate((el) => getComputedStyle(el).transform);
  check(
    before !== after,
    "Desktop journey photos progress horizontally with natural document scroll",
  );
  await motionPage.screenshot({
    path: "qa/screenshots/home-desktop-journey-motion.png",
  });
  await motionContext.close();

  await page.goto(base);
  check(
    await page
      .locator(".home-hero .hero-photo")
      .evaluate((el) => getComputedStyle(el).clipPath === "none"),
    "Reduced-motion hero has no reveal mask",
  );
  check(
    await page
      .locator(".journey-photo-track")
      .evaluate((el) => getComputedStyle(el).transform === "none"),
    "Reduced-motion journey uses native browsing instead of scroll transforms",
  );

  // Only a local test process gets this public fixture ID; no real message is sent.
  testServer = spawn(
    process.execPath,
    ["node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "5174"],
    {
      env: { ...process.env, VITE_GOOGLE_SCRIPT_URL: "https://script.google.com/macros/s/testonly/exec" },
      stdio: "ignore",
    },
  );
  for (let i = 0; i < 40; i++) {
    try {
      const response = await fetch("http://127.0.0.1:5174");
      if (response.ok) break;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  let accepted = false,
    payload = "";
  await page.route("https://script.google.com/macros/s/testonly/exec", async (route) => {
    payload = route.request().postData() || "";
    await new Promise((resolve) => setTimeout(resolve, 250));
    await route.fulfill({
      status: accepted ? 200 : 422,
      contentType: "application/json",
      body: JSON.stringify(
        accepted
          ? { ok: true }
          : { errors: [{ message: "Fixture rejection" }] },
      ),
    });
  });
  await page.goto("http://127.0.0.1:5174/contact/?service=private-charter");
  await page.locator("#full-name").fill("Quality Assurance");
  await page.locator("#email").fill("qa@example.com");
  await page.locator("#phone").fill("647-555-0100");
  await page
    .locator("#message")
    .fill("Automated fixture only. Not a real inquiry.");
  await page.locator("#terms-accepted").check();
  await page.getByRole("button", { name: "Send Message", exact: true }).click();
  check(
    await page.getByRole("button", { name: "Sending Message" }).isDisabled(),
    "Configured form shows disabled loading state",
  );
  await page.locator(".form-error").waitFor();
  check(
    !(await page.locator(".form-success").isVisible()),
    "Rejected delivery cannot produce success",
  );
  accepted = true;
  await page.getByRole("button", { name: "Send Message", exact: true }).click();
  await page.locator(".form-success").waitFor();
  check(
    (await page.locator(".form-success").innerText()).includes(
      "Thanks for reaching out to Chadwick Tours & Charters.",
    ),
    "Confirmed acceptance branch displays exact approved success copy",
  );
  check(
    new URLSearchParams(payload).get("service") === "private-charter" &&
      new URLSearchParams(payload).get("termsAccepted") === "yes",
    "Delivery payload contains service ID and consent",
  );
  const unexpectedErrors = consoleErrors.filter(
    (message) => !message.includes("422 (Unprocessable Entity)"),
  );
  check(
    unexpectedErrors.length === 0,
    `No unexpected browser errors or warnings: ${unexpectedErrors.join("; ")}`,
  );
  await fs.writeFile(
    "qa/report.json",
    JSON.stringify(
      {
        checks: checks.length,
        passed: checks,
        viewportWidths: [320, 375, 390, 430, 768, 1024, 1440, 1920],
        accessibilityScans: accessibility.length,
        browserErrors: unexpectedErrors,
        expectedFixtureLogs: consoleErrors.filter((message) =>
          message.includes("422 (Unprocessable Entity)"),
        ),
        emailDelivery:
          "NOT CONFIGURED. Acceptance/rejection branches tested only with intercepted fixtures; no real email sent.",
      },
      null,
      2,
    ),
  );
  console.log(
    `PASS: ${checks.length} checks, 10 accessibility scans, 21 screenshots. Real email delivery remains unconfigured.`,
  );
} finally {
  testServer?.kill();
  await browser.close();
}
