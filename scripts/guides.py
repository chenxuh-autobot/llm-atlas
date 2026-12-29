"""Validate bilingual LLM guides and produce the shared static and map markup."""
import json
import re
from html import escape
from xml.etree import ElementTree
from plates import Plate
from traces import Trace


def math_line(value):
    # Plain text, with _x, ^x, _{...} or ^(...) for grouped scripts.
    indices = '₀₁₂₃₄₅₆₇₈₉₊₋ₜᵢₙₓₕⱼₖᵥ'
    regular = str.maketrans(indices, '0123456789+−tinxhjkv')
    value = re.sub(f'[{indices}]+', lambda m: '_{' + m.group().translate(regular) + '}', value)
    pattern = r'([_^])(?:\{([^{}]+)\}|\(([^()]+)\)|([A-Za-z]+|[^\s]))'
    out, start = [], 0
    for match in re.finditer(pattern, value):
        tag = 'sub' if match[1] == '_' else 'sup'
        out.append(escape(value[start:match.start()]))
        out.append(f'<{tag}>{escape(match[2] or match[3] or match[4])}</{tag}>')
        start = match.end()
    return ''.join(out) + escape(value[start:])


def build_guides(root, entries, out):
    directory = out / 'figures'
    directory.mkdir(exist_ok=True)
    llm = {n['id']: n for n in entries if n['track'] == 'LLM'}
    seen = set()
    for path in sorted((root / 'content/guides/llm').glob('*.json')):
        for key, g in json.loads(path.read_text(encoding='utf-8')).items():
            if key not in llm or key in seen:
                raise ValueError(f'{path}: duplicate or unexpected guide {key}')
            seen.add(key)
            for field in ('heading', 'lead', 'reading', 'detail', 'limit', 'layout'):
                if not isinstance(g.get(field), str) or not g[field].strip():
                    raise ValueError(f'{key}: missing guide {field}')
            svg = Plate().draw(g)
            box = ElementTree.fromstring(svg).attrib['viewBox'].split()
            (directory / f'{key}.svg').write_text(svg, encoding='utf-8')
            trace = g['trace']
            try:
                worked = Trace().draw(trace)
            except ValueError as error:
                raise ValueError(f'{key}: {error}') from error
            height = int(ElementTree.fromstring(worked).attrib['viewBox'].split()[-1])
            (directory / f'{key}-trace.svg').write_text(worked, encoding='utf-8')
            llm[key]['guide'] = {'trace': {**{k: trace[k] for k in ('question', 'result', 'explain')},
                                           'height': height},**{k: g[k] for k in ('heading', 'lead', 'reading', 'detail', 'limit')},
                                 'height': int(box[-1]), 'math': math_line(g['formula']),
                                 'path': path.relative_to(root).as_posix()}
    if seen != set(llm):
        raise ValueError(f'Missing LLM guides: {sorted(set(llm)-seen)}')


def guide_html(n):
    if 'guide' not in n:
        return ''
    g = n['guide']
    src = f'figures/{n["id"]}.svg'
    t = g['trace']
    trace = f'figures/{n["id"]}-trace.svg'
    formula = f'<div class="guide-math">{g["math"]}</div>' if g['math'] else ''
    return (f'<section class="guide" lang="zh-CN"><p class="guide-lead">{escape(g["lead"])}</p>'
            f'<figure><a href="{src}" target="_blank" rel="noopener" aria-label="打开矢量原图">'
            f'<img src="{src}" width="760" height="{g["height"]}" alt="{escape(g["heading"])}"></a>'
            f'<figcaption>{escape(g["reading"])}</figcaption></figure>{formula}'
            f'<p>{escape(g["detail"])}</p>'
            f'<figure class="guide-trace"><a href="{trace}" target="_blank" rel="noopener" aria-label="放大推演图">'
            f'<img src="{trace}" width="640" height="{t["height"]}" alt="{escape(t["question"])} {escape(t["result"])}"></a>'
            f'<figcaption>{escape(t["explain"])}</figcaption></figure><p class="guide-limit">{escape(g["limit"])}</p></section>')
