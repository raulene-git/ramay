/**
 * Builds the home-screen web app into docs/, ready for GitHub Pages (Settings > Pages > main, /docs).
 * The path must match the repository name:  WEB_PATH=/ramay npm run web:build
 */
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

/** Use WEB_PATH=/ when the app has an address of its own. */
const base = (process.env.WEB_PATH ?? '/ramay').replace(/\/+$/, ''), out = 'docs';
rmSync(out, { recursive: true, force: true });
execSync(`npx expo export --platform web --output-dir ${out}`, { stdio: 'inherit', env: { ...process.env, WEB_PATH: base } });
writeFileSync(join(out, '.nojekyll'), '');                                  // GitHub Pages skips folders starting with _ without this
cpSync('assets/web', out, { recursive: true });
rmSync(join(out, 'metadata.json'), { force: true });

writeFileSync(join(out, 'manifest.webmanifest'), JSON.stringify({
  name: 'Ramay', short_name: 'Ramay', description: 'Calorie tracker and budget food shop planner', id: base + '/', start_url: base + '/', scope: base + '/', display: 'standalone',
  orientation: 'portrait', background_color: '#FCFDFB', theme_color: '#F4F9F1',
  icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
}, null, 1));

/* The barcode reader's engine normally downloads from a public CDN at run time. Ship our own copy instead. */
const zx = 'node_modules/zxing-wasm', zv = JSON.parse(readFileSync(join(zx, 'package.json'), 'utf8')).version, js = join(out, '_expo/static/js/web');
cpSync(join(zx, 'dist/reader/zxing_reader.wasm'), join(out, 'zxing/zxing_reader.wasm'), { recursive: true });
let swapped = 0;
for (const f of readdirSync(js)) { const p = join(js, f), src = readFileSync(p, 'utf8'), fixed = src.replaceAll('https://fastly.jsdelivr.net/npm/zxing-wasm@' + zv + '/dist/${r[1]}/', base + '/zxing/'); if (fixed !== src) { swapped++; writeFileSync(p, fixed); } }
if (!swapped) throw new Error('Barcode engine address not found. Check the camera library after updating it.');

/* Start-up script in its own file, so the security policy can refuse every inline script. */
writeFileSync(join(out, 'boot.js'), `if (self !== top) { document.documentElement.innerHTML = ''; throw new Error('Ramay does not run inside other pages'); }
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('${base}/sw.js').catch(() => {}));
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
`);
/** Only our own code runs, and data can only go to Open Food Facts and, for photo reading, Anthropic. */
const CSP = ["default-src 'none'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self'", "media-src 'self' blob:", "manifest-src 'self'", "worker-src 'self'",
  "connect-src 'self' blob: https://search.openfoodfacts.org https://world.openfoodfacts.org https://api.anthropic.com", "base-uri 'none'", "form-action 'none'", "object-src 'none'", 'upgrade-insecure-requests'].join('; ');

let html = readFileSync(join(out, 'index.html'), 'utf8');
html = html.replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">')
  .replace('</head>', `<link rel="manifest" href="${base}/manifest.webmanifest"><link rel="apple-touch-icon" href="${base}/apple-touch-icon.png"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="default"><meta name="apple-mobile-web-app-title" content="Ramay"><meta name="theme-color" content="#F4F9F1"><meta name="robots" content="noindex"><style>html,body{background:#FCFDFB;overscroll-behavior:none}#root{max-width:520px;margin:0 auto;position:relative;overflow:hidden}</style></head>`)
  .replace(/(<meta charset[^>]*>)/, `$1<meta http-equiv="Content-Security-Policy" content="${CSP}"><meta name="referrer" content="no-referrer"><script src="${base}/boot.js"></script>`);
if (/<script(?![^>]*\ssrc=)/.test(html)) throw new Error('Inline script found: the security policy would block it.');
writeFileSync(join(out, 'index.html'), html);

const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(out).map(p => p.slice(out.length)).filter(p => !/nojekyll|sw\.js|index\.html$/.test(p) && !/\/assets\/node_modules\/@react-navigation/.test(p));
const version = createHash('sha256').update(files.join() + html).digest('hex').slice(0, 12);
writeFileSync(join(out, 'sw.js'), `/* Keeps the app working with no signal. A new build gets a new version, so updates arrive on the next open. */
const V='ramay-${version}',B='${base}',FILES=${JSON.stringify(['/', ...files])}.map(f=>B+f);
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)))});
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ramay-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(B+'/'))return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(V).then(x=>x.put(B+'/',c)))}return r}).catch(()=>caches.match(B+'/')));return}
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
`);
console.log('Built', out, 'for', base, 'version', version);
