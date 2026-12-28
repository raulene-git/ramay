"""Turns the web export into a folder that works from any address: python3 scripts/preview.py dist-web preview"""
import sys, re, shutil, pathlib, base64, mimetypes
src, out = map(pathlib.Path, sys.argv[1:3])
shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
js = sorted((src / '_expo/static/js/web').glob('*.js'), key=lambda p: -p.stat().st_size)
html = (src / 'index.html').read_text()
js.sort(key=lambda p: p.name not in html)                 # the page names the main script; the rest load when needed
main = js[0].read_text()
for f in (src / 'assets').rglob('*'):
    if f.is_file():
        old = '/' + f.relative_to(src).as_posix()
        # Fonts and small images travel inside the script, so there are only four files to publish.
        kind = 'font/ttf' if f.suffix == '.ttf' else mimetypes.guess_type(f.name)[0]
        if old in main: main = main.replace(old, f'data:{kind};base64,' + base64.b64encode(f.read_bytes()).decode())
for j in js[1:]:
    new = {'catalogue': 'foods.js'}.get(j.name.split('-')[0], 'camera.js')
    shutil.copy(j, out / new); main = main.replace('/_expo/static/js/web/' + j.name, './' + new)
(out / 'app.js').write_text(main)
print([p.as_posix() for p in out.rglob('*') if p.is_file()], [j.name for j in js], html[:1400])
