import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const base = new URL(process.env.CLIVO_BASE_URL || "http://127.0.0.1:3000");
const app = new URL("/clivo/", base);
const seed = JSON.parse(
  await readFile(new URL("../src/components/sites/clivo/data/seed.json", import.meta.url), "utf8"),
);
const desktop = { viewport: { width: 1440, height: 960 } };
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const tablet = { viewport: { width: 820, height: 1180 }, hasTouch: true };

// Freeze the public navigation independently of the implementation so removing a
// page or pointing a tab at another section also fails the regression check.
const pages = [
  ["overview", "Good morning, Maya"],
  ["accounts", "Accounts"],
  ["contacts", "Client Information", ["profile", "directory"]],
  ["pipeline", "Pipeline", ["board", "list"]],
  ["revenue", "Revenue", ["forecast", "invoices", "quotas"]],
  ["projects", "Install Projects", ["active", "timeline"]],
  ["inbox", "Inbox"],
  ["calls", "Calls"],
  ["data", "Data health", ["records", "import", "integrations"]],
  ["starred", "Starred", ["contacts", "deals", "accounts"]],
  ["calendar", "Calendar", ["week", "agenda"]],
  ["campaigns", "Campaigns"],
  ["activity", "Activity"],
  ["settings", "Settings", ["profile", "security", "notifications", "appearance", "data"]],
  ["help", "Help", ["guides", "contact"]],
];

function publicRoutes() {
  const routes = new Map();
  const titles = {
    "contacts/directory": "Client Directory",
    "data/import": "Import",
    "data/integrations": "Integrations",
  };
  routes.set("", { heading: "Good morning, Maya" });

  for (const [section, heading, tabs = []] of pages) {
    routes.set(section, { heading, tab: tabs.length ? section + "/" + tabs[0] : undefined });
    for (const tab of tabs) {
      const path = section + "/" + tab;
      routes.set(path, { heading: titles[path] || heading, tab: path });
    }
  }

  function bookmark(path, key, value, details = {}) {
    const query = new URLSearchParams({ [key]: value });
    routes.set(path + "?" + query, { ...routes.get(path), ...details });
  }

  for (const account of seed.accounts) {
    routes.set("accounts/" + account.id, { heading: account.name });
    bookmark("pipeline/list", "account", account.id, { chip: account.name });
  }
  for (const contact of seed.contacts) {
    routes.set("contacts/profile/" + contact.id, {
      ...routes.get("contacts/profile"),
      detailHeading: contact.first + " " + contact.last,
    });
  }
  for (const thread of seed.threads) {
    bookmark("inbox", "t", thread.id, { detailHeading: thread.subject });
  }
  for (const stage of ["lead", "qualified", "survey", "proposal", "negotiation"]) {
    bookmark("pipeline/list", "stage", stage);
  }
  for (const [path, key, value] of [
    ["calendar/week", "w", "1"],
    ["calls", "dir", "out"],
    ["contacts/directory", "q", "Valeria"],
    ["help/guides", "q", "Contacts"],
    ["overview", "range", "6"],
    ["pipeline/list", "owner", "maya"],
    ["projects", "step", "2"],
    ["projects/timeline", "w", "1"],
    ["revenue/invoices", "status", "overdue"],
  ]) {
    bookmark(path, key, value);
  }
  return Array.from(routes.entries());
}

function button(container, name) {
  return container.getByRole("button", { name, exact: typeof name === "string" });
}

function link(container, name) {
  return container.getByRole("link", { name, exact: true });
}

async function visit(page, path) {
  const url = new URL(path, app);
  const response = await page.goto(url.href, { waitUntil: "domcontentloaded" });
  assert.equal(response?.status(), 200, "HTTP status for " + url.href);
  await page.locator("html[data-clivo-ready]").waitFor({ state: "attached" });
  const actual = new URL(page.url());
  assert.equal(actual.origin, app.origin, "Navigation left the clone");
  assert.equal(
    actual.pathname.replace(/\/$/, ""),
    url.pathname.replace(/\/$/, ""),
    "Unexpected destination",
  );
  assert.deepEqual([...actual.searchParams], [...url.searchParams], "Bookmark parameters changed");
  const externalLinks = await page.locator("a[href]").evaluateAll((anchors) =>
    anchors
      .filter((a) => /^https?:$/.test(a.protocol) && a.origin !== location.origin)
      .map((a) => a.href),
  );
  assert.deepEqual(externalLinks, [], "External link on " + page.url());
}

async function fitsViewport(page) {
  const [width, viewport] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    innerWidth,
  ]);
  assert.ok(
    width <= viewport + 1,
    page.url() + " uses " + width + "px of a " + viewport + "px viewport",
  );
}

async function checkRoute(page, path, expected) {
  await visit(page, path);
  const main = page.getByRole("main");
  await main.getByRole("heading", { level: 1, name: expected.heading, exact: true }).waitFor();
  if (expected.tab) {
    const current = main
      .getByRole("navigation", { name: "Sections" })
      .locator('a[aria-current="page"]');
    assert.equal(await current.getAttribute("href"), new URL(expected.tab, app).pathname);
  }
  if (expected.detailHeading) {
    await main.getByRole("heading", { name: expected.detailHeading, exact: true }).waitFor();
  }
  if (expected.chip) {
    await main.getByRole("button", { name: expected.chip, exact: true, pressed: true }).waitFor();
  }
  await fitsViewport(page);
  const broken = await page
    .locator("img")
    .evaluateAll((images) =>
      images
        .filter((image) => image.complete && !image.naturalWidth)
        .map((image) => image.currentSrc || image.src),
    );
  assert.deepEqual(broken, [], "Broken images on " + page.url());
}

async function download(page, trigger, filename) {
  const pending = page.waitForEvent("download");
  await trigger.click();
  const file = await pending;
  assert.equal(file.suggestedFilename(), filename);
  return readFile(await file.path(), "utf8");
}

async function invoices(page) {
  await visit(page, "revenue/invoices");
  await button(page, /^Open\s*5$/).click();
  await page.getByRole("searchbox", { name: "Search number or company" }).fill("peak");
  await page.waitForURL((url) => url.searchParams.get("q") === "peak" && url.searchParams.get("status") === "open");
  const url = new URL(page.url());
  assert.equal(url.searchParams.get("q"), "peak");
  assert.equal(url.searchParams.get("status"), "open");
  const rows = page.locator("tbody tr");
  await rows.getByText("NL-2307", { exact: true }).waitFor();
  assert.equal(await rows.count(), 1);

  const csv = await download(page, button(page, "Export"), "clivo-invoices.csv");
  const lines = csv.trim().split(/\r?\n/);
  assert.equal(lines.length, 2);
  assert.match(lines[1], /NL-2307/);

  await rows.first().press("Enter");
  const dialog = page.getByRole("dialog");
  await button(dialog, "Mark paid").click();
  await button(dialog, "Download").waitFor();
  await button(page, "Undo").click();
  await button(dialog, "Mark paid").click();
  const receipt = await download(page, button(dialog, "Download"), "NL-2307.txt");
  assert.match(receipt, /Paid Dec 3, 2026/);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "No invoices match" }).waitFor();
  assert.equal(await rows.count(), 0);
}

async function pipeline(page) {
  await visit(page, "pipeline/board");
  const deal = seed.deals.find((item) => item.stage === "lead");
  const company = seed.accounts.find((account) => account.id === deal.account);
  const card = (stage) =>
    page
      .getByRole("region", { name: stage })
      .getByRole("article")
      .filter({
        has: page.getByText(deal.name, { exact: true }),
      });
  await card(/^New lead,/).press("ArrowRight");
  await card(/^Qualified,/).waitFor();
  assert.equal(await card(/^New lead,/).count(), 0);
  await page.reload({ waitUntil: "domcontentloaded" });
  await card(/^Qualified,/).press("Enter");
  const drawer = page.getByRole("dialog", { name: deal.name, exact: true });
  await link(drawer, company.name).click();
  await page.getByRole("heading", { level: 1, name: company.name, exact: true }).waitFor();
  assert.equal(new URL(page.url()).pathname, new URL("accounts/" + company.id, app).pathname);
}

async function inbox(page) {
  await visit(page, "inbox");
  const thread = seed.threads.find((item) => item.id === "m2");
  const subject = thread.subject;
  const conversation = page.getByRole("region", { name: "Conversation" });
  const folders = page.getByRole("group", { name: "Folders" });
  await page
    .getByRole("region", { name: "Threads" })
    .getByRole("button")
    .filter({
      has: page.getByText(subject, { exact: true }),
    })
    .click();
  await conversation.getByRole("heading", { name: subject }).waitFor();
  assert.equal(new URL(page.url()).searchParams.get("t"), thread.id);
  const reply = "The local review of the roof report is complete.";
  await conversation.getByRole("textbox", { name: /Reply to Daniel/ }).fill(reply);
  await button(conversation, "Send").click();
  await conversation.getByText(reply, { exact: true }).waitFor();
  await button(conversation, "Star").click();
  await button(folders, /^Starred/).click();
  await page.reload({ waitUntil: "domcontentloaded" });
  await conversation.getByText(reply, { exact: true }).waitFor();
  await button(conversation, "Unstar").waitFor();
  await link(conversation, "Open profile").click();
  await page.getByRole("heading", { name: "Daniel Okoye", exact: true }).waitFor();
}

async function calendar(page) {
  const title = "Local roof survey follow-up";
  await visit(page, "calendar/week");
  await button(page, "Next week").click();
  assert.equal(new URL(page.url()).searchParams.get("w"), "1");
  await button(page, "Today").click();
  await button(page, "Schedule").click();
  const form = page.getByRole("dialog", { name: "Schedule" });
  await form.getByLabel("What", { exact: true }).fill(title);
  await form.getByLabel("Day", { exact: true }).fill("2026-12-04");
  await form.getByLabel("Time", { exact: true }).fill("15:00");
  await form.getByLabel("With", { exact: true }).selectOption("c1");
  await button(form, "Schedule").click();
  await form.waitFor({ state: "hidden" });
  await link(page, "Agenda").click();
  await button(page, new RegExp(title)).click();
  const booking = page.getByRole("dialog", { name: title });
  await booking.getByRole("switch", { name: "Done" }).click();
  await button(booking, "Close").click();
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("checkbox", { name: "Done: " + title, checked: true }).waitFor();
}

async function searchAndMotion(page) {
  await visit(page, "overview");
  const letter = page.getByRole("heading", { level: 1 }).locator(".clivo-letter").first();
  const seconds = () =>
    letter.evaluate((element) => Number.parseFloat(getComputedStyle(element).animationDuration));
  assert.ok((await seconds()) > 0.2, "The desktop heading should animate with full motion");
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.ok((await seconds()) < 0.02, "Reduced motion should suppress the heading reveal");

  await page.keyboard.press("Control+k");
  const search = page.getByRole("combobox", { name: "Search" });
  await search.fill("Valeria Ortega");
  await page.getByRole("option", { name: /Valeria Ortega/ }).waitFor();
  await search.press("Enter");
  await page.getByRole("heading", { name: "Valeria Ortega", exact: true }).waitFor();
  assert.equal(new URL(page.url()).pathname, new URL("contacts/profile/c1", app).pathname);
  await page.keyboard.press("g");
  await page.keyboard.press("o");
  await page.getByRole("heading", { name: "Good morning, Maya" }).waitFor();
  await button(page, "6M").click();
  const chart = page.getByRole("img", { name: /Won value per month/ });
  await chart.press("Home");
  await page.locator(".in-chart-tip").getByText(/^Jul/).waitFor();
  await button(page, "Open the pipeline board").click();
  await page.waitForURL(new URL("pipeline/board", app).href);
}

async function mobile(page) {
  await visit(page, "overview");
  const nav = page.getByRole("navigation", { name: "Mobile navigation" });
  await link(nav, "Inbox").tap();
  const threads = page.getByRole("region", { name: "Threads" });
  await button(threads, /Daniel Okoye.*Harborline/).tap();
  await button(page, "Back to threads").tap();
  await threads.waitFor();
  assert.equal(new URL(page.url()).searchParams.has("t"), false);
  await button(nav, "More").tap();
  const drawer = page.getByRole("dialog", { name: "Clivo" });
  await link(drawer, "Projects").tap();
  await button(page, /^Live\s*1$/).tap();
  await button(page, /^Open Casa Verde Hotels/).tap();
  const project = page.getByRole("dialog");
  await project.getByText(/Live — generating since Dec 29/).waitFor();
  await fitsViewport(page);
  await button(project, "Close").first().tap();
  await link(page, "Timeline").tap();
  await button(page, "Earlier").tap();
  assert.equal(new URL(page.url()).searchParams.get("w"), "-1");
  await fitsViewport(page);
}

async function helpAndSupport(page) {
  await visit(page, "help/guides");
  const contacts = button(page, /^Contacts Profiles/);
  await contacts.click();
  assert.equal(new URL(page.url()).searchParams.get("q"), "Contacts");
  const search = page.getByRole("searchbox", { name: "Search help" });
  assert.equal(await search.inputValue(), "Contacts");
  assert.equal(await page.locator(".faq-list article").count(), 3);
  await page.reload();
  assert.equal(await search.inputValue(), "Contacts");
  await search.fill("weighted");
  const entry = button(page, /What is the weighted value/);
  await entry.click();
  assert.equal(await entry.getAttribute("aria-expanded"), "true");
  await link(page, "Write to us").click();
  await button(page, "Send").click();
  await page.getByText("Give it a short subject.", { exact: true }).waitFor();
  await page.getByLabel("Subject").fill("Timeline filters");
  await page.getByLabel("What happened").fill("Please explain the timeline filter.");
  await button(page, "Send").click();
  await page.getByText("Timeline filters", { exact: true }).waitFor();
  await page.reload();
  await page.getByText("Timeline filters", { exact: true }).waitFor();
}

async function tabletLayout(page) {
  await visit(page, "contacts/directory");
  const mainNav = page.getByRole("navigation", { name: "Main" });
  await link(mainNav, "Contacts").waitFor();
  await fitsViewport(page);
  await page.setViewportSize({ width: 1180, height: 820 });
  await link(mainNav, "Pipeline").click();
  await link(page, "List").click();
  await page.getByRole("columnheader", { name: "Weighted" }).waitFor();
  await fitsViewport(page);
}

async function withPage(browser, options, run) {
  const context = await browser.newContext({
    acceptDownloads: true,
    locale: "en-US",
    colorScheme: "light",
    reducedMotion: "reduce",
    ...options,
  });
  try {
    const issues = [];
    // Only the supplied clone origin may receive browser traffic, including assets.
    await context.route(
      (url) => /^https?:$/.test(url.protocol) && url.origin !== app.origin,
      (route) => {
        issues.push("Unexpected external request " + route.request().url());
        return route.abort();
      },
    );
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    page.setDefaultNavigationTimeout(35000);
    page.on("pageerror", (error) => issues.push(page.url() + " " + error.message));
    page.on("response", (response) => {
      if (response.status() >= 400) issues.push(response.status() + " " + response.url());
    });
    await run(page);
    assert.deepEqual(issues, [], "Browser or network errors");
  } finally {
    await context.close();
  }
}

async function main() {
  const browser = await chromium.launch(
    process.env.CLIVO_CHROME_PATH
      ? { executablePath: process.env.CLIVO_CHROME_PATH }
      : { channel: "chrome" },
  );
  const failures = [];
  const start = performance.now();
  async function report(label, run) {
    try {
      await run();
      console.log("PASS " + label);
    } catch (error) {
      console.error("FAIL " + label + "\n" + (error.stack || error));
      failures.push(label);
    }
  }

  try {
    const routes = publicRoutes();
    const queue = [...routes];
    await report(routes.length + " public URLs", async () => {
      const results = await Promise.allSettled(
        Array.from({ length: 3 }, () =>
          withPage(browser, desktop, async (page) => {
            while (queue.length) {
              const [path, expected] = queue.shift();
              try {
                await checkRoute(page, path, expected);
              } catch (cause) {
                throw new Error(new URL(path, app).href + "\n" + cause.message, { cause });
              }
            }
          }),
        ),
      );
      const errors = results
        .filter((result) => result.status === "rejected")
        .map((result) => result.reason.message);
      assert.deepEqual(errors, [], "Route checks failed:\n" + errors.join("\n"));
    });

    const flows = [
      ["Invoice export, payment, Undo and persistence", desktop, invoices],
      ["Keyboard pipeline move and account navigation", desktop, pipeline],
      ["Inbox reply, star and contact profile", desktop, inbox],
      ["Calendar scheduling and completion", desktop, calendar],
      [
        "Global search, shortcuts and motion preferences",
        { ...desktop, reducedMotion: "no-preference" },
        searchAndMotion,
      ],
      ["Phone navigation, conversation and install timeline", phone, mobile],
      ["Tablet rotation, directory and pipeline table", tablet, tabletLayout],
      ["Help bookmarks, ticket validation and persistence", desktop, helpAndSupport],
    ];
    for (let index = 0; index < flows.length; index += 3) {
      await Promise.all(
        flows
          .slice(index, index + 3)
          .map(([label, options, run]) => report(label, () => withPage(browser, options, run))),
      );
    }
  } finally {
    await browser.close();
  }
  const elapsed = Math.round((performance.now() - start) / 1000);
  console.log(
    (failures.length ? failures.length + " failed checks" : "All checks passed") +
      " in " +
      elapsed +
      "s",
  );
  if (failures.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
