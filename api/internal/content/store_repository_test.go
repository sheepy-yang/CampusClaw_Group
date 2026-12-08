package content

import (
	"context"
	"sync"
	"testing"
	"time"

	"github.com/sheepy-yang/CampusClaw_Group/api/internal/agent"
	"github.com/sheepy-yang/CampusClaw_Group/api/internal/store"
)

func TestStoreRepositorySkillNamesAndConcurrentCreateOrGet(t *testing.T) {
	mem := store.New()
	repo := NewStoreRepository(mem)
	now := time.Now().UTC()

	cases := []struct {
		id        string
		kind      agent.ProductionSkill
		wantSkill string
	}{
		{id: "rec-preview", kind: agent.SkillCourseCards, wantSkill: "preview_sheet"},
		{id: "rec-prop", kind: agent.SkillExercises, wantSkill: "proposition"},
		{id: "rec-lesson", kind: agent.SkillLessonPlan, wantSkill: "lesson_plan"},
	}
	for _, tc := range cases {
		rec := ContentRecord{
			ID: tc.id, ClassID: "class-demo", Kind: tc.kind, Status: StatusPublished,
			CreatedBy: "tea-1", CreatedAt: now, UpdatedAt: now,
			Payload: map[string]any{"title": tc.id},
		}
		if _, _, err := repo.CreateOrGet(context.Background(), rec, "scope:"+tc.id, "hash:"+tc.id); err != nil {
			t.Fatalf("CreateOrGet(%s): %v", tc.id, err)
		}
		stored, ok := mem.GetContent(tc.id)
		if !ok || stored.Skill != tc.wantSkill {
			t.Fatalf("stored skill for %s = %q, want %q", tc.id, stored.Skill, tc.wantSkill)
		}
	}

	const workers = 16
	var wg sync.WaitGroup
	errs := make(chan error, workers)
	ids := make(chan string, workers)
	for i := 0; i < workers; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			rec := ContentRecord{
				ID: store.NewID("concurrent"), ClassID: "class-demo", Kind: agent.SkillCourseCards,
				Status: StatusPendingConfirmation, CreatedBy: "tea-1", CreatedAt: now, UpdatedAt: now,
				Payload: map[string]any{"title": "并发幂等测试"},
			}
			got, _, err := repo.CreateOrGet(context.Background(), rec, "scope:concurrent-key", "hash:same")
			if err != nil {
				errs <- err
				return
			}
			ids <- got.ID
		}(i)
	}
	wg.Wait()
	close(errs)
	close(ids)
	for err := range errs {
		t.Fatalf("concurrent CreateOrGet failed: %v", err)
	}
	var firstID string
	for id := range ids {
		if firstID == "" {
			firstID = id
		} else if id != firstID {
			t.Fatalf("concurrent CreateOrGet returned divergent IDs: %q vs %q", firstID, id)
		}
	}
	if firstID == "" {
		t.Fatal("expected at least one created ID")
	}
}
