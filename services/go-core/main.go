package main

import (
  "context"
  "encoding/json"
  "log"
  "net/http"
  "os"
  "time"

  "database/sql"
  _ "github.com/jackc/pgx/v5/stdlib"
)

func main() {
  mux := http.NewServeMux()
  mux.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) {
    writeJSON(w, http.StatusOK, map[string]any{"ok": true, "service": "galaxy-go-core", "version": "2.3"})
  })
  mux.HandleFunc("GET /ready", func(w http.ResponseWriter, r *http.Request) {
    dsn := os.Getenv("DATABASE_URL")
    if dsn == "" { writeJSON(w, http.StatusServiceUnavailable, map[string]any{"ok": false, "database": "DATABASE_URL is not configured"}); return }
    ctx, cancel := context.WithTimeout(r.Context(), 3*time.Second); defer cancel()
    db, err := sql.Open("pgx", dsn); if err != nil { writeJSON(w, 503, map[string]any{"ok":false,"database":"unavailable"}); return }; defer db.Close()
    if err = db.PingContext(ctx); err != nil { writeJSON(w, 503, map[string]any{"ok":false,"database":"unavailable"}); return }
    writeJSON(w, 200, map[string]any{"ok":true,"database":"postgresql"})
  })
  addr := ":" + env("PORT", "8080")
  log.Printf("Galaxy Go Core listening on %s", addr)
  log.Fatal(http.ListenAndServe(addr, mux))
}
func writeJSON(w http.ResponseWriter, status int, v any) { w.Header().Set("Content-Type", "application/json"); w.WriteHeader(status); _ = json.NewEncoder(w).Encode(v) }
func env(key, fallback string) string { if v := os.Getenv(key); v != "" { return v }; return fallback }
