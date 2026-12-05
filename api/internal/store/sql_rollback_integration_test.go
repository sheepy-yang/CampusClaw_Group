package store

import (
	"context"
	"database/sql"
	"os"
	"strings"
	"testing"

	"github.com/go-sql-driver/mysql"
)

func TestMySQLDocumentIndexRollback(t *testing.T) {
	dsn := os.Getenv("TEST_MYSQL_DSN")
	if dsn == "" {
		t.Skip("TEST_MYSQL_DSN is not set")
	}
	config, err := mysql.ParseDSN(dsn)
	if err != nil || !strings.HasSuffix(config.DBName, "_test") {
		t.Fatal("rollback test requires an isolated database with a _test suffix")
	}
	db, err := sql.Open("mysql", dsn)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = db.Close() })
	persistence := &SQLPersistence{db: db}
	if err := persistence.ensure(context.Background()); err != nil {
		t.Fatal(err)
	}
	const kind, id = "rollback_test", "rollback-test-document"
	const trigger = "trg_rollback_test_index_failure"
	if _, err := db.Exec("DROP TRIGGER IF EXISTS " + trigger); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		_, _ = db.Exec("DROP TRIGGER IF EXISTS " + trigger)
		_, _ = db.Exec("DELETE FROM app_document_indexes WHERE kind=? AND id=?", kind, id)
		_, _ = db.Exec("DELETE FROM app_documents WHERE kind=? AND id=?", kind, id)
	})
	if err := persistence.save(kind, id, map[string]string{"version": "old"}, "old-index"); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`CREATE TRIGGER ` + trigger + ` BEFORE INSERT ON app_document_indexes
		FOR EACH ROW BEGIN IF NEW.kind='rollback_test' AND NEW.index_key='new-index'
		THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='controlled rollback test failure'; END IF; END`); err != nil {
		t.Fatal(err)
	}
	if err := persistence.save(kind, id, map[string]string{"version": "new"}, "new-index"); err == nil {
		t.Fatal("expected controlled index insertion failure")
	}
	check := func(wantVersion, wantIndex, absentIndex string) {
		t.Helper()
		var document map[string]string
		if err := persistence.load(kind, id, &document); err != nil || document["version"] != wantVersion {
			t.Fatalf("document version=%q err=%v, want %q", document["version"], err, wantVersion)
		}
		var count int
		if err := db.QueryRow("SELECT COUNT(*) FROM app_document_indexes WHERE kind=? AND id=? AND index_key=?", kind, id, wantIndex).Scan(&count); err != nil || count != 1 {
			t.Fatalf("wanted index count=%d err=%v", count, err)
		}
		if err := db.QueryRow("SELECT COUNT(*) FROM app_document_indexes WHERE kind=? AND id=? AND index_key=?", kind, id, absentIndex).Scan(&count); err != nil || count != 0 {
			t.Fatalf("unexpected index count=%d err=%v", count, err)
		}
	}
	check("old", "old-index", "new-index")
	if _, err := db.Exec("DROP TRIGGER " + trigger); err != nil {
		t.Fatal(err)
	}
	if err := persistence.save(kind, id, map[string]string{"version": "new"}, "new-index"); err != nil {
		t.Fatal(err)
	}
	check("new", "new-index", "old-index")
}
