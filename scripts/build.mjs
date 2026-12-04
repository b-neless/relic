// Builds dist/RELIC.html: one self-contained file (styles, scripts and icon inlined).
// MapLibre GL JS still loads from jsDelivr at a pinned version; map tiles and data are live.
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = path.join(root, 'app');
let html = fs.readFileSync(path.join(app, 'index.html'), 'utf8');
html = html.replace('<link rel="stylesheet" href="styles/relic.css">', () => '<style>\n' + fs.readFileSync(path.join(app, 'styles/relic.css'), 'utf8') + '\n</style>');
html = html.replace(/<script src="(src\/[^"]+)"><\/script>/g, (m, src) => {
  const code = fs.readFileSync(path.join(app, src), 'utf8').replace(/<\/script/gi, '<\\/script');
  return '<script>/* ' + src + ' */\n' + code + '\n</script>';
});
const icon = fs.readFileSync(path.join(app, 'assets/icons/relic-32.png')).toString('base64');
html = html.replace('href="assets/icons/relic-32.png"', 'href="data:image/png;base64,' + icon + '"');
const stamp = new Date().toISOString();
html = html.replace("RELIC.VERSION = '0.1.0';", "RELIC.VERSION = '0.1.0'; RELIC.BUILD = '" + stamp + "';");
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'RELIC.html'), html);
console.log('dist/RELIC.html', (html.length / 1024).toFixed(1) + ' KB', stamp);
