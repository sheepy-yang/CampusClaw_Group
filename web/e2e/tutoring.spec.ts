import { expect, test, type APIRequestContext } from "@playwright/test";

async function session(request: APIRequestContext, username: string) {
  const response = await request.post("/api/v1/auth/login", { data: { username, password: "demo123" } });
  expect(response.ok(), await response.text()).toBeTruthy();
  const body = await response.json() as { token: string };
  return { Authorization: `Bearer ${body.token}` };
}

test("student practice, review progress and tutoring survive session reads", async ({ request }) => {
  const headers = await session(request, "student");
  const state = await request.get("/api/v1/learning/state", { headers });
  expect(state.ok(), await state.text()).toBeTruthy();

  const started = await request.post("/api/v1/skills/adaptive-practice/start", {
    headers, data: { knowledgePoint: "高斯消元" },
  });
  expect(started.ok(), await started.text()).toBeTruthy();
  const practice = await started.json() as { id: string; difficulty: string; question: { id: string } };
  expect(practice.difficulty).toBe("medium");
  expect(practice.question.id).toBeTruthy();
  const submitted = await request.post("/api/v1/skills/adaptive-practice/submit", {
    headers, data: { sessionId: practice.id, submissionId: `e2e-${Date.now()}`, answerText: "我还不确定" },
  });
  expect(submitted.ok(), await submitted.text()).toBeTruthy();
  const restoredPractice = await request.get(`/api/v1/practice/sessions/${practice.id}`, { headers });
  expect(restoredPractice.ok(), await restoredPractice.text()).toBeTruthy();
  expect((await restoredPractice.json() as { questionCount: number }).questionCount).toBe(1);

  const generated = await request.post("/api/v1/skills/review-path", { headers, data: {} });
  expect(generated.ok(), await generated.text()).toBeTruthy();
  const review = await generated.json() as { skipped: boolean; plan?: { id: string; steps: Array<{ id: string }> } };
  expect(review.skipped).toBeFalsy();
  expect(review.plan?.steps.length).toBeGreaterThanOrEqual(3);
  const completed = await request.post(`/api/v1/review-paths/${review.plan!.id}/steps/${review.plan!.steps[0].id}/complete`, { headers, data: {} });
  expect(completed.ok(), await completed.text()).toBeTruthy();
  const latest = await request.get("/api/v1/review-paths/latest", { headers });
  expect(latest.ok(), await latest.text()).toBeTruthy();
  const latestBody = await latest.json() as { plan: { steps: Array<{ completed: boolean }> } };
  expect(latestBody.plan.steps[0].completed).toBe(true);

  const tutorStart = await request.post("/api/v1/skills/socratic-tutor/start", { headers, data: { questionId: "" } });
  expect(tutorStart.ok(), await tutorStart.text()).toBeTruthy();
  const tutor = await tutorStart.json() as { id: string; answerReleased: boolean };
  expect(tutor.answerReleased).toBe(false);
  const tutorReply = await request.post("/api/v1/skills/socratic-tutor", {
    headers, data: { sessionId: tutor.id, reply: "请直接讲解完整解析" },
  });
  expect(tutorReply.ok(), await tutorReply.text()).toBeTruthy();
  const restoredTutor = await request.get(`/api/v1/tutoring/sessions/${tutor.id}`, { headers });
  expect(restoredTutor.ok(), await restoredTutor.text()).toBeTruthy();
  expect(await restoredTutor.json()).toMatchObject({ answerReleased: true, releaseReason: "student_requested" });
});

test("teacher restores a closed interaction and sees five anonymous answers clustered", async ({ request }) => {
  const teacher = await session(request, "teacher");
  const created = await request.post("/api/v1/classroom/interactions", {
    headers: teacher, data: { prompt: `解释等价变换的条件 ${Date.now()}` },
  });
  expect(created.ok(), await created.text()).toBeTruthy();
  const interaction = await created.json() as { id: string };
  for (const username of ["student", "student2", "student3", "student4", "student5"]) {
    const headers = await session(request, username);
    const answer = await request.post("/api/v1/skills/classroom-cluster/answer", {
      headers, data: { sessionId: interaction.id, text: "变换前后方程组的解集保持不变" },
    });
    expect(answer.ok(), await answer.text()).toBeTruthy();
  }
  const status = await request.get(`/api/v1/classroom/interactions/${interaction.id}`, { headers: teacher });
  expect(status.ok(), await status.text()).toBeTruthy();
  const statusBody = await status.json() as { answerCount: number; answers?: unknown };
  expect(statusBody.answerCount).toBe(5);
  expect(statusBody.answers).toBeUndefined();
  const closed = await request.post(`/api/v1/classroom/interactions/${interaction.id}/close`, { headers: teacher, data: {} });
  expect(closed.ok(), await closed.text()).toBeTruthy();
  const restored = await request.get(`/api/v1/classroom/interactions/${interaction.id}`, { headers: teacher });
  expect(await restored.json()).toMatchObject({ status: "closed", answerCount: 5 });
  const analyzed = await request.post("/api/v1/skills/classroom-cluster", {
    headers: teacher, data: { sessionId: interaction.id },
  });
  expect(analyzed.ok(), await analyzed.text()).toBeTruthy();
  const analysis = await analyzed.json() as { anonymous: boolean; countsAsGrade: boolean; answerCount: number; clusters: Array<{ size: number; examples: string[] }> };
  expect(analysis).toMatchObject({ anonymous: true, countsAsGrade: false, answerCount: 5 });
  expect(analysis.clusters.length).toBeGreaterThan(0);
  expect(analysis.clusters.length).toBeLessThanOrEqual(4);
  expect(analysis.clusters.reduce((sum, cluster) => sum + cluster.size, 0)).toBe(5);
  expect(analysis.clusters.some((cluster) => cluster.examples.length > 0)).toBe(true);
});
