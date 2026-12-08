package teaching

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/sheepy-yang/CampusClaw_Group/api/internal/auth"
	"github.com/sheepy-yang/CampusClaw_Group/api/internal/store"
)

func TestStudentFeedbackListsScopeAndSanitize(t *testing.T) {
	original := store.Default
	store.Default = store.New()
	t.Cleanup(func() { store.Default = original })
	now := time.Now().UTC()
	for _, c := range []store.ContentRecord{
		{ID: "diag-own", Skill: string(SkillDiagnosis), ClassID: "class-demo", Status: string(StatusPublished),
			Payload: map[string]any{"studentId": "stu-1", "studentVisible": true,
				"diagnosis": map[string]any{"mastery": []any{map[string]any{"kp": "高斯消元", "level": "mixed"}}}},
			CreatedAt: now, UpdatedAt: now},
		{ID: "diag-own-newer", Skill: string(SkillDiagnosis), ClassID: "class-demo", Status: string(StatusPublished),
			Payload:   map[string]any{"studentId": "stu-1", "studentVisible": true},
			CreatedAt: now, UpdatedAt: now.Add(time.Hour)},
		{ID: "diag-own-draft", Skill: string(SkillDiagnosis), ClassID: "class-demo", Status: "pending_confirmation",
			Payload: map[string]any{"studentId": "stu-1"}, CreatedAt: now, UpdatedAt: now},
		{ID: "diag-other", Skill: string(SkillDiagnosis), ClassID: "class-demo", Status: string(StatusPublished),
			Payload: map[string]any{"studentId": "stu-2", "studentVisible": true}, CreatedAt: now, UpdatedAt: now},
		{ID: "diag-other-class", Skill: string(SkillDiagnosis), ClassID: "class-other", Status: string(StatusPublished),
			Payload: map[string]any{"studentId": "stu-1", "studentVisible": true}, CreatedAt: now, UpdatedAt: now},
		{ID: "review-pub", Skill: string(SkillClassReview), ClassID: "class-demo", Status: string(StatusPublished),
			Payload: map[string]any{"anonymousInputs": []string{"private evidence"}, "teacherOnly": true,
				"review": map[string]any{"outline": []string{"共性错因"}, "anonymousInputs": []string{"private evidence"}, "teacherOnly": true}},
			CreatedAt: now, UpdatedAt: now},
		{ID: "review-draft", Skill: string(SkillClassReview), ClassID: "class-demo", Status: "pending_confirmation",
			Payload: map[string]any{"review": map[string]any{"outline": []string{"草稿"}}}, CreatedAt: now, UpdatedAt: now},
	} {
		store.Default.SaveContent(c)
	}

	student := auth.Principal{UserID: "stu-1", ClassID: "class-demo", Role: auth.RoleStudent}
	request := httptest.NewRequest(http.MethodGet, "/api/v1/skills/diagnosis/mine", nil)
	response := httptest.NewRecorder()
	handleStudentDiagnosisList(response, request, student)
	if response.Code != http.StatusOK {
		t.Fatalf("mine status=%d body=%s", response.Code, response.Body)
	}
	var mine []store.ContentRecord
	if err := json.NewDecoder(response.Body).Decode(&mine); err != nil {
		t.Fatal(err)
	}
	if len(mine) != 2 || mine[0].ID != "diag-own-newer" || mine[1].ID != "diag-own" {
		t.Fatalf("mine must contain only own published diagnoses newest first: %#v", mine)
	}

	response = httptest.NewRecorder()
	handleStudentReviewList(response, request, student)
	if response.Code != http.StatusOK {
		t.Fatalf("review list status=%d body=%s", response.Code, response.Body)
	}
	var reviews []store.ContentRecord
	if err := json.NewDecoder(response.Body).Decode(&reviews); err != nil {
		t.Fatal(err)
	}
	if len(reviews) != 1 || reviews[0].ID != "review-pub" {
		t.Fatalf("review list must contain only published reviews: %#v", reviews)
	}
	if _, leaked := reviews[0].Payload["anonymousInputs"]; leaked {
		t.Fatalf("top-level evidence leaked: %#v", reviews[0].Payload)
	}
	review, _ := reviews[0].Payload["review"].(map[string]any)
	if _, leaked := review["anonymousInputs"]; leaked {
		t.Fatalf("nested evidence leaked: %#v", review)
	}
	stored, ok := store.Default.GetContent("review-pub")
	if !ok {
		t.Fatal("stored review missing")
	}
	if _, stripped := stored.Payload["anonymousInputs"]; !stripped {
		t.Fatal("list sanitization mutated the stored record")
	}

	other := auth.Principal{UserID: "stu-2", ClassID: "class-demo", Role: auth.RoleStudent}
	response = httptest.NewRecorder()
	handleStudentDiagnosisList(response, request, other)
	var otherMine []store.ContentRecord
	if err := json.NewDecoder(response.Body).Decode(&otherMine); err != nil {
		t.Fatal(err)
	}
	if len(otherMine) != 1 || otherMine[0].ID != "diag-other" {
		t.Fatalf("other student must see only own diagnosis: %#v", otherMine)
	}

	teacher := auth.Principal{UserID: "teacher", ClassID: "class-demo", Role: auth.RoleTeacher}
	for _, h := range []handlerFunc{handleStudentDiagnosisList, handleStudentReviewList} {
		response = httptest.NewRecorder()
		h(response, request, teacher)
		if response.Code != http.StatusForbidden {
			t.Fatalf("teacher must be forbidden, status=%d", response.Code)
		}
	}
}
