package tutoring

import (
	"context"
	"testing"

	"github.com/sheepy-yang/CampusClaw_Group/api/internal/agent"
	"github.com/sheepy-yang/CampusClaw_Group/api/internal/auth"
	"github.com/sheepy-yang/CampusClaw_Group/api/internal/gateway"
	"github.com/sheepy-yang/CampusClaw_Group/api/internal/store"
)

type recordingOrchestrator struct {
	input  map[string]any
	result *agent.StructuredResult
}

func (o *recordingOrchestrator) Plan(context.Context, string, string) ([]string, error) {
	return nil, nil
}

func (o *recordingOrchestrator) Run(_ context.Context, _ []string, input map[string]any) (*agent.StructuredResult, error) {
	o.input = input
	return o.result, nil
}

func TestOrchestratorModelDoesNotInventMissingReviewKnowledgePoint(t *testing.T) {
	orchestrator := &recordingOrchestrator{result: &agent.StructuredResult{Payload: map[string]any{
		"steps": []map[string]any{
			{"type": "read", "title": "阅读"},
			{"type": "example", "title": "例题"},
			{"type": "practice", "title": "练习"},
		},
	}}}
	model := OrchestratorModel{Orchestrator: orchestrator}
	steps, err := model.GenerateReviewPath(context.Background(), ReviewModelInput{Target: "高斯消元"})
	if err != nil {
		t.Fatal(err)
	}
	for _, step := range steps {
		if step.KnowledgePoint != "" {
			t.Fatalf("missing model knowledge point was invented: %#v", step)
		}
	}
	if _, leaked := orchestrator.input["studentId"]; leaked {
		t.Fatalf("identity leaked to orchestrator: %#v", orchestrator.input)
	}
	if _, leaked := orchestrator.input["classId"]; leaked {
		t.Fatalf("class scope leaked to orchestrator: %#v", orchestrator.input)
	}
}

func TestOrchestratorModelDoesNotInventClusterMembership(t *testing.T) {
	orchestrator := &recordingOrchestrator{result: &agent.StructuredResult{Payload: map[string]any{
		"clusters": []map[string]any{
			{"label": "类型", "followUp": "为什么？"},
		},
	}}}
	model := OrchestratorModel{Orchestrator: orchestrator}
	groups := []ClusterDraft{{ID: "group-1", MemberIDs: []string{"answer-1", "answer-2"}, Texts: []string{"甲", "乙"}}}
	summaries, err := model.SummarizeClusters(context.Background(), groups)
	if err != nil {
		t.Fatal(err)
	}
	if len(summaries) != 1 || summaries[0].GroupID != "" || len(summaries[0].MemberIDs) != 0 {
		t.Fatalf("missing model fields were invented: %#v", summaries)
	}

	orchestrator.result = &agent.StructuredResult{Payload: map[string]any{
		"clusters": []map[string]any{{
			"groupId": "invented", "memberIds": []any{"invented"}, "label": "类型",
		}},
	}}
	summaries, err = model.SummarizeClusters(context.Background(), groups)
	if err != nil {
		t.Fatal(err)
	}
	if summaries[0].GroupID != "invented" || summaries[0].MemberIDs[0] != "invented" {
		t.Fatalf("model claims were hidden before service validation: %#v", summaries)
	}
}

func TestOrchestratorModelCallsTutorWithDeidentifiedState(t *testing.T) {
	orchestrator := &recordingOrchestrator{result: &agent.StructuredResult{Payload: map[string]any{
		"prompt": "下一步是什么？",
	}}}
	model := OrchestratorModel{Orchestrator: orchestrator}
	prompt, err := model.NextTutorQuestion(context.Background(), TutorModelInput{
		QuestionStem: "题目", Round: 1, HitStreak: 0, StudentReply: "回答",
		History: []TutorTurn{{Round: 1, Reply: "上一轮回答", Prompt: "上一轮追问"}},
	})
	if err != nil || prompt != "下一步是什么？" {
		t.Fatalf("prompt=%q err=%v", prompt, err)
	}
	if _, leaked := orchestrator.input["studentId"]; leaked {
		t.Fatalf("identity leaked to tutor model: %#v", orchestrator.input)
	}
	state, ok := orchestrator.input["state"].(map[string]any)
	if !ok {
		t.Fatalf("tutor state was not passed to orchestrator: %#v", orchestrator.input)
	}
	history, ok := state["history"].([]TutorTurn)
	if !ok || len(history) != 1 {
		t.Fatalf("tutor history was not passed to orchestrator: %#v", orchestrator.input)
	}
}
func TestOrchestratorModelBoundsTutorHistoryInOrder(t *testing.T) {
	orchestrator := &recordingOrchestrator{result: &agent.StructuredResult{Payload: map[string]any{"prompt": "下一步是什么？"}}}
	history := make([]TutorTurn, 6)
	for index := range history {
		history[index] = TutorTurn{Round: index + 1, Reply: "回答"}
	}
	_, err := (OrchestratorModel{Orchestrator: orchestrator}).NextTutorQuestion(context.Background(), TutorModelInput{QuestionStem: "题目", History: history})
	if err != nil {
		t.Fatal(err)
	}
	state := orchestrator.input["state"].(map[string]any)
	got := state["history"].([]TutorTurn)
	if len(got) != 4 || got[0].Round != 3 || got[3].Round != 6 {
		t.Fatalf("recent history was not bounded in order: %#v", got)
	}
}
func TestOfflineClusterSummaryIsMarkedAsDeterministic(t *testing.T) {
	model := OrchestratorModel{Orchestrator: agent.NewOrchestrator(&gateway.OfflineClient{Model: "offline-demo"})}
	summaries, err := model.SummarizeClusters(context.Background(), []ClusterDraft{{
		ID: "group-1", MemberIDs: []string{"answer-1"}, Texts: []string{"匿名回答"},
	}})
	if err != nil {
		t.Fatal(err)
	}
	if len(summaries) != 1 || summaries[0].ModelMode != "offline-demo" {
		t.Fatalf("offline model mode was not preserved: %#v", summaries)
	}
}
func TestMalformedReviewModelOutputMapsToBadGateway(t *testing.T) {
	memory := newTutoringTestMemory()
	memory.Events = []store.LearningEvent{{
		ID: "evidence-1", StudentID: studentOne.UserID, ClassID: studentOne.ClassID,
		Kind: "practice", KP: "高斯消元", Outcome: store.LearningOutcomeCorrect, At: testNow,
	}}
	orchestrator := &recordingOrchestrator{result: &agent.StructuredResult{Payload: map[string]any{}}}
	service := testService(memory, OrchestratorModel{Orchestrator: orchestrator}, nil, nil)
	if _, err := service.GenerateReviewPath(context.Background(), studentOne); errorCode(err) != "MODEL_OUTPUT_INVALID" {
		t.Fatalf("malformed review response should be 502, got %v", err)
	}
}

func TestMalformedClusterModelOutputMapsToBadGateway(t *testing.T) {
	memory := newTutoringTestMemory()
	orchestrator := &recordingOrchestrator{result: &agent.StructuredResult{Payload: map[string]any{}}}
	service := testService(memory, nil, nil, OrchestratorModel{Orchestrator: orchestrator})
	interaction, err := service.CreateInteraction(context.Background(), teacherOne, "解释矩阵的秩")
	if err != nil {
		t.Fatal(err)
	}
	students := []auth.Principal{studentOne, studentTwo,
		{UserID: "stu-3", ClassID: studentOne.ClassID, Role: auth.RoleStudent},
		{UserID: "stu-4", ClassID: studentOne.ClassID, Role: auth.RoleStudent},
		{UserID: "stu-5", ClassID: studentOne.ClassID, Role: auth.RoleStudent},
	}
	for _, student := range students {
		if _, err := service.SubmitClassroomAnswer(context.Background(), student, interaction.ID, "秩表示线性无关行的数量"); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := service.CloseInteraction(context.Background(), teacherOne, interaction.ID); err != nil {
		t.Fatal(err)
	}
	if _, err := service.ClusterInteraction(context.Background(), teacherOne, interaction.ID); errorCode(err) != "MODEL_OUTPUT_INVALID" {
		t.Fatalf("malformed cluster response should be 502, got %v", err)
	}
}

func TestMalformedTutorModelOutputMapsToBadGateway(t *testing.T) {
	orchestrator := &recordingOrchestrator{result: nil}
	service := testService(newTutoringTestMemory(), nil, OrchestratorModel{Orchestrator: orchestrator}, nil)
	if _, err := service.StartTutor(context.Background(), studentOne, "q-wrong-1"); errorCode(err) != "MODEL_OUTPUT_INVALID" {
		t.Fatalf("empty tutor model response should be 502, got %v", err)
	}
}
