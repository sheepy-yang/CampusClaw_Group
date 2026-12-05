package store

import (
	"context"
	"database/sql"
	"fmt"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/go-sql-driver/mysql"
)

func TestMySQLSchemaAndIndexedList(t *testing.T) {
	dsn := os.Getenv("TEST_MYSQL_SCHEMA_DSN")
	if dsn == "" {
		t.Skip("TEST_MYSQL_SCHEMA_DSN is not set")
	}
	config, err := mysql.ParseDSN(dsn)
	if err != nil || config.DBName != "campusclaw_schema_test" {
		t.Fatal("schema check requires the dedicated campusclaw_schema_test database")
	}
	db, err := sql.Open("mysql", dsn)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = db.Close() })
	for _, table := range []string{"app_document_indexes", "app_documents", "app_idempotency", "app_completed_jobs"} {
		if _, err := db.Exec("DROP TABLE IF EXISTS " + table); err != nil {
			t.Fatal(err)
		}
	}
	for i := 0; i < 2; i++ {
		p := &SQLPersistence{db: db}
		if err := p.ensure(context.Background()); err != nil {
			t.Fatalf("initialization %d: %v", i+1, err)
		}
	}
	for _, key := range []struct{ table, index string }{
		{"app_documents", "PRIMARY"}, {"app_document_indexes", "PRIMARY"},
		{"app_document_indexes", "idx_document"}, {"app_idempotency", "PRIMARY"},
		{"app_completed_jobs", "PRIMARY"},
	} {
		var count int
		if err := db.QueryRow(`SELECT COUNT(*) FROM information_schema.statistics
			WHERE table_schema=DATABASE() AND table_name=? AND index_name=?`, key.table, key.index).Scan(&count); err != nil || count == 0 {
			t.Fatalf("missing index %s.%s: count=%d err=%v", key.table, key.index, count, err)
		}
	}
	p := &SQLPersistence{db: db}
	for i := 0; i < 500; i++ {
		if err := p.save("schema_check", fmt.Sprintf("item-%04d", i), map[string]int{"number": i}, "class-a"); err != nil {
			t.Fatal(err)
		}
	}
	const query = `SELECT d.payload FROM app_documents d
		JOIN app_document_indexes i ON i.kind=d.kind AND i.id=d.id
		WHERE i.kind=? AND i.index_key=? ORDER BY d.updated_at DESC`
	rows, err := db.Query("EXPLAIN "+query, "schema_check", "class-a")
	if err != nil {
		t.Fatal(err)
	}
	columns, err := rows.Columns()
	if err != nil {
		t.Fatal(err)
	}
	indexed := false
	for rows.Next() {
		values := make([]sql.NullString, len(columns))
		args := make([]any, len(columns))
		for i := range values {
			args[i] = &values[i]
		}
		if err := rows.Scan(args...); err != nil {
			t.Fatal(err)
		}
		plan := map[string]string{}
		for i, name := range columns {
			plan[strings.ToLower(name)] = values[i].String
		}
		if plan["table"] == "i" && plan["key"] != "" && plan["type"] != "ALL" {
			indexed = true
		}
		t.Logf("EXPLAIN table=%s access=%s key=%s", plan["table"], plan["type"], plan["key"])
	}
	if err := rows.Err(); err != nil {
		t.Fatal(err)
	}
	_ = rows.Close()
	if !indexed {
		t.Fatal("index table uses no index for scoped list")
	}
	started := time.Now()
	items, err := p.list("schema_check", "class-a", func() any { return &map[string]int{} })
	if err != nil || len(items) != 500 {
		t.Fatalf("list count=%d err=%v", len(items), err)
	}
	t.Logf("indexed list of %d documents took %s", len(items), time.Since(started))
}
