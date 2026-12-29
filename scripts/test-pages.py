"""Verify the generated publication without a browser or network access."""
import json
import os
import re
import struct
from html import escape as e
from pathlib import Path
from xml.etree import ElementTree
from unittest.mock import patch
from publish import site_url, route

root = Path(__file__).resolve().parents[1]
out = root / 'dist'
data = json.loads((out / 'atlas.json').read_text(encoding='utf-8'))
home = site_url(data['repository'])
entries = data['entries']
pages = {route(n): n for n in entries}
locations = [tag.text for tag in ElementTree.parse(out / 'sitemap.xml').iterfind('.//{*}loc')]
expected = {home, home + 'entries/'} | {home + path for path in pages}
assert len(locations) == len(expected) and set(locations) == expected
assert (out / 'robots.txt').read_text().endswith(f'Sitemap: {home}sitemap.xml\n')
image = (out / 'share.png').read_bytes()
assert image[:8] == b'\x89PNG\r\n\x1a\n' and struct.unpack('>II', image[16:24]) == (1280, 640)
assert len(image) < 1000000

directory = (out / 'entries/index.html').read_text(encoding='utf-8')
titles = set()
for url in locations:
    path = url[len(home):]
    html = (out / path / 'index.html').read_text(encoding='utf-8')
    assert f'<link rel="canonical" href="{e(url)}">' in html
    assert f'<meta property="og:url" content="{e(url)}">' in html
    assert f'<meta property="og:image" content="{e(home)}share.png">' in html
    assert html.count('<h1>') == 1, path
    title = re.search(r'<title>(.*?)</title>', html).group(1)
    assert title and title not in titles, title
    titles.add(title)
    schema = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', html).group(1))
    assert schema['url'] == url and schema['description']
    if path not in pages:
        continue
    n = pages[path]
    assert f'href="{path}"' in directory and '<base href="../../">' in html, path
    assert schema['headline'] == n['title'] and schema['description'] == n['summary']
    assert schema['citation'] == [c['url'] for c in n['citations']]
    for c in n['citations']:
        assert html.count(f'href="{e(c["url"])}"') == 1, (path, c)
    for section in n['sections']:
        assert e(section['body']) in html, path

with patch.dict(os.environ, {'ATLAS_URL': ''}):
    assert site_url('Example/Notes') == 'https://example.github.io/Notes/'
    assert site_url('Example/example.github.io') == 'https://example.github.io/'
with patch.dict(os.environ, {'ATLAS_URL': 'https://example.org/models'}):
    assert site_url('Example/Notes') == 'https://example.org/models/'

for name in ('README.md', 'CONTRIBUTING.md', 'docs/reading-guide.md'):
    doc = root / name
    for link in re.findall(r'\]\(([^)]+)\)', doc.read_text(encoding='utf-8')):
        target = link.split('#')[0]
        if target.startswith('https://chenxuh-autobot.github.io/llm-atlas/'):
            assert (out / target.split('/llm-atlas/')[1] / 'index.html').exists(), link
        elif not target.startswith(('https://', 'http://localhost:')):
            assert (doc.parent / target).exists(), (name, target)
print(f'Checked {len(locations)} pages, citations, sitemap, share metadata, fork URLs and documentation links.')

figures = set()
for n in entries:
    assert ('guide' in n) == (n['track'] == 'LLM'), n['id']
    if 'guide' not in n:
        continue
    g = n['guide']
    page = (out / route(n) / 'index.html').read_text(encoding='utf-8')
    path = f'figures/{n["id"]}.svg'
    assert page.count(f'src="{path}"') == 1 and f'href="{path}"' in page
    assert all(e(g[field]) in page for field in ('lead', 'detail', 'reading', 'limit'))
    assert (root / g['path']).is_file()
    assert not re.search('[<>_^]', re.sub(r'</?(sub|sup)>', '', g['math'])), n['id']
    svg = ElementTree.parse(out / path).getroot()
    assert svg.attrib['viewBox'] == f'0 0 760 {g["height"]}'
    assert svg.find('{*}title').text == g['heading']
    assert svg.find('{*}desc').text == g['reading']
    assert len(svg.findall('{*}text')) >= 5
    assert g['heading'] not in figures
    figures.add(g['heading'])
    t = g['trace']
    path = f'figures/{n["id"]}-trace.svg'
    assert page.count(f'src="{path}"') == 1 and f'href="{path}"' in page
    assert all(e(t[field]) in page for field in ('question', 'result', 'explain'))
    svg = ElementTree.parse(out / path).getroot()
    assert svg.attrib['viewBox'] == f'0 0 640 {t["height"]}'
    assert svg.find('{*}title').text == t['question']
    assert svg.find('{*}desc').text.endswith(t['result'])
    assert t['question'] not in figures
    figures.add(t['question'])
    for label in svg.findall('{*}text'):
        assert not re.search(r'![0-5]', ''.join(label.itertext())), path
        assert float(label.attrib['font-size']) >= 15, path
        assert 0 < float(label.attrib['x']) < 640
        assert 0 < float(label.attrib['y']) < t['height']
print(f'Checked {len(figures)} LLM guide illustrations and captions.')
