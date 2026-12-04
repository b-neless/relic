// Renders the chosen logo to PNG sizes and a multi-size Windows .ico (PNG-in-ICO).
import { createRequire } from 'node:module'; const sharp = createRequire('/opt/npm-tools/node_modules/')('sharp');
import fs from 'node:fs';
const svg = fs.readFileSync('app/assets/logo.svg');
const sizes = [16, 24, 32, 48, 64, 128, 256, 512];
const pngs = {};
for (const s of sizes) { pngs[s] = await sharp(svg, { density: 72 * s / 64 * 4 }).resize(s, s).ensureAlpha().png().toBuffer(); fs.writeFileSync(`app/assets/icons/relic-${s}.png`, pngs[s]); }
const icoSizes = [16, 24, 32, 48, 64, 128, 256];
const header = Buffer.alloc(6); header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(icoSizes.length, 4);
let offset = 6 + 16 * icoSizes.length; const dir = [], data = [];
for (const s of icoSizes) { const b = pngs[s]; const e = Buffer.alloc(16); e.writeUInt8(s === 256 ? 0 : s, 0); e.writeUInt8(s === 256 ? 0 : s, 1); e.writeUInt8(0, 2); e.writeUInt8(0, 3); e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(b.length, 8); e.writeUInt32LE(offset, 12); offset += b.length; dir.push(e); data.push(b); }
fs.writeFileSync('app/assets/icons/relic.ico', Buffer.concat([header, ...dir, ...data]));
// Concept board for the design record.
const concepts = ['a-arch-compass', 'b-broken-column', 'c-keyhole-rose'];
const tiles = await Promise.all(concepts.map((c) => sharp(fs.readFileSync(`app/assets/logo-concepts/${c}.svg`), { density: 600 }).resize(220, 220).png().toBuffer()));
await sharp({ create: { width: 760, height: 260, channels: 4, background: '#1B211C' } }).composite(tiles.map((t, i) => ({ input: t, left: 20 + i * 250, top: 20 }))).png().toFile('docs/logo-concepts.png');
console.log('icons written', fs.readdirSync('app/assets/icons').join(' '));
