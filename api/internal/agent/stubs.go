package agent

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/sheepy-yang/CampusClaw_Group/api/internal/gateway"
)

// DefaultOrchestrator 统一编排：生成有限步骤计划并驱动专业智能体。
type DefaultOrchestrator struct {
	Content ContentAgent
	Virtual VirtualStudentAgent
	Verify  VerifierAgent
	Tutor   TutorAgent
	LLM     gateway.Client
}

func NewOrchestrator(llm gateway.Client) *DefaultOrchestrator {
	return &DefaultOrchestrator{
		Content: &DefaultContentAgent{LLM: llm},
		Virtual: &DefaultVirtualStudentAgent{LLM: llm},
		Verify:  &DefaultVerifierAgent{},
		Tutor:   &DefaultTutorAgent{LLM: llm},
		LLM:     llm,
	}
}

func (o *DefaultOrchestrator) Plan(_ context.Context, _ string, skill string) ([]string, error) {
	return []string{
		"auth_and_scope",
		"retrieve_trusted_data",
		"generate_" + skill,
		"verify_result",
		"await_teacher_confirm",
		"publish_and_audit",
	}, nil
}

func (o *DefaultOrchestrator) Run(ctx context.Context, plan []string, input map[string]any) (*StructuredResult, error) {
	_ = plan
	skill, _ := input["skill"].(string)
	switch skill {
	case "virtual_classroom":
		lp, _ := input["lessonPlanId"].(string)
		rounds := 3
		if r, ok := input["rounds"].(float64); ok {
			rounds = int(r)
		}
		return o.Virtual.Simulate(ctx, lp, []string{"强基础", "一般", "薄弱"}, rounds)
	case "socratic_tutor":
		state, _ := input["state"].(map[string]any)
		reply, _ := input["reply"].(string)
		return o.Tutor.NextTurn(ctx, state, reply)
	default:
		return o.Content.Generate(ctx, input)
	}
}

type DefaultContentAgent struct{ LLM gateway.Client }

func (a *DefaultContentAgent) Generate(ctx context.Context, input map[string]any) (*StructuredResult, error) {
	skill, _ := input["skill"].(string)
	if skill == "" {
		skill = "content"
	}
	messages := make([]gateway.ChatMessage, 0, 2)
	switch skill {
	case "复习路径", "review_path":
		messages = append(messages, gateway.ChatMessage{
			Role:    "system",
			Content: "你负责生成个性化复习路径。只依据输入中的真实学习证据和目标知识点，生成 3 到 5 个有顺序的步骤。每步必须包含 type、title、detail、knowledgePoint；type 只能是 read、example、practice、self_test。不得新增输入中不存在的知识点，不得声称自测计入正式成绩。只输出 JSON：{\"steps\":[...] }。",
		})
	case "聚类", "classroom_cluster":
		messages = append(messages, gateway.ChatMessage{
			Role:    "system",
			Content: "你负责总结课堂回答的既有匿名分组。只能总结输入中的 groupId 和 memberIds，不得新增、删除或移动成员，不得推断学生身份或生成成绩排名。每组输出 groupId、memberIds、label、followUp。只输出 JSON：{\"clusters\":[...] }。",
		})
	}
	encodedInput, marshalErr := json.Marshal(input)
	inputText := fmt.Sprint(input)
	if marshalErr == nil {
		inputText = string(encodedInput)
	}
	messages = append(messages, gateway.ChatMessage{Role: "user", Content: "生成教学结构化结果：" + inputText})
	resp, err := a.LLM.Chat(ctx, gateway.ChatRequest{Messages: messages})
	if err != nil {
		return nil, err
	}
	if resp == nil {
		return nil, fmt.Errorf("empty LLM response")
	}
	payload := resp.RawJSON
	if payload == nil {
		payload = map[string]any{"text": resp.Text}
	}
	return &StructuredResult{
		Payload:    payload,
		Confidence: 0.85,
		Citations:  extractCitations(payload),
		ModelMeta:  ModelMeta{Model: resp.Model, PromptVersion: "v1", SkillVersion: "v1"},
	}, nil
}

type DefaultVirtualStudentAgent struct{ LLM gateway.Client }

func (a *DefaultVirtualStudentAgent) Simulate(ctx context.Context, lessonPlanID string, roles []string, rounds int) (*StructuredResult, error) {
	resp, err := a.LLM.Chat(ctx, gateway.ChatRequest{
		Messages: []gateway.ChatMessage{{
			Role: "system",
			Content: "你是虚拟课堂演练智能体。以下全部角色都是合成角色，不代表真实学生。只能依据给定教案演练。仅输出 JSON，格式为" +
				`{"dialogue":[{"round":1,"role":"角色名","utterance":"提问或典型误解","teacherResponse":"建议回应","basis":"教案依据"}],` +
				`"risks":[{"round":1,"risk":"可能卡点","basis":"教案依据"}],"suggestions":["可执行的教案修改建议"]}。`,
		}, {
			Role:    "user",
			Content: fmt.Sprintf("教案=%s\n合成角色=%v\n轮数=%d", lessonPlanID, roles, rounds),
		}},
	})
	if err != nil {
		return nil, err
	}
	payload := resp.RawJSON
	if payload == nil {
		payload = map[string]any{}
	}
	if countObjectItems(payload["dialogue"]) == 0 && strings.HasPrefix(resp.Model, "offline-demo") {
		dialogue := make([]map[string]any, 0, len(roles))
		risks := make([]map[string]any, 0, len(roles))
		for index, role := range roles {
			round := index%rounds + 1
			dialogue = append(dialogue, map[string]any{
				"round": round, "role": role,
				"utterance":       "我能否说明当前教学步骤与前一概念之间的关系？",
				"teacherResponse": "请先复述教案中的关键条件，再用一个反例检查自己的理解。",
				"basis":           "所选教案的目标、重难点与教学过程",
			})
			risks = append(risks, map[string]any{
				"round": round, "risk": role + "角色可能在条件辨析与步骤衔接处停顿",
				"basis": "所选教案的重难点与教学过程",
			})
		}
		payload["dialogue"] = dialogue
		payload["risks"] = risks
		payload["suggestions"] = []string{"在关键步骤前增加条件复述和反例检查，并在修改后再次演练。"}
		payload["generationMode"] = "offline_demo"
	}
	return &StructuredResult{
		Payload:    payload,
		Confidence: 0.8,
		ModelMeta:  ModelMeta{Model: resp.Model, PromptVersion: "v1", SkillVersion: "v1"},
	}, nil
}

type DefaultVerifierAgent struct{}

func (DefaultVerifierAgent) Verify(_ context.Context, result *StructuredResult, rules VerifyRules) (bool, []string, error) {
	var issues []string
	if result == nil {
		return false, []string{"empty result"}, nil
	}
	if rules.RequireCitations && len(result.Citations) == 0 {
		if cites := extractCitations(result.Payload); len(cites) > 0 {
			result.Citations = cites
		} else if rules.SchemaName != "preview_sheet" {
			issues = append(issues, "missing citations")
		}
	}
	if rules.MinSampleSize > 0 {
		switch n := result.Payload["sampleCount"].(type) {
		case int:
			if n < rules.MinSampleSize {
				issues = append(issues, fmt.Sprintf("sample size %d < %d", n, rules.MinSampleSize))
			}
		case float64:
			if int(n) < rules.MinSampleSize {
				issues = append(issues, fmt.Sprintf("sample size %d < %d", int(n), rules.MinSampleSize))
			}
		}
	}
	if rules.SchemaName == "preview_sheet" {
		if countCards(result.Payload["cards"]) < 3 {
			issues = append(issues, "effective knowledge cards < 3")
		}
	}
	return len(issues) == 0, issues, nil
}

type DefaultTutorAgent struct{ LLM gateway.Client }

func (a *DefaultTutorAgent) NextTurn(ctx context.Context, state map[string]any, studentReply string) (*StructuredResult, error) {
	stateJSON, _ := json.Marshal(state)
	resp, err := a.LLM.Chat(ctx, gateway.ChatRequest{
		Messages: []gateway.ChatMessage{
			{
				Role:    "system",
				Content: "你是一名追问式学习导师。根据题目、历史对话和学生最新回答提出一个简短、具体的引导问题。不要直接给出标准答案、完整解法或关键结论；一次只问一个问题。只输出 JSON：{\"prompt\":\"...\"}。如果学生明确要求完整讲解，也不要在这里释放答案，答案释放由服务端规则控制。",
			},
			{
				Role:    "user",
				Content: "辅导状态=" + string(stateJSON) + "\n学生最新回答=" + studentReply,
			},
		},
	})
	if err != nil {
		return nil, err
	}
	if resp == nil {
		return nil, fmt.Errorf("empty LLM response")
	}
	payload := resp.RawJSON
	if payload == nil {
		var parsed map[string]any
		if err := json.Unmarshal([]byte(strings.TrimSpace(resp.Text)), &parsed); err == nil && parsed != nil {
			payload = parsed
		} else {
			payload = map[string]any{"prompt": strings.TrimSpace(resp.Text)}
		}
	}
	return &StructuredResult{
		Payload:    payload,
		Confidence: 0.8,
		ModelMeta:  ModelMeta{Model: resp.Model, PromptVersion: "v1", SkillVersion: "v1"},
	}, nil
}

func extractCitations(payload map[string]any) []Citation {
	var out []Citation
	if qs, ok := payload["questions"].([]any); ok {
		for _, q := range qs {
			if m, ok := q.(map[string]any); ok {
				out = append(out, extractCitations(m)...)
			}
		}
	}
	if qs, ok := payload["questions"].([]map[string]any); ok {
		for _, m := range qs {
			out = append(out, extractCitations(m)...)
		}
	}
	raw, ok := payload["citations"]
	if !ok {
		return out
	}
	switch v := raw.(type) {
	case []map[string]any:
		for _, c := range v {
			out = append(out, Citation{SourceID: fmt.Sprint(c["sourceId"]), Snippet: fmt.Sprint(c["snippet"])})
		}
	case []any:
		for _, item := range v {
			if c, ok := item.(map[string]any); ok {
				out = append(out, Citation{SourceID: fmt.Sprint(c["sourceId"]), Snippet: fmt.Sprint(c["snippet"])})
			}
		}
	}
	return out
}

func countCards(v any) int {
	switch x := v.(type) {
	case []map[string]any:
		return len(x)
	case []any:
		return len(x)
	default:
		return 0
	}
}

func countObjectItems(value any) int {
	switch items := value.(type) {
	case []map[string]any:
		return len(items)
	case []any:
		return len(items)
	default:
		return 0
	}
}
