#!/usr/bin/env python3
"""Put the page, the fonts, the 3D library and the scripts in src/ into one file: ../index.html"""
import base64, pathlib, sys
here = pathlib.Path(__file__).parent
src = here / 'src'
fonts = ''
for family, weight, name in [('Oswald', 600, 'oswald-latin-600-normal'), ('Source Sans 3', 400, 'source-sans-3-latin-400-normal'), ('Source Sans 3', 600, 'source-sans-3-latin-600-normal'), ('Source Sans 3', 700, 'source-sans-3-latin-700-normal')]:
    data = base64.b64encode((here / 'vendor' / 'fonts' / (name + '.woff2')).read_bytes()).decode()
    fonts += f'@font-face{{font-family:"{family}";font-weight:{weight};font-style:normal;font-display:swap;src:url(data:font/woff2;base64,{data}) format("woff2")}}\n'
page = (src / 'page.html').read_text()
# The Arkansas Tech Design System: written into the page, or linked when the page sits next to a copy of it (--ds FOLDER)
ds = sys.argv[sys.argv.index('--ds') + 1] if '--ds' in sys.argv else ''
if ds:
    page = page.replace('<!--DS-->', f'<link rel="stylesheet" href="{ds}/colors_and_type.css">').replace('src="LOGO"', f'src="{ds}/assets/logo-horizontal.webp"')
else:
    page = '\n'.join(line for line in page.splitlines() if 'name="claude:search"' not in line) + '\n'
    tokens = '\n'.join(line for line in (src / 'ds' / 'colors_and_type.css').read_text().splitlines() if not line.startswith('@import'))
    logo = base64.b64encode((src / 'ds' / 'logo-horizontal.webp').read_bytes()).decode()
    page = page.replace('<!--DS-->', '<style>\n' + tokens + '\n</style>').replace('src="LOGO"', f'src="data:image/webp;base64,{logo}"')
scripts = '\n'.join((src / f).read_text() for f in ['model.js', 'textures.js', 'plant.js', 'layer.js', 'inside.js', 'cells.js', 'stage.js', 'app.js'])
three = (here / 'vendor' / 'three.custom.min.js').read_text()
assert '</script' not in scripts and '</script' not in three
for mark, text in (('/*FONTS*/', fonts), ('/*THREE*/', three), ('/*SCRIPTS*/', scripts)):
    assert page.count(mark) == 1, mark
    page = page.replace(mark, text)
args = [a for i, a in enumerate(sys.argv[1:], 1) if a != '--ds' and sys.argv[i - 1] != '--ds']
out = pathlib.Path(args[0]) if args else here.parent / 'index.html'
out.write_text(page)
print(out, round(len(page.encode()) / 1024), 'KB')
