//! Durable local store (SQLite). Keys mirror the browser build's localStorage keys.
use rusqlite::{params, Connection, OptionalExtension};
use serde::Serialize;
use std::path::PathBuf;
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};

pub struct Store {
    conn: Mutex<Connection>,
    path: PathBuf,
}

impl Store {
    pub fn open(path: PathBuf) -> rusqlite::Result<Self> {
        let conn = Connection::open(&path)?;
        conn.execute_batch(
            "PRAGMA journal_mode=WAL;
             CREATE TABLE IF NOT EXISTS kv (
               key TEXT PRIMARY KEY,
               value TEXT NOT NULL,
               updated_at TEXT NOT NULL DEFAULT (datetime('now'))
             );
             CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
             INSERT OR IGNORE INTO meta(key, value) VALUES ('schema', '1');",
        )?;
        Ok(Self { conn: Mutex::new(conn), path })
    }
}

#[tauri::command]
pub fn store_read(state: tauri::State<Store>, key: String) -> Result<Option<String>, String> {
    let c = state.conn.lock().map_err(|e| e.to_string())?;
    c.query_row("SELECT value FROM kv WHERE key = ?1", params![key], |r| r.get(0))
        .optional()
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn store_write(state: tauri::State<Store>, key: String, value: String) -> Result<(), String> {
    let c = state.conn.lock().map_err(|e| e.to_string())?;
    c.execute(
        "INSERT INTO kv(key, value, updated_at) VALUES (?1, ?2, datetime('now'))
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
        params![key, value],
    )
    .map(|_| ())
    .map_err(|e| e.to_string())
}

/// Copies the whole database next to itself (used before imports and upgrades).
#[tauri::command]
pub fn store_backup(state: tauri::State<Store>) -> Result<String, String> {
    let c = state.conn.lock().map_err(|e| e.to_string())?;
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let dest = state.path.with_file_name(format!("relic-backup-{secs}.sqlite"));
    let dest_str = dest.display().to_string().replace('\'', "''");
    c.execute_batch(&format!("VACUUM INTO '{dest_str}'"))
        .map_err(|e| e.to_string())?;
    Ok(dest.display().to_string())
}

#[derive(Serialize)]
pub struct AppInfo {
    version: String,
    database: String,
    sqlite: String,
}

#[tauri::command]
pub fn app_info(state: tauri::State<Store>) -> Result<AppInfo, String> {
    Ok(AppInfo {
        version: env!("CARGO_PKG_VERSION").to_string(),
        database: state.path.display().to_string(),
        sqlite: rusqlite::version().to_string(),
    })
}
