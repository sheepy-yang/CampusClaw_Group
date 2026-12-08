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

test("student feedback inbox lists own released diagnosis and sanitized published review", async ({ page, request }) => {
  const teacher = await login(request, "teacher");
  const students: Awaited<ReturnType<typeof login>>[] = [];
  for (const username of ["student", "student2", "student3", "student4", "student5"]) {
    students.push(await login(request, username));
  }
  const [student, other] = students;
  const teacherHeaders = { Authorization: `Bearer ${teacher.token}` };

  const diagResponse = await request.post("/api/v1/skills/diagnosis", {
    headers: teacherHeaders,
    data: { studentId: "stu-1" },
  });
  expect(diagResponse.ok(), await diagResponse.text()).toBeTruthy();
  const diag = await diagResponse.json() as { contentId: string; intercepted?: boolean };
  expect(diag.intercepted).toBeFalsy();
  await expect.poll(async () => {
    const content = await (await request.get(`/api/v1/contents/${diag.contentId}`, { headers: teacherHeaders })).json() as { payload?: { diagnosis?: { mastery?: unknown[] } } };
    return content.payload?.diagnosis?.mastery !== undefined;
  }, { timeout: 30_000 }).toBeTruthy();
  const release = await request.post(`/api/v1/skills/diagnosis/${diag.contentId}/release`, {
    headers: teacherHeaders,
    data: {},
  });
  expect([200, 409]).toContain(release.status());

  const suffix = Date.now().toString(36);
  const createdResponse = await request.post("/api/v1/classes/class-demo/assignments", {
    headers: teacherHeaders,
    data: {
      title: `E2E 讲评反馈 ${suffix}`,
      maxScore: 10,
      items: [{
        id: `q-feedback-${suffix}`,
        stem: "齐次线性方程组是否一定有解？",
        answer: "是",
        knowledgePoint: "线性方程组",
        type: "choice",
        difficulty: "基础",
      }],
    },
  });
  expect(createdResponse.status(), await createdResponse.text()).toBe(201);
  const assignment = await createdResponse.json() as { id: string; items: Array<{ id: string }> };
  const publishResponse = await request.post(`/api/v1/assignments/${assignment.id}/publish`, {
    headers: teacherHeaders,
  });
  expect(publishResponse.ok(), await publishResponse.text()).toBeTruthy();

  for (const [index, account] of students.entries()) {
    const headers = { Authorization: `Bearer ${account.token}` };
    const submitResponse = await request.post(`/api/v1/assignments/${assignment.id}/submissions`, {
      headers: { ...headers, "Idempotency-Key": `e2e-feedback-${suffix}-${index}` },
      data: { answers: { [assignment.items[0].id]: "是" } },
    });
    expect(submitResponse.status(), await submitResponse.text()).toBe(202);
    const accepted = await submitResponse.json() as { submissionId: string };
    await expect.poll(async () => {
      const submissionResponse = await request.get(`/api/v1/submissions/${accepted.submissionId}`, { headers });
      expect(submissionResponse.ok(), await submissionResponse.text()).toBeTruthy();
      return (await submissionResponse.json() as { status: string }).status;
    }).toBe("graded");
  }

  const reviewResponse = await request.post("/api/v1/skills/class-review", {
    headers: teacherHeaders,
    data: { assignmentId: assignment.id },
  });
  expect(reviewResponse.ok(), await reviewResponse.text()).toBeTruthy();
  const review = await reviewResponse.json() as { contentId: string; skipped?: boolean };
  expect(review.skipped, JSON.stringify(review)).toBeFalsy();
  await expect.poll(async () => {
    const content = await (await request.get(`/api/v1/contents/${review.contentId}`, { headers: teacherHeaders })).json() as { payload?: { review?: unknown } };
    return Boolean(content.payload?.review);
  }, { timeout: 30_000 }).toBeTruthy();
  for (const action of ["confirm", "publish"]) {
    const step = await request.post(`/api/v1/contents/${review.contentId}/${action}`, {
      headers: teacherHeaders,
      data: {},
    });
    expect([200, 409]).toContain(step.status());
  }

  const mine = await (await request.get("/api/v1/skills/diagnosis/mine", {
    headers: { Authorization: `Bearer ${student.token}` },
  })).json() as Array<{ id: string; payload: { studentId: string } }>;
  expect(mine.some((c) => c.id === diag.contentId)).toBeTruthy();
  expect(mine.every((c) => c.payload.studentId === "stu-1")).toBeTruthy();

  const otherMine = await (await request.get("/api/v1/skills/diagnosis/mine", {
    headers: { Authorization: `Bearer ${other.token}` },
  })).json() as Array<{ id: string }>;
  expect(otherMine.some((c) => c.id === diag.contentId)).toBeFalsy();

  const teacherMine = await request.get("/api/v1/skills/diagnosis/mine", { headers: teacherHeaders });
  expect(teacherMine.status()).toBe(403);

  const reviews = await (await request.get("/api/v1/skills/class-review/published", {
    headers: { Authorization: `Bearer ${student.token}` },
  })).json() as Array<{ id: string; payload: Record<string, unknown> & { review?: Record<string, unknown> } }>;
  const published = reviews.find((c) => c.id === review.contentId);
  expect(published).toBeTruthy();
  expect(published!.payload.anonymousInputs).toBeUndefined();
  expect(published!.payload.teacherOnly).toBeUndefined();
  expect(published!.payload.review?.anonymousInputs).toBeUndefined();

  await loginViaUi(page, "student");
  await page.goto("/student/feedback");
  await expect(page.getByRole("heading", { name: "我的学习诊断" })).toBeVisible();
  await expect(page.getByText(diag.contentId)).toBeVisible();
  await expect(page.getByText("高斯消元").first()).toBeVisible();
  await expect(page.getByText(review.contentId)).toBeVisible();
});

test("student without a released diagnosis sees an honest empty state but still class reviews", async ({ page }) => {
  await loginViaUi(page, "student2");
  await page.goto("/student/feedback");
  await expect(page.getByText("暂无已发布的诊断。教师生成并发布后此处可见。")).toBeVisible();
  await expect(page.getByRole("heading", { name: "班级讲评（已发布）" })).toBeVisible();
});