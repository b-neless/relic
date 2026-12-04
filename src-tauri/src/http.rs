//! Allow-listed HTTPS client for RELIC's documented data providers.
use serde::{Deserialize, Serialize};
use std::time::Duration;

/// Same hosts as the browser build's Content-Security-Policy connect-src.
const ALLOWED: &[&str] = &[
    "api.postcodes.io",
    "nominatim.openstreetmap.org",
    "overpass-api.de",
    "query.wikidata.org",
    "www.wikidata.org",
    "commons.wikimedia.org",
    "en.wikipedia.org",
    "services-eu1.arcgis.com",
    "services2.arcgis.com",
    "inspire.hes.scot",
    "datamap.gov.wales",
    "www.planning.data.gov.uk",
    "api.gdeltproject.org",
    "api.open-meteo.com",
    "router.project-osrm.org",
];

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HttpReq {
    method: String,
    url: String,
    headers: Option<Vec<(String, String)>>,
    body: Option<String>,
    timeout_ms: Option<u64>,
}

#[derive(Serialize)]
pub struct HttpRes {
    status: u16,
    body: String,
}

#[tauri::command]
pub async fn http_request(req: HttpReq) -> Result<HttpRes, String> {
    let url = reqwest::Url::parse(&req.url).map_err(|e| format!("bad url: {e}"))?;
    let host = url.host_str().unwrap_or("").to_string();
    // The only plain-HTTP destination: an optional local model (Ollama) on this computer.
    let local_model = url.scheme() == "http" && host == "127.0.0.1" && url.port() == Some(11434);
    if url.scheme() != "https" && !local_model {
        return Err("blocked: only HTTPS is allowed".into());
    }
    if !local_model && !ALLOWED.contains(&host.as_str()) {
        return Err(format!("blocked: {host} is not on RELIC's source allow-list"));
    }
    let client = reqwest::Client::builder()
        .user_agent(concat!(
            "RELIC/",
            env!("CARGO_PKG_VERSION"),
            " (UK heritage research desktop app; https://github.com/b-neless/relic)"
        ))
        .timeout(Duration::from_millis(req.timeout_ms.unwrap_or(30_000)))
        .build()
        .map_err(|e| e.to_string())?;
    let mut rb = if req.method.eq_ignore_ascii_case("POST") {
        client.post(url)
    } else {
        client.get(url)
    };
    if let Some(headers) = req.headers {
        for (k, v) in headers {
            if k.eq_ignore_ascii_case("content-type") || k.eq_ignore_ascii_case("accept") {
                rb = rb.header(k, v);
            }
        }
    }
    if let Some(b) = req.body {
        rb = rb.body(b);
    }
    let res = rb.send().await.map_err(|e| {
        if e.is_timeout() {
            "timeout".to_string()
        } else {
            format!("network: {e}")
        }
    })?;
    let status = res.status().as_u16();
    let body = res.text().await.map_err(|e| format!("network: {e}"))?;
    Ok(HttpRes { status, body })
}
