import { expect, test, type APIRequestContext } from "@playwright/test";

async function login(request: APIRequestContext, username: string) {
  const response = await request.post("/api/v1/auth/login", {
    data: { username, password: "demo123" },
  });
  expect(response.ok(), await response.text()).toBeTruthy();
  return (await response.json()) as { token: string; user: { classId: string; role: string } };
}

async function loginViaUi(page: import("@playwright/test").Page, username: string) {
  await page.goto("/");
  await page.getByLabel("账号").fill(username);
  await page.getByLabel("密码").fill("demo123");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await expect(page).toHaveURL(/\/(teacher|student)$/);
}

async function newAttempt(request: APIRequestContext, token: string, content: string) {
  const response = await request.post("/api/v1/skills/answer-replay/snapshot", {
    headers: { Authorization: `Bearer ${token}` },
    data: { content, trigger: "manual" },
  });
  expect(response.ok(), await response.text()).toBeTruthy();
  return ((await response.json()) as { attemptId: string }).attemptId;
}

test("zero-snapshot attempt opens an honest empty state instead of crashing", async ({ page, request }) => {
  const student = await login(request, "student");
  const teacher = await login(request, "teacher");
  const assignments = await (await request.get("/api/v1/classes/class-demo/assignments", {
    headers: { Authorization: `Bearer ${teacher.token}` },
  })).json() as Array<{ id: string }>;
  const submitted = await request.post("/api/v1/skills/multimodal-grade", {
    headers: {
      Authorization: `Bearer ${student.token}`,
      "Idempotency-Key": `replay-e2e-${Date.now().toString(36)}`,
    },
    data: { assignmentId: assignments[0].id, answerText: "步骤1：写出增广矩阵" },
  });
  expect(submitted.ok(), await submitted.text()).toBeTruthy();
  const { submissionId } = await submitted.json() as { submissionId: string };

  await loginViaUi(page, "teacher");
  await page.goto("/teacher/replay");
  await page.getByRole("link", { name: new RegExp(submissionId) }).click();
  await expect(page).toHaveURL(new RegExp(`/teacher/replay/${submissionId}$`));
  await expect(page.getByText("该 attempt 尚无保存的版本")).toBeVisible();
  await expect(page.getByRole("heading", { name: "最近 attempt 概览" })).toBeVisible();
});

test("teacher deep link loads the snapshot timeline on mount", async ({ page, request }) => {
  const student = await login(request, "student");
  const attemptId = await newAttempt(request, student.token, "步骤1：列出增广矩阵 (A|b)");
  const second = await request.post("/api/v1/skills/answer-replay/snapshot", {
    headers: { Authorization: `Bearer ${student.token}` },
    data: { attemptId, content: "步骤1：列出增广矩阵 (A|b) 步骤2：初等行变换", trigger: "interval" },
  });
  expect(second.ok(), await second.text()).toBeTruthy();

  await loginViaUi(page, "teacher");
  await page.goto(`/teacher/replay/${attemptId}`);
  await expect(page).toHaveURL(new RegExp(`/teacher/replay/${attemptId}$`));
  await expect(page.getByText("步骤1：列出增广矩阵 (A|b) 步骤2：初等行变换")).toBeVisible();
  await expect(page.getByText("仅定时快照与主动保存，不记录键盘行为")).toBeVisible();
});

test("student deep link reads own attempt and rejects a foreign one without crashing", async ({ page, request }) => {
  const student = await login(request, "student");
  const other = await login(request, "student2");
  const own = await newAttempt(request, student.token, "本人作答：行变换求阶梯型");
  const foreign = await newAttempt(request, other.token, "他人作答：不应可见");

  await loginViaUi(page, "student");
  await page.goto(`/student/attempt/${own}`);
  await expect(page.getByText("本人作答：行变换求阶梯型")).toBeVisible();

  await page.goto(`/student/attempt/${foreign}`);
  await expect(page.getByText("attempt 不存在或不属于当前学生")).toBeVisible();
  await expect(page.getByText("他人作答：不应可见")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /作答回放 ·/ })).toBeVisible();
});

test("teacher replay keeps the overview left and the detail right, collapsing on narrow viewports", async ({ page, request }) => {
  const student = await login(request, "student");
  const attemptId = await newAttempt(request, student.token, "两栏布局验证作答");

  await loginViaUi(page, "teacher");
  await page.goto("/teacher/replay");
  const overview = page.locator("section.ov").filter({ has: page.getByRole("heading", { name: "最近 attempt 概览" }) });
  const detail = page.locator("section.panel").filter({ has: page.getByRole("heading", { name: "按 attempt 加载" }) });
  await expect(overview).toBeVisible();
  const ovBox = await overview.boundingBox();
  const deBox = await detail.boundingBox();
  expect(ovBox && deBox).toBeTruthy();
  expect(ovBox!.x + ovBox!.width).toBeLessThanOrEqual(deBox!.x + 1);
  expect(Math.abs(ovBox!.y - deBox!.y)).toBeLessThan(40);

  await page.getByRole("link", { name: new RegExp(attemptId) }).click();
  await expect(page.getByText("两栏布局验证作答")).toBeVisible();
  const timeline = page.locator("section.panel").filter({ has: page.getByRole("heading", { name: "版本时间线" }) });
  const tlBox = await timeline.boundingBox();
  expect(tlBox!.x).toBeGreaterThanOrEqual(deBox!.x - 1);
  await page.screenshot({ path: "../reports/human-evidence/replay-fix-2026-12-07/05-green-two-column.png", fullPage: true });

  await page.setViewportSize({ width: 500, height: 800 });
  const ovNarrow = await overview.boundingBox();
  const deNarrow = await detail.boundingBox();
  expect(deNarrow!.y).toBeGreaterThan(ovNarrow!.y);
  expect(Math.abs(ovNarrow!.x - deNarrow!.x)).toBeLessThan(2);
});