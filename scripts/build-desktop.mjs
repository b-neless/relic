// Builds desktop-dist/ for the Tauri app from dist/RELIC.html:
//  - MapLibre GL JS is vendored locally (no CDN at runtime),
//  - the Content-Security-Policy allows Tauri IPC and no CDN; data requests go through the native client.
// Usage: node scripts/build-desktop.mjs <path-to-maplibre-dist-folder>
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const vendorSrc = process.argv[2];
let html = fs.readFileSync(path.join(root, 'dist', 'RELIC.html'), 'utf8');
const out = path.join(root, 'desktop-dist');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'vendor'), { recursive: true });
if (vendorSrc && fs.existsSync(path.join(vendorSrc, 'maplibre-gl.js'))) {
  fs.copyFileSync(path.join(vendorSrc, 'maplibre-gl.js'), path.join(out, 'vendor', 'maplibre-gl.js'));
  fs.copyFileSync(path.join(vendorSrc, 'maplibre-gl.css'), path.join(out, 'vendor', 'maplibre-gl.css'));
  html = html.replace('https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.css', 'vendor/maplibre-gl.css')
             .replace('https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.js', 'vendor/maplibre-gl.js');
  console.log('MapLibre vendored from', vendorSrc);
} else {
  console.warn('WARNING: MapLibre not vendored (no path given); the desktop build will load it from jsDelivr.');
}
const vendored = !html.includes('cdn.jsdelivr.net');
const csp = "default-src 'self' ipc: http://ipc.localhost; script-src 'self' 'unsafe-inline'" + (vendored ? '' : ' https://cdn.jsdelivr.net') +
  "; style-src 'self' 'unsafe-inline'" + (vendored ? '' : ' https://cdn.jsdelivr.net') +
  "; img-src 'self' data: blob: https://upload.wikimedia.org https://thumb.wikimedia.org https://tile.openstreetmap.org https://api.maptiler.com; font-src 'self' data:; worker-src blob:; child-src blob:" +
  "; connect-src ipc: http://ipc.localhost https://tiles.openfreemap.org https://api.maptiler.com https://tile.openstreetmap.org";
html = html.replace(/<meta http-equiv="Content-Security-Policy" content="[^"]*">/, '<meta http-equiv="Content-Security-Policy" content="' + csp + '">');
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('desktop-dist/index.html', (html.length / 1024).toFixed(1) + ' KB', vendored ? '(MapLibre local)' : '(MapLibre CDN)');
