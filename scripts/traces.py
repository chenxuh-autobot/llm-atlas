"""A second, worked view of a paper. Rows can be aligned, chained or parallel."""
from html import escape
from plates import Plate, BLUE, INK, COLORS


class Trace(Plate):
    def cells(self, row, y):
        label, cells = row['name'], row['cells']
        flow = row['kind'] == 'flow'
        gap = 26 if flow else 6
        n = len(cells)
        width = (490 - (n-1)*gap)/n
        self.text(72, y, label, 18, BLUE, 125, True)
        for i, cell in enumerate(cells):
            x = 138 + (width+gap)*i
            if i and flow:
                self.line(f'M{x-gap:g} {y}h23')
            c = (1 if i == 0 else 4 if i == n-1 else 2) if flow else 5
            self.unit(x+width/2, y, width, cell, c)
        return y+66

    def unit(self, x, y, w, value, default):
        c = value.get('color',default)
        lines = value['text'].split('\n')
        if not 0 <= c < len(COLORS) or len(lines) > 2 or not all(lines):
            raise ValueError(value)
        self.rect(x,y,w,50,c,6)
        for j, line in enumerate(lines):
            self.text(x,y+(2*j-len(lines)+1)*10.5,line,17 if len(lines)>1 else 19,INK,w-10)

    def parallel(self, row, y):
        # Each branch has the same input. The output box specifies the merge.
        start, *branches, end = row['cells']
        mid = y+32*(len(branches)-1)
        for i, branch in enumerate(branches):
            by = y+64*i
            self.line(f'M150 {mid}H174V{by}H196')
            self.line(f'M440 {by}H464V{mid}H485', BLUE)
            self.unit(320,by,240,branch,[2,1,4,5][i])
        self.unit(81,mid,138,start,5)
        self.unit(558,mid,138,end,3)
        return by+72

    def draw(self, trace):
        for field in ('question', 'result', 'explain'):
            if not trace[field].strip():
                raise ValueError(f'Empty trace {field}')
        if not trace['rows']:
            raise ValueError('A trace needs at least one row')
        self.text(320,31,trace['question'],23,'#08396c',608,True)
        self.line('M13 60H627','#acc6df',False)
        y = 104
        for row in trace['rows']:
            kind = row['kind']
            cells = row['cells']
            if kind not in ('parallel', 'flow', 'slots') or not cells:
                raise ValueError(row)
            if kind == 'parallel':
                if not 4 <= len(cells) <= 6:
                    raise ValueError('Expected input, two to four branches and output')
                y = self.parallel(row, y)
            else:
                if not row['name'] or (kind == 'flow' and len(cells) < 2):
                    raise ValueError(row)
                y = self.cells(row, y)
        h = y+23
        self.parts.append(f'<rect x="12" y="{y-25}" width="616" height="42" fill="{COLORS[5]}" rx="5"/>')
        self.text(320,y-4,trace['result'],18,BLUE,595,True)
        descriptions = [r['name']+' '+' · '.join(c['text'] for c in r['cells']) for r in trace['rows']]
        desc = escape('。'.join(descriptions+[trace['result']]))
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="{2*h}" '
                f'viewBox="0 0 640 {h}" role="img" lang="zh-CN" text-anchor="middle" '
                'font-family="Arial, PingFang SC, Microsoft YaHei, sans-serif">'
                f'<title>{escape(trace["question"])}</title><desc>{desc}</desc>'
                '<defs><marker id="tip" markerWidth="5" markerHeight="5" refX="5" refY="2.5" '
                'orient="auto"><path d="M0 0L5 2.5L0 5Z" fill="#172d46"/></marker></defs>'
                '<rect width="100%" height="100%" fill="white"/>' + ''.join(self.parts) + '</svg>')
