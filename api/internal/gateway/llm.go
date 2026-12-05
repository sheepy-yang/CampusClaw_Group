package gateway

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"
)

// ChatMessage 模型对话消息。
type ChatMessage struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

// ChatRequest / ChatResponse 文本与多模态模型调用契约。
type ChatRequest struct {
	Model    string
	Messages []ChatMessage
	// MultimodalURLs 手写图片等短期授权地址（不暴露对象存储路径）。
	MultimodalURLs []string
}

type ChatResponse struct {
	Text       string
	RawJSON    map[string]any
	Model      string
	TokensUsed int
}

// EmbeddingRequest / EmbeddingResponse 向量模型契约。
type EmbeddingRequest struct {
	Model string
	Texts []string
}

type EmbeddingResponse struct {
	Vectors [][]float32
	Model   string
}

// Client 模型网关：密钥仅存服务端环境变量。
type Client interface {
	Chat(ctx context.Context, req ChatRequest) (*ChatResponse, error)
	Embed(ctx context.Context, req EmbeddingRequest) (*EmbeddingResponse, error)
}

// OfflineClient 无密钥时的确定性演示实现，保证主路径可验收。
type OfflineClient struct {
	Model string
}

type unavailableClient struct {
	reason error
}

func NewClient() Client {
	chatAPIKey := envFirst("LLM_API_KEY", "EMBEDDING_API_KEY")
	chatBaseURL := envFirst("LLM_BASE_URL", "EMBEDDING_BASE_URL")
	embeddingAPIKey := envFirst("EMBEDDING_API_KEY", "LLM_API_KEY")
	embeddingBaseURL := envFirst("EMBEDDING_BASE_URL", "LLM_BASE_URL")
	if chatAPIKey != "" || embeddingAPIKey != "" {
		if chatAPIKey == "" || chatBaseURL == "" || embeddingAPIKey == "" || embeddingBaseURL == "" {
			return &unavailableClient{reason: fmt.Errorf("model gateway configuration is incomplete")}
		}
		return &HTTPClient{
			APIKey:           chatAPIKey,
			BaseURL:          strings.TrimRight(chatBaseURL, "/"),
			Model:            envOr("LLM_MODEL", "course-chat"),
			EmbeddingAPIKey:  embeddingAPIKey,
			EmbeddingBaseURL: strings.TrimRight(embeddingBaseURL, "/"),
			EmbeddingModel:   envOr("EMBEDDING_MODEL", "course-embedding"),
			EmbeddingDim:     envInt("EMBEDDING_DIM"),
			Client:           &http.Client{Timeout: 30 * time.Second},
		}
	}
	if !demoEnvironment() {
		return &unavailableClient{reason: fmt.Errorf("model gateway credentials are required outside demo environments")}
	}
	return &OfflineClient{Model: "offline-demo"}
}

func demoEnvironment() bool {
	switch strings.ToLower(strings.TrimSpace(os.Getenv("APP_ENV"))) {
	case "", "local", "development", "dev", "test", "demo":
		return true
	default:
		return false
	}
}

func (c *unavailableClient) Chat(context.Context, ChatRequest) (*ChatResponse, error) {
	return nil, c.reason
}

func (c *unavailableClient) Embed(context.Context, EmbeddingRequest) (*EmbeddingResponse, error) {
	return nil, c.reason
}

func envFirst(keys ...string) string {
	for _, key := range keys {
		if value := strings.TrimSpace(os.Getenv(key)); value != "" {
			return value
		}
	}
	return ""
}

func envOr(k, def string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return def
}

func envInt(key string) int {
	value, _ := strconv.Atoi(strings.TrimSpace(os.Getenv(key)))
	return value
}

func (c *OfflineClient) Chat(_ context.Context, req ChatRequest) (*ChatResponse, error) {
	prompt := ""
	for _, m := range req.Messages {
		prompt += m.Content + "\n"
	}
	payload := synthesize(prompt, len(req.MultimodalURLs) > 0)
	raw, _ := json.Marshal(payload)
	return &ChatResponse{
		Text:       string(raw),
		RawJSON:    payload,
		Model:      c.Model,
		TokensUsed: len(prompt) / 4,
	}, nil
}

func (c *OfflineClient) Embed(_ context.Context, req EmbeddingRequest) (*EmbeddingResponse, error) {
	vecs := make([][]float32, len(req.Texts))
	for i, t := range req.Texts {
		vecs[i] = hashEmbed(t, 32)
	}
	return &EmbeddingResponse{Vectors: vecs, Model: c.Model + "-embed"}, nil
}

func hashEmbed(s string, dim int) []float32 {
	v := make([]float32, dim)
	for i, r := range s {
		v[i%dim] += float32(r%97) / 97
	}
	var norm float32
	for _, x := range v {
		norm += x * x
	}
	if norm > 0 {
		norm = 1 / sqrt(norm)
		for i := range v {
			v[i] *= norm
		}
	}
	return v
}

func sqrt(x float32) float32 {
	if x <= 0 {
		return 0
	}
	z := x
	for i := 0; i < 8; i++ {
		z = (z + x/z) / 2
	}
	return z
}

func synthesize(prompt string, multimodal bool) map[string]any {
	lower := strings.ToLower(prompt)
	switch {
	case strings.Contains(lower, "proposition") || strings.Contains(prompt, "命题"):
		return map[string]any{
			"questions": []map[string]any{
				{
					"id": "q1", "type": "fill", "difficulty": "medium",
					"stem":   "完成高斯消元后，系数矩阵的阶梯型秩与增广矩阵秩相等说明什么？",
					"answer": "方程组有解", "explanation": "有解判定定理",
					"citations": []map[string]any{{"sourceId": "c3", "snippet": "秩等于增广矩阵秩时有解。"}},
				},
				{
					"id": "q2", "type": "choice", "difficulty": "easy",
					"stem":   "齐次线性方程组是否一定有解？",
					"answer": "是，至少有零解", "explanation": "零向量总是解",
					"citations": []map[string]any{{"sourceId": "c4", "snippet": "齐次方程总有零解。"}},
				},
			},
		}
	case strings.Contains(prompt, "备课") || strings.Contains(lower, "lesson"):
		return map[string]any{
			"objectives": []string{"理解高斯消元步骤", "掌握有解判定"},
			"keyPoints":  []string{"初等行变换", "矩阵秩"},
			"process":    []string{"回顾 → 例题演示 → 分层练习"},
			"examples":   []string{"2×2 方程组消元"},
			"board":      "A|b → 阶梯型 → 回代",
			"citations":  []map[string]any{{"sourceId": "c2", "snippet": "高斯消元法通过初等行变换求阶梯型。"}},
		}
	case strings.Contains(prompt, "预习"):
		return map[string]any{
			"cards": []map[string]any{
				{"title": "矩阵表示", "body": "线性方程组可用矩阵表示。", "sourceId": "c1"},
				{"title": "高斯消元", "body": "初等行变换求阶梯型。", "sourceId": "c2"},
				{"title": "有解条件", "body": "秩等于增广矩阵秩时有解。", "sourceId": "c3"},
			},
			"thinkQuestions": []string{"为何要同时变换右端向量？"},
			"pitfalls":       []string{"只变换系数矩阵"},
			"quiz":           []map[string]any{{"stem": "齐次方程是否必有解？", "answer": "是"}},
		}
	case strings.Contains(prompt, "虚拟") || strings.Contains(lower, "virtual"):
		return map[string]any{
			"label": "教学演练（非真实学生评价）",
			"roles": []map[string]any{
				{"name": "强基础", "boundary": "掌握消元，偶发计算失误"},
				{"name": "一般", "boundary": "理解概念但易混淆秩条件"},
				{"name": "薄弱", "boundary": "不清楚为何要变换增广矩阵"},
			},
			"dialogue": []map[string]any{
				{"role": "薄弱", "utterance": "为什么右边也要变？", "grounded": true},
				{"role": "教师", "utterance": "因为方程左右同时变换才等价。", "grounded": true},
				{"role": "一般", "utterance": "秩不等就无解吗？", "grounded": true},
			},
			"risks":          []string{"卡点：增广矩阵概念"},
			"suggestions":    []string{"增加「为何同时变换」板书环节"},
			"coverageBefore": 2,
			"coverageAfter":  3,
		}
	case multimodal || strings.Contains(prompt, "批改") || strings.Contains(prompt, "转写"):
		return map[string]any{
			"transcription":  "步骤1: 写出增广矩阵\n步骤2: 交换第1、2行\n步骤3: 回代得 x=1（此处计算失误）",
			"steps":          []string{"写出增广矩阵", "交换行", "回代"},
			"firstError":     "步骤3",
			"suggestedScore": 6.0,
			"maxScore":       10.0,
			"errorCause":     "计算失误",
			"confidence":     0.72,
		}
	case strings.Contains(prompt, "讲评"):
		return map[string]any{
			"outline":      []string{"高频错题：秩判定", "共性错因：混淆矩阵"},
			"examples":     []string{"对比系数矩阵与增广矩阵"},
			"remedial":     []string{"补救题：判断下列方程组解的情况"},
			"commonCauses": []string{"行变换不完整", "秩概念混淆"},
		}
	case strings.Contains(prompt, "诊断"):
		return map[string]any{
			"mastery": []map[string]any{
				{"kp": "高斯消元", "level": "weak", "evidence": []string{"作业#1 行交换后未同步右端"}},
				{"kp": "矩阵秩", "level": "developing", "evidence": []string{"练习#2 混淆两种秩"}},
			},
			"trend": "近两周同类错误减少但仍不稳定",
		}
	case strings.Contains(prompt, "复习路径"):
		target := offlineReviewTarget(prompt)
		return map[string]any{
			"steps": []map[string]any{
				{"order": 1, "type": "read", "title": "重读相关讲义", "detail": "核对该知识点的定义和使用条件", "knowledgePoint": target},
				{"order": 2, "type": "example", "title": "复盘已有例题", "detail": "逐步说明原有例题的推导依据", "knowledgePoint": target},
				{"order": 3, "type": "practice", "title": "同层变式练习", "detail": "练习该知识点并检查关键步骤", "knowledgePoint": target},
				{"order": 4, "type": "self_test", "title": "自测（不计成绩）", "detail": "仅供自查，不计入正式成绩", "knowledgePoint": target},
			},
		}
	case strings.Contains(prompt, "追问") || strings.Contains(lower, "socratic"):
		return map[string]any{
			"strategy": "hint_prerequisite",
			"prompt":   "你交换行之后，右端的常数项有没有一起交换？",
			"hit":      strings.Contains(prompt, "右端") || strings.Contains(prompt, "增广"),
		}
	case strings.Contains(prompt, "聚类"):
		return offlineClusterSummaries(prompt)
	case strings.Contains(prompt, "练习") || strings.Contains(lower, "adaptive"):
		return map[string]any{
			"question": map[string]any{
				"stem":       "对增广矩阵做一次行交换后，下一步通常做什么？",
				"answer":     "消元使主元下方为 0",
				"difficulty": "medium",
				"citations":  []map[string]any{{"sourceId": "c2", "snippet": "高斯消元法通过初等行变换求阶梯型。"}},
				"verified":   true,
			},
		}
	default:
		return map[string]any{"note": fmt.Sprintf("offline synthesis for %d chars", len(prompt))}
	}
}

func offlineReviewTarget(prompt string) string {
	const marker = "生成教学结构化结果："
	index := strings.LastIndex(prompt, marker)
	if index < 0 {
		return ""
	}
	var input struct {
		Target string `json:"targetKnowledgePoint"`
	}
	if err := json.Unmarshal([]byte(strings.TrimSpace(prompt[index+len(marker):])), &input); err != nil {
		return ""
	}
	return strings.TrimSpace(input.Target)
}

func offlineClusterSummaries(prompt string) map[string]any {
	const marker = "生成教学结构化结果："
	index := strings.LastIndex(prompt, marker)
	if index < 0 {
		return map[string]any{"clusters": []map[string]any{}}
	}
	var input map[string]any
	if err := json.Unmarshal([]byte(strings.TrimSpace(prompt[index+len(marker):])), &input); err != nil {
		return map[string]any{"clusters": []map[string]any{}}
	}
	groups, _ := input["groups"].([]any)
	clusters := make([]map[string]any, 0, len(groups))
	for index, rawGroup := range groups {
		group, ok := rawGroup.(map[string]any)
		if !ok {
			continue
		}
		groupID, _ := group["groupId"].(string)
		members, _ := group["members"].([]any)
		clusters = append(clusters, map[string]any{
			"groupId":   groupID,
			"memberIds": members,
			"label":     fmt.Sprintf("回答类型 %d", index+1),
			"followUp":  "请说明这一回答背后的概念依据。",
		})
	}
	return map[string]any{"clusters": clusters}
}

// HTTPClient 可选真实网关（有密钥时启用）；失败时降级到 Offline。
type HTTPClient struct {
	APIKey           string
	BaseURL          string
	Model            string
	EmbeddingAPIKey  string
	EmbeddingBaseURL string
	EmbeddingModel   string
	EmbeddingDim     int
	Client           *http.Client
}

func (c *HTTPClient) Chat(ctx context.Context, req ChatRequest) (*ChatResponse, error) {
	if c.APIKey == "" || c.BaseURL == "" {
		return (&OfflineClient{Model: "offline-demo"}).Chat(ctx, req)
	}
	model := strings.TrimSpace(req.Model)
	if model == "" {
		model = c.Model
	}
	messages := make([]map[string]any, 0, len(req.Messages))
	for i, message := range req.Messages {
		content := any(message.Content)
		if i == len(req.Messages)-1 && message.Role == "user" && len(req.MultimodalURLs) > 0 {
			parts := []map[string]any{{"type": "text", "text": message.Content}}
			for _, rawURL := range req.MultimodalURLs {
				if strings.TrimSpace(rawURL) == "" {
					continue
				}
				parts = append(parts, map[string]any{"type": "image_url", "image_url": map[string]string{"url": rawURL}})
			}
			content = parts
		}
		messages = append(messages, map[string]any{"role": message.Role, "content": content})
	}
	payload := map[string]any{"model": model, "messages": messages, "temperature": 0.2}
	var response struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
		Usage struct {
			TotalTokens int `json:"total_tokens"`
		} `json:"usage"`
		Model string `json:"model"`
	}
	if err := c.post(ctx, c.BaseURL+"/chat/completions", c.APIKey, payload, &response); err != nil {
		return nil, err
	}
	if len(response.Choices) == 0 || strings.TrimSpace(response.Choices[0].Message.Content) == "" {
		return nil, fmt.Errorf("model gateway returned no chat choice")
	}
	text := strings.TrimSpace(response.Choices[0].Message.Content)
	var raw map[string]any
	_ = json.Unmarshal([]byte(stripCodeFence(text)), &raw)
	responseModel := response.Model
	if responseModel == "" {
		responseModel = model
	}
	return &ChatResponse{Text: text, RawJSON: raw, Model: responseModel, TokensUsed: response.Usage.TotalTokens}, nil
}

func (c *HTTPClient) Embed(ctx context.Context, req EmbeddingRequest) (*EmbeddingResponse, error) {
	if c.EmbeddingAPIKey == "" || c.EmbeddingBaseURL == "" {
		return (&OfflineClient{Model: "offline-demo"}).Embed(ctx, req)
	}
	model := strings.TrimSpace(req.Model)
	if model == "" {
		model = c.EmbeddingModel
	}
	var response struct {
		Data []struct {
			Embedding []float32 `json:"embedding"`
			Index     int       `json:"index"`
		} `json:"data"`
		Model string `json:"model"`
	}
	payload := map[string]any{"model": model, "input": req.Texts}
	if err := c.post(ctx, c.EmbeddingBaseURL+"/embeddings", c.EmbeddingAPIKey, payload, &response); err != nil {
		return nil, err
	}
	if len(response.Data) != len(req.Texts) {
		return nil, fmt.Errorf("embedding gateway returned %d vectors for %d inputs", len(response.Data), len(req.Texts))
	}
	sortEmbeddingData(response.Data)
	vectors := make([][]float32, len(response.Data))
	for i, item := range response.Data {
		if c.EmbeddingDim > 0 && len(item.Embedding) != c.EmbeddingDim {
			return nil, fmt.Errorf("embedding dimension %d does not match configured %d", len(item.Embedding), c.EmbeddingDim)
		}
		vectors[i] = item.Embedding
	}
	responseModel := response.Model
	if responseModel == "" {
		responseModel = model
	}
	return &EmbeddingResponse{Vectors: vectors, Model: responseModel}, nil
}

func (c *HTTPClient) post(ctx context.Context, endpoint, apiKey string, payload any, dst any) error {
	encoded, err := json.Marshal(payload)
	if err != nil {
		return fmt.Errorf("encode gateway request: %w", err)
	}
	request, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(encoded))
	if err != nil {
		return fmt.Errorf("create gateway request: %w", err)
	}
	request.Header.Set("Authorization", "Bearer "+apiKey)
	request.Header.Set("Content-Type", "application/json")
	client := c.Client
	if client == nil {
		client = &http.Client{Timeout: 30 * time.Second}
	}
	response, err := client.Do(request)
	if err != nil {
		return fmt.Errorf("model gateway unavailable: %w", err)
	}
	defer response.Body.Close()
	if response.StatusCode < 200 || response.StatusCode >= 300 {
		_, _ = io.Copy(io.Discard, io.LimitReader(response.Body, 4096))
		return fmt.Errorf("model gateway returned HTTP %d", response.StatusCode)
	}
	decoder := json.NewDecoder(io.LimitReader(response.Body, 20<<20))
	if err := decoder.Decode(dst); err != nil {
		return fmt.Errorf("decode gateway response: %w", err)
	}
	return nil
}

func stripCodeFence(value string) string {
	value = strings.TrimSpace(value)
	if !strings.HasPrefix(value, "```") {
		return value
	}
	lines := strings.Split(value, "\n")
	if len(lines) >= 2 {
		lines = lines[1:]
	}
	if len(lines) > 0 && strings.TrimSpace(lines[len(lines)-1]) == "```" {
		lines = lines[:len(lines)-1]
	}
	return strings.TrimSpace(strings.Join(lines, "\n"))
}

func sortEmbeddingData(data []struct {
	Embedding []float32 `json:"embedding"`
	Index     int       `json:"index"`
}) {
	for i := 1; i < len(data); i++ {
		for j := i; j > 0 && data[j].Index < data[j-1].Index; j-- {
			data[j], data[j-1] = data[j-1], data[j]
		}
	}
}
