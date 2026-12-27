/**
 * Builds the home-screen web app into docs/, ready for GitHub Pages (Settings > Pages > main, /docs).
 * The path must match the repository name:  WEB_PATH=/ramay npm run web:build
 */
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const base = process.env.WEB_PATH ?? '/ramay', out = 'docs';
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

let html = readFileSync(join(out, 'index.html'), 'utf8');
html = html.replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">')
  .replace('</head>', `<link rel="manifest" href="${base}/manifest.webmanifest"><link rel="apple-touch-icon" href="${base}/apple-touch-icon.png"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="default"><meta name="apple-mobile-web-app-title" content="Ramay"><meta name="theme-color" content="#F4F9F1"><meta name="robots" content="noindex"><style>html,body{background:#FCFDFB;overscroll-behavior:none}#root{max-width:520px;margin:0 auto;position:relative;overflow:hidden}</style></head>`)
  .replace('</body>', `<script>if('serviceWorker' in navigator)addEventListener('load',function(){navigator.serviceWorker.register('${base}/sw.js').catch(function(){})});if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){})</script></body>`);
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
