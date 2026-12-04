//! RELIC desktop shell (Tauri v2).
//! The web interface in `desktop-dist/` is the same code as the browser build.
//! Native services provided here:
//!   * `http_request`: allow-listed HTTPS requests to RELIC's documented data
//!     providers (native clients are not subject to browser CORS; provider
//!     rate limits are still applied by the front end's per-host spacing).
//!   * `store_*`: durable SQLite key/value store with backups before upgrades.
//!   * `secret_*`: API keys in Windows Credential Manager.
//!   * `save_export`: writes reports to Downloads\RELIC.
mod http;
mod store;

use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    Manager,
};

#[tauri::command]
fn secret_set(name: String, value: String) -> Result<(), String> {
    let entry = keyring::Entry::new("RELIC", &name).map_err(|e| e.to_string())?;
    if value.is_empty() {
        let _ = entry.delete_credential();
        Ok(())
    } else {
        entry.set_password(&value).map_err(|e| e.to_string())
    }
}

#[tauri::command]
fn secret_get(name: String) -> Result<Option<String>, String> {
    let entry = keyring::Entry::new("RELIC", &name).map_err(|e| e.to_string())?;
    match entry.get_password() {
        Ok(p) => Ok(Some(p)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}

#[tauri::command]
fn save_export(app: tauri::AppHandle, filename: String, contents: String) -> Result<String, String> {
    let safe: String = filename
        .chars()
        .map(|c| if c.is_alphanumeric() || " ._-()".contains(c) { c } else { '_' })
        .collect();
    let safe = safe.trim().trim_start_matches('.').to_string();
    if safe.is_empty() {
        return Err("Invalid file name".into());
    }
    let dir = app
        .path()
        .download_dir()
        .map_err(|e| e.to_string())?
        .join("RELIC");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let path = dir.join(safe);
    std::fs::write(&path, contents).map_err(|e| e.to_string())?;
    Ok(path.display().to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let store = store::Store::open(dir.join("relic.sqlite"))?;
            app.manage(store);

            // Keep the window on screen on small displays (first launch or a saved size from a bigger monitor).
            if let Some(w) = app.get_webview_window("main") {
                if let (Ok(Some(m)), Ok(sz)) = (w.current_monitor(), w.outer_size()) {
                    let scale = m.scale_factor();
                    let area = m.size().to_logical::<f64>(scale);
                    let cur = sz.to_logical::<f64>(scale);
                    if cur.width > area.width || cur.height > area.height - 48.0 {
                        let _ = w.set_size(tauri::LogicalSize::new(
                            (area.width * 0.94).max(960.0),
                            ((area.height - 48.0) * 0.94).max(620.0),
                        ));
                        let _ = w.center();
                    }
                }
            }

            let show = MenuItem::with_id(app, "show", "Show RELIC", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Quit RELIC", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show, &quit])?;
            let mut tray = TrayIconBuilder::new()
                .tooltip("RELIC")
                .menu(&menu)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => {
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.unminimize();
                            let _ = w.show();
                            let _ = w.set_focus();
                        }
                    }
                    "quit" => app.exit(0),
                    _ => {}
                });
            if let Some(icon) = app.default_window_icon() {
                tray = tray.icon(icon.clone());
            }
            tray.build(app)?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            http::http_request,
            store::store_read,
            store::store_write,
            store::store_backup,
            store::app_info,
            secret_get,
            secret_set,
            save_export
        ])
        .run(tauri::generate_context!())
        .expect("error while running RELIC");
}
