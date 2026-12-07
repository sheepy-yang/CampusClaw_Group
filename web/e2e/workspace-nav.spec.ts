import { expect, test } from "@playwright/test";

async function loginViaUi(page: import("@playwright/test").Page, username: string) {
  await page.goto("/");
  await page.getByLabel("账号").fill(username);
  await page.getByLabel("密码").fill("demo123");
  await page.getByRole("button", { name: "登录", exact: true }).click();
}

test("teacher sidebar navigates across sections from a section page", async ({ page }) => {
  await loginViaUi(page, "teacher");
  await expect(page).toHaveURL(/\/teacher$/);
  await page.getByRole("link", { name: "多模态批改" }).click();
  await expect(page).toHaveURL(/\/teacher\/grade$/);
  await page.getByRole("link", { name: "班级讲评" }).click();
  await expect(page).toHaveURL(/\/teacher\/review$/);
  await expect(page.getByRole("heading", { name: "班级讲评" })).toBeVisible();
  await expect(page.getByText("从左侧选择一项技能开始。")).toHaveCount(0);
});

test("student sidebar navigates across sections from a section page", async ({ page }) => {
  await loginViaUi(page, "student");
  await expect(page).toHaveURL(/\/student$/);
  await page.getByRole("link", { name: "作答与回看" }).click();
  await expect(page).toHaveURL(/\/student\/attempt$/);
  await page.getByRole("link", { name: "主观题图片提交" }).click();
  await expect(page).toHaveURL(/\/student\/multimodal$/);
  await expect(page.getByRole("heading", { name: "主观题文本 / 手写图片提交" })).toBeVisible();
  await expect(page.getByText("从左侧选择一项学习活动。")).toHaveCount(0);
});

test("logout returns to login even when the session is already invalid", async ({ page }) => {
  await loginViaUi(page, "teacher");
  await expect(page).toHaveURL(/\/teacher$/);
  await page.evaluate(() => localStorage.setItem("campusclaw_token", "stale-revoked-token"));
  await page.getByRole("link", { name: "退出" }).click();
  await expect(page).toHaveURL(/\/$/, { timeout: 10_000 });
  await expect(page.getByRole("button", { name: "登录", exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("campusclaw_token"))).toBeNull();
});

test("unauthenticated deep link redirects to login", async ({ page }) => {
  await page.goto("/teacher/review");
  await expect(page).toHaveURL(/\/$/, { timeout: 10_000 });
  await expect(page.getByRole("button", { name: "登录", exact: true })).toBeVisible();
});