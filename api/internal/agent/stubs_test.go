package agent

import (
	"context"
	"strings"
	"testing"

	"github.com/sheepy-yang/CampusClaw_Group/api/internal/gateway"
)

type fixedGateway struct {
	response *gateway.ChatResponse
	request  gateway.ChatRequest
}

func (f *fixedGateway) Chat(_ context.Context, request gateway.ChatRequest) (*gateway.ChatResponse, error) {
	f.request = request
	return f.response, nil
}

func (f *fixedGateway) Embed(context.Context, gateway.EmbeddingRequest) (*gateway.EmbeddingResponse, error) {
	return &gateway.EmbeddingResponse{}, nil
}

func TestDefaultContentAgentDoesNotInventReviewPlanOrClusterSummary(t *testing.T) {
	for _, skill := range []string{"复习路径", "聚类"} {
		llm := &fixedGateway{response: &gateway.ChatResponse{RawJSON: map[string]any{}, Model: "test"}}
		result, err := (&DefaultContentAgent{LLM: llm}).Generate(context.Background(), map[string]any{"skill": skill, "targetKnowledgePoint": "高斯消元"})
		if err != nil {
			t.Fatalf("skill %s: %v", skill, err)
		}
		if skill == "复习路径" && countObjectItems(result.Payload["steps"]) != 0 {
			t.Fatalf("review path was fabricated without model steps: %#v", result.Payload)
		}
		if skill == "聚类" && countObjectItems(result.Payload["clusters"]) != 0 {
			t.Fatalf("cluster summaries were fabricated without model output: %#v", result.Payload)
		}
		if len(llm.request.Messages) < 2 || llm.request.Messages[0].Role != "system" {
			t.Fatalf("skill %s did not receive a system instruction: %#v", skill, llm.request.Messages)
		}
	}
}

func TestDefaultTutorAgentUsesSystemPromptAndPlainTextPrompt(t *testing.T) {
	llm := &fixedGateway{response: &gateway.ChatResponse{Text: "你能指出题目中的关键条件吗？", Model: "test"}}
	result, err := (&DefaultTutorAgent{LLM: llm}).NextTurn(context.Background(), map[string]any{"question": "题目", "round": 1}, "我不确定")
	if err != nil {
		t.Fatal(err)
	}
	if result.Payload["prompt"] != "你能指出题目中的关键条件吗？" {
		t.Fatalf("plain text prompt was not preserved: %#v", result.Payload)
	}
	if len(llm.request.Messages) < 2 || llm.request.Messages[0].Role != "system" || !strings.Contains(llm.request.Messages[0].Content, "不要直接给出标准答案") {
		t.Fatalf("tutor system prompt missing answer-release guard: %#v", llm.request.Messages)
	}
}
func TestOfflineOrchestratorSummarizesExactlyTheProvidedGroups(t *testing.T) {
	groups := []map[string]any{
		{"groupId": "g1", "members": []string{"a1", "a2"}, "texts": []string{"答案一", "答案二"}},
		{"groupId": "g2", "members": []string{"a3"}, "texts": []string{"答案三"}},
		{"groupId": "g3", "members": []string{"a4"}, "texts": []string{"答案四"}},
		{"groupId": "g4", "members": []string{"a5"}, "texts": []string{"答案五"}},
	}
	result, err := NewOrchestrator(&gateway.OfflineClient{Model: "offline-demo"}).Run(context.Background(), nil, map[string]any{
		"skill": "聚类", "groups": groups,
	})
	if err != nil {
		t.Fatal(err)
	}
	clusters, ok := result.Payload["clusters"].([]map[string]any)
	if !ok || len(clusters) != len(groups) {
		t.Fatalf("offline summaries did not preserve the deterministic group count: %#v", result.Payload)
	}
	for index, cluster := range clusters {
		if cluster["groupId"] != groups[index]["groupId"] {
			t.Fatalf("group id changed: %#v", cluster)
		}
	}
}

func TestDefaultTutorAgentDoesNotInventPromptWhenModelOutputIsEmpty(t *testing.T) {
	llm := &fixedGateway{response: &gateway.ChatResponse{RawJSON: map[string]any{}, Model: "test"}}
	result, err := (&DefaultTutorAgent{LLM: llm}).NextTurn(context.Background(), map[string]any{"question": "题目"}, "回答")
	if err != nil {
		t.Fatal(err)
	}
	if _, exists := result.Payload["prompt"]; exists {
		t.Fatalf("agent fabricated a tutoring prompt without model output: %#v", result.Payload)
	}
}

func TestDefaultTutorAgentHandlesNilLLMResponse(t *testing.T) {
	llm := &fixedGateway{response: nil}
	if _, err := (&DefaultTutorAgent{LLM: llm}).NextTurn(context.Background(), map[string]any{}, "回答"); err == nil {
		t.Fatal("nil model response should return an error")
	}
}

func TestDefaultVirtualStudentAgentDoesNotFabricateDialogueForRealModel(t *testing.T) {
	llm := &fixedGateway{response: &gateway.ChatResponse{RawJSON: map[string]any{}, Model: "gpt-real"}}
	result, err := (&DefaultVirtualStudentAgent{LLM: llm}).Simulate(context.Background(), "lesson-1", []string{"一般"}, 2)
	if err != nil {
		t.Fatal(err)
	}
	if _, exists := result.Payload["dialogue"]; exists {
		t.Fatalf("real model empty output must not be replaced with hardcoded demo dialogue: %#v", result.Payload)
	}
}
