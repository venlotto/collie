import { expect, test } from "@playwright/test";
import { fixtureSnapshot } from "@/test/handlers";
import { installApiStub } from "./fixtures/api";

test.use({ serviceWorkers: "block" });

test.beforeEach(async ({ page }) => {
  await installApiStub(page);
  const first = fixtureSnapshot.agents[0]!;
  const snapshot = { ...fixtureSnapshot, agents: [
    { ...first, trash: { trashedAt: Date.now(), originalWorkspaceId: first.workspaceId } },
    ...fixtureSnapshot.agents.slice(1),
  ] };
  await page.route(url => url.pathname === "/api/snapshot", route => route.fulfill({ json: snapshot }));
});

test("a fresh device shows Papelera without loading a Spanish chunk", async ({ page }) => {
  // Intentionally no locale pin: this case checks the actual first-open default.
  await page.route("**/assets/es-*.js", route => route.abort());
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Papelera", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Trash", exact: true })).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
});

test("choosing English stays English after reload, and Spanish can be chosen again", async ({ page }) => {
  await page.goto("/settings/look");
  await page.getByRole("combobox", { name: "Idioma", exact: true }).selectOption("en");
  await expect(page.getByRole("combobox", { name: "Language", exact: true })).toHaveValue("en");
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Language", exact: true })).toHaveValue("en");
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Trash", exact: true })).toBeVisible();
  await page.goto("/settings/look");
  await page.getByRole("combobox", { name: "Language", exact: true }).selectOption("es");
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Papelera", exact: true })).toBeVisible();
});
