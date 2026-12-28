"""Searchable HTML pages and metadata for the same entries used by the map."""
import json
import os
from collections import defaultdict
from html import escape as e
from urllib.parse import urlsplit
from guides import guide_html


def site_url(repo):
    owner, name = repo.split('/')
    host = owner.lower() + '.github.io'
    base = 'https://' + host + ('/' if name.lower() == host else '/' + name + '/')
    url = os.environ.get('ATLAS_URL') or base
    parsed = urlsplit(url)
    if parsed.scheme != 'https' or not parsed.hostname or parsed.query or parsed.fragment:
        raise ValueError("ATLAS_URL must be an absolute HTTPS URL without a query or fragment")
    return url.rstrip('/') + '/'


def route(n):
    return n['track'].lower() + '/' + n['id'] + '/'


def head(title, summary, url, home, schema, base):
    image = home + 'share.png'
    kind = 'article' if schema['@type'] == 'TechArticle' else 'website'
    data = json.dumps({'@context': 'https://schema.org', **schema, 'url': url, 'image': image,
                       'description': summary, 'inLanguage': 'en'}, ensure_ascii=False)
    return f"""<base href="{base}">
  <title>{e(title)}</title>
  <meta name="description" content="{e(summary)}">
  <link rel="canonical" href="{e(url)}">
  <link rel="sitemap" type="application/xml" href="sitemap.xml">
  <meta property="og:type" content="{kind}">
  <meta property="og:site_name" content="Model Atlas">
  <meta property="og:url" content="{e(url)}">
  <meta property="og:title" content="{e(title)}">
  <meta property="og:description" content="{e(summary)}">
  <meta property="og:image" content="{e(image)}">
  <meta property="og:image:width" content="1280">
  <meta property="og:image:height" content="640">
  <meta property="og:image:alt" content="Model Atlas diagrams for language, vision, action, world models and agents">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">{data.replace('<', chr(92) + 'u003c')}</script>"""


def link(n):
    return f'<a class="textlink" href="{route(n)}">{e(n["title"])}</a>'


def article(n, by_id, following):
    """Keep the full reading text accessible without the interactive application."""
    parts = [f'<div class="breadcrumb"><a href="./">Model Atlas</a> / {n["track"]}</div>',
             '<div class="detail-layout"><article><header class="article-head">',
             f'<div class="date">{n["date"]}</div><h1>{e(n["title"])}</h1>',
             f'<p class="subtitle">{e(n["subtitle"])}</p><p class="lede">{e(n["summary"])}</p></header>']
    parts.append(guide_html(n))
    for s in n['sections']:
        formula = f'<pre class="formula">{e(s["formula"])}</pre>' if s.get('formula') else ''
        parts.append(f'<section class="body-section"><h2>{e(s["heading"])}</h2><p>{e(s["body"])}</p>{formula}</section>')
    parts.append('<section class="bibliography"><h2>Papers and Reading Guide</h2>')
    for c in n['citations']:
        notes = ''.join(f'<p class="locator">{e(note)}</p>' for note in c['notes'])
        parts.append(f'<div class="paper-item"><a class="paper-title" href="{e(c["url"])}">{e(c["title"])}</a>{notes}</div>')
    parts.append('</section></article><aside class="aside"><section class="side-card"><h2>Reading Path</h2>')
    for title, items in [('Prerequisites', [by_id[i] for i in n['prereqs']]), ('Read Next', following)]:
        if items:
            parts.append(f'<h3>{title}</h3>' + ''.join(map(link, items)))
    return ''.join(parts) + '</section></aside></div>'


def publish(out, data):
    home = site_url(data['repository'])
    entries = data['entries']
    by_id = {n['id']: n for n in entries}
    following = defaultdict(list)
    groups = defaultdict(list)
    for n in entries:
        groups[n['track']].append(n)
        for key in n['prereqs']:
            following[key].append(n)
    template = (out / 'index.html').read_text(encoding='utf-8')
    template = template.replace('https://github.com/chenxuh-autobot/llm-atlas', 'https://github.com/' + e(data['repository']))
    locations = []

    def write(path, metadata, body, key=''):
        page = template.replace('<!-- metadata -->', metadata).replace('<!-- content -->', body)
        if key:
            page = page.replace('<body>', f'<body data-entry="{key}">')
        if path == 'entries/':
            page = page.replace('<body>', '<body data-directory>').replace('href="#main-content"', 'href="entries/#main-content"')
        folder = out / path
        folder.mkdir(exist_ok=True, parents=True)
        (folder / 'index.html').write_text(page, encoding='utf-8')
        locations.append(home + path)

    heading = 'Model Atlas | Interactive AI knowledge map and model timelines'
    summary = 'Explore language, vision-language, action and world models and AI agents. Trace prerequisites, compare model releases and read the original papers.'
    guide_meta = head(heading, summary, home, home, {'@type': 'WebSite', 'name': 'Model Atlas'}, './')
    meta = head('All research entries · Model Atlas', 'Browse every study note by research area and title.',
                home + 'entries/', home, {'@type': 'CollectionPage', 'name': 'All research entries'}, '../')
    anchors = ' · '.join(f'<a href="entries/#{key}">{key}</a>' for key in groups)
    directory = ''.join(f'<section class="body-section" id="{area}"><h2>{area}</h2><ul>' +
                        ''.join('<li>' + link(n) + '</li>' for n in sorted(rows, key=lambda r: r['title'].casefold())) +
                        '</ul></section>' for area, rows in groups.items())
    write('entries/', meta, '<div class="directory"><header class="hero"><div><h1>All research entries</h1>'
          f'<p>{len(entries)} notes in five areas. Jump to {anchors}</p></div></header>' + directory + '</div>')
    write('', guide_meta, '<header class="intro"><div><h1>Foundation Model Atlas</h1><p>' + summary +
          '</p></div><a class="textlink" href="entries/">Browse all entries →</a></header><noscript>' +
          directory + '</noscript>')
    for n in entries:
        url = home + route(n)
        schema = {'@type': 'TechArticle', 'headline': n['title'], 'articleSection': n['track'],
                  'mainEntityOfPage': url, 'citation': [c['url'] for c in n['citations']],
                  'isPartOf': {'@type': 'WebSite', 'name': 'Model Atlas', 'url': home}}
        meta = head(n['title'] + ' · ' + n['track'] + ' · Model Atlas', n['summary'], url, home, schema, '../../')
        write(route(n), meta, article(n, by_id, following[n['id']]), n['id'])
    sitemap = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sitemap.extend(f'  <url><loc>{e(url)}</loc></url>' for url in locations)
    (out / 'sitemap.xml').write_text('\n'.join(sitemap + ['</urlset>', '']), encoding='utf-8')
    (out / 'robots.txt').write_text(f'User-agent: *\nAllow: /\nSitemap: {home}sitemap.xml\n', encoding='utf-8')
