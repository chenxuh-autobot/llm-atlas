"""Optional single-file reader. Run after build.py. Only paper links need a network."""
from base64 import b64encode
from html import escape as e
import json
from pathlib import Path
from guides import guide_html

out = Path(__file__).resolve().parents[1] / 'dist'
data = json.loads((out / 'atlas.json').read_text(encoding='utf-8'))
notes = [n for n in data['entries'] if 'guide' in n]
notes.sort(key=lambda n: n['id'] != 'transformer')
groups = data['topics']['LLM']
names = {'basics': '基础概念', 'architecture': '模型架构', 'recurrent-models': '从循环到注意力',
         'recurrent-depth': '循环深度与隐空间推理', 'pretraining': '预训练', 'mid-training': '中期训练', 'post-training': '后训练',
         'inference': '推理与部署', 'reasoning': '推理与验证'}
options = ''.join(f'<option value="{key}">{e(names.get(key, v["label"]))} · {len(v["entries"])}</option>'
                  for key, v in groups.items())
links, articles = [], []
for i, n in enumerate(notes):
    key = n['id']
    tags = ' '.join(k for k, v in groups.items() if key in v['entries'])
    title = e(n['title'])
    links.append(f'<a href="#{key}" data-groups="{tags}"><small>{i+1:03}</small>{title}</a>')
    guide = guide_html(n)
    for suffix in ('', '-trace'):
        src = f'figures/{key}{suffix}.svg'
        uri = 'data:image/svg+xml;base64,' + b64encode((out / src).read_bytes()).decode('ascii')
        guide = guide.replace(f'src="{src}"', f'src="{uri}" loading="lazy"')
        guide = guide.replace(f'<a href="{src}" target="_blank" rel="noopener"', '<button type="button"')
    guide = guide.replace('</a>', '</button>')
    refs = ''.join(f'<li><a href="{e(c["url"])}" target="_blank" rel="noopener">{e(c["title"])}</a>'
                   f'<p>{e(" ".join(c["notes"]))}</p></li>' for c in n['citations'])
    english = ''.join(f'<h3>{e(s["heading"])}</h3><p>{e(s["body"])}</p>' +
                      (f'<pre>{e(s["formula"])}</pre>' if s.get('formula') else '') for s in n['sections'])
    articles.append(f'<article id="{key}"><small>LLM　/　{i+1:03}　 · 　{n["date"]}</small>'
                    f'<h2>{title}</h2>{guide}<details><summary>英文详解</summary>{english}</details>'
                    f'<h3>原文与阅读位置</h3><ol>{refs}</ol><a href="#top">↑ 回到目录</a></article>')

guide_css = (out / 'guides.css').read_text(encoding='utf-8')
page = f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>LLM Atlas · 论文图解</title><style>
:root{{--ink:#172d46;--line:#d0dce8;--sans:Arial,"PingFang SC","Microsoft YaHei",sans-serif}}
{guide_css}
*{{box-sizing:border-box}}body{{margin:auto;color:var(--ink);font:16px/1.65 var(--sans);max-width:1340px;display:grid;grid-template-columns:316px minmax(0,1fr)}}
aside{{background:#f3f7fc;padding:28px 18px;height:100vh;position:sticky;top:0;display:flex;flex-direction:column}}
h1,h2,h3,p{{margin:0}}h1{{font:700 34px Georgia}}small{{font:14px ui-monospace,monospace;color:#315e8d}}
input,select{{background:white;color:inherit;border:1px solid #c1d1e2;border-radius:6px;padding:10px;font:15px var(--sans);margin-top:12px;width:100%}}
nav{{overflow:auto;margin-top:16px}}a{{color:#114d89}}nav a{{text-decoration:none;display:flex;gap:10px;align-items:baseline;font-size:14px;padding:9px 4px;border-top:1px solid #d6e0ed}}
nav a[hidden]{{display:none}}nav a:hover,nav a.current{{background:#dcecff}}main{{padding:0 6%;min-width:0}}
article{{padding:38px 0;border-bottom:1px solid #94abbf;overflow-wrap:anywhere}}h2{{font:600 clamp(29px,4vw,46px)/1.12 Georgia;margin-top:8px}}
h3,details{{margin:18px 0 7px}}summary{{cursor:pointer;color:#114d89}}li p{{margin:4px auto 12px;font-size:14px;color:#50637b}}
pre{{white-space:pre-wrap}}button{{width:100%;padding:0;background:white;display:block;border:0;cursor:zoom-in}}dialog{{border:0;max-width:98vw;padding:6px;max-height:95vh}}dialog::backdrop{{background:#132842bd}}
dialog button{{cursor:zoom-out;text-align:right;padding:6px}}dialog img{{width:max(850px,85vw)}}
@media(max-width:830px){{body{{display:block}}aside{{position:static;height:340px;padding:18px}}nav{{margin-top:8px}}article{{padding:24px 0}}main{{padding:0 4%}}}}
@media print{{aside,article>a,dialog{{display:none}}body{{display:block}}article{{break-before:page}}}}
</style></head><body id="top"><aside><h1>LLM Atlas</h1>
<small id="count" aria-live="polite">{len(notes)} 篇图解 · 点图放大</small>
<input type="search" aria-label="查找词条" placeholder="查找标题、概念或论文">
<select aria-label="按主题筛选"><option value="">全部主题</option>{options}</select>
<nav>{''.join(links)}</nav></aside><main>{''.join(articles)}</main>
<dialog aria-label="放大图解"><button type="button">关闭 ×</button><img alt=""></dialog>
<script>
const all = [...document.querySelectorAll('article')], links = [...document.querySelectorAll('nav a')];
const search = document.querySelector('input'), group = document.querySelector('select');
const index = all.map(a => a.textContent.toLowerCase());
function filter() {{
 const term = search.value.trim().toLowerCase();
 let total = 0;
 all.forEach((a,i) => {{
   const hit = (!group.value || links[i].dataset.groups.split(' ').includes(group.value)) && index[i].includes(term);
   links[i].hidden = a.hidden = !hit;
   if (hit) total++;
 }});
 document.getElementById('count').textContent = total + ' 篇图解 · 点图放大';
}}
search.oninput = group.onchange = filter;
const dialog = document.querySelector('dialog');
document.querySelectorAll('figure button').forEach(b => b.onclick = () => {{
 const img = b.querySelector('img'), large = dialog.querySelector('img');
 large.src = img.src;
 large.alt = img.alt;
 dialog.showModal();
 dialog.scrollTo(0,0);
}});
dialog.onclick = () => dialog.close();
function mark() {{ links.forEach(a => a.classList.toggle('current', a.hash === location.hash)) }}
addEventListener('hashchange', mark);
mark();
</script></body></html>"""
target = out / 'LLM-Atlas.html'
target.write_text(page, encoding='utf-8')
print(f'Exported {len(notes)} illustrated entries to {target}')
