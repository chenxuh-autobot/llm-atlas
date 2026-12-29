"""Draw the LLM reading plates as self-contained, selectable SVGs."""
from html import escape
from depth_plates import DRAW as DEPTH_PLATES
import re
from math import cos, sin, pi
from unicodedata import east_asian_width

INK = '#172d46'
BLUE = '#1358a2'
COLORS = ['#ffaaa2', '#ffe0b7', '#bcd9ff', '#fff2a6', '#bceccc', '#eef3f9']


SUBS = '₀₁₂₃₄₅₆₇₈₉₊₋ₜᵢₙₓₕⱼₖₒ'
BASE = str.maketrans(SUBS, '0123456789+−tinxhjko')


def label_markup(label, size):
    # Do not rely on platform fonts having the rarer Unicode subscript letters.
    def lower(match):
        return (f'<tspan dy="{size*.22:g}" font-size="{size*.73:g}">'
                f'{match.group().translate(BASE)}</tspan><tspan dy="{-size*.22:g}">​</tspan>')
    return re.sub(f'[{SUBS}]+', lower, escape(label))


class Plate:
    def __init__(self):
        self.parts = []

    def text(self, x, y, label, size=20, color=INK, width=720, bold=False):
        units = sum(1 if east_asian_width(c) in 'WF' else .62 for c in label)
        size = min(size, round(width / max(1, units), 1))
        if size < 15:
            raise ValueError(f'Label too wide: {label} ({size})')
        self.parts.append(f'<text x="{x:g}" y="{y + .34*size:g}" fill="{color}" '
                          f'font-size="{size}" font-weight="{600 if bold else 400}">{label_markup(label,size)}</text>')

    def rect(self, x, y, w, h, c, radius=8):
        self.parts.append(f'<rect x="{x-w/2:g}" y="{y-h/2:g}" width="{w:g}" height="{h:g}" '
                          f'rx="{radius}" fill="{COLORS[c]}" stroke="{INK}" stroke-width="1.8"/>')

    def box(self, x, y, w, label, c, h=48):
        self.rect(x, y, w, h, c)
        self.text(x, y, label, width=w-12)

    def line(self, d, color=INK, arrow=True):
        end = ' marker-end="url(#tip)"' if arrow else ''
        self.parts.append(f'<path d="{d}" stroke="{color}" stroke-width="2.2" '
                          f'stroke-linejoin="round" fill="none"{end}/>')

    def rows(self, rows, layout):
        # Independent paths, time slots, or two stages of a token transformation.
        height = 100 if layout == 'paths' else 82
        for j, row in enumerate(rows):
            y = 108 + j * height
            self.text(90, y, row[0], 19, BLUE, 150, True)
            n = len(row)-1
            dx = 570/n
            w = dx - (32 if layout == 'paths' else 8)
            for i, label in enumerate(row[1:]):
                x = 173 + (i+.5)*dx
                if label == '·':
                    self.text(x, y, '—', 18, '#92a4b8')
                    continue
                c = (1 if i == 0 else 4 if i == n-1 else 2) if layout == 'paths' else 5
                if label.startswith('!'):
                    c, label = int(label[1]), label[2:]
                self.box(x, y, w, label, c, 52)
                if layout == 'paths' and i:
                    self.line(f'M{x-w/2-32:g} {y}h29')
            if layout == 'tokens' and j + 1 < len(rows):
                self.line(f'M458 {y+26}v27', BLUE)
        return y+56

    def fork(self, rows, layout):
        ends, *branches = rows
        h = 90 * len(branches) + 70
        mid = (h+60)/2
        self.box(104, mid, 172, ends[0], 1, 60)
        if layout == 'fork':
            self.box(656, mid, 172, ends[1], 4, 60)
        for i, branch in enumerate(branches):
            y = 110+i*90
            self.line(f'M190 {mid}H211V{y}H235')
            if layout == 'fork':
                self.line(f'M522 {y}H549V{mid}H567', BLUE)
                self.box(380, y, 284, branch[0], [2,0,3,5][i])
            else:
                self.box(337, y, 198, branch[0], [2,0,3,5][i])
                self.line(f'M436 {y}h44')
                self.box(610, y, 254, branch[1], 4)
        return h

    def bars(self, rows):
        peak = max(float(r[1]) for r in rows)
        for i, (name, val, label) in enumerate(rows):
            y = 105+i*70
            self.text(99, y, name, 19, BLUE, 178, True)
            w = float(val)*390/peak
            self.rect(202+w/2, y, w, 32, [2,0,4,1,3][i], min(w/2, 5))
            self.text(670, y, label, 19, INK, 144)
        return y+52

    def masks(self, rows):
        for k, (name, mode) in enumerate(rows):
            x = 195 + k*370
            self.text(x, 91, name, 21, BLUE, 330, True)
            self.text(x, 128, 'Key  →', 17)
            self.text(x-143, 252, 'Q ↓', 18)
            for i in range(6):
                for j in range(6):
                    hit = {'full': True, 'causal': j<=i, 'pad': j<4,
                           'local': abs(i-j)<=1, 'global': min(i,j)==0 or abs(i-j)<=1,
                           'block': i//3==j//3}[mode]
                    self.rect(x+40*(j-2.5), 163+40*i, 35, 35, 2 if hit else 5, 4)
                    if hit:
                        self.text(x+40*(j-2.5), 163+40*i, '•', 24, BLUE)
        self.text(380, 419, '蓝点表示允许读取的位置，每一行对应一个查询。', 18, BLUE)
        return 448

    def heads(self, rows):
        for k, (name, count) in enumerate(rows):
            centers = int(count)
            cx = 130+250*k
            self.text(cx, 97, name, 21, BLUE, 224, True)
            for i in range(4):
                x = cx+54*(i-1.5)
                dest = cx+216/centers*(i*centers//4-(centers-1)/2)
                self.line(f'M{dest} 267L{x} 171')
                self.box(x, 147, 48, 'Q'+str(i+1), 0, 40)
            for i in range(centers):
                x = cx+216/centers*(i-(centers-1)/2)
                self.box(x, 287, 48, 'KV', 2, 40)
            self.text(cx, 348, f'{centers} 组 K、V', 18, BLUE)
        return 375

    def architecture(self, kind):
        # Bottom-up data flow. Each residual starts at its own sublayer input.
        both = kind == 'transformer'
        enc = kind == 'bert'
        for i, x in enumerate([174, 570] if both else [215]):
            decoder = i or not (enc or both)
            stages = [('Masked self-attention' if decoder else 'Self-attention', 0),
                      ('Add & Norm', 3)]
            if i:
                stages += [('Cross-attention', 2), ('Add & Norm', 3)]
            stages += [('Feed-forward', 1), ('Add & Norm', 3)]
            bottom = 614 if both else 460
            self.text(x, bottom, '目标右移一位' if i else ('源序列' if both else 'Token IDs'), 18, BLUE)
            self.line(f'M{x} {bottom-17}v-18')
            self.box(x, bottom-58, 266, 'Embedding + Position' if not enc else '词 + 位置 + 句段向量', 4, 42)
            for j, (name, color) in enumerate(stages):
                y = bottom-129-j*55
                self.line(f'M{x} {y+(50 if j==0 else 35)}V{y+22}')
                if j % 2:
                    self.line(f'M{x} {y+82}H{x+158}V{y}H{x+135}')
                if both and 'attention' in name:
                    name = ('因果自注意力' if name.startswith('Masked') else
                            '交叉注意力' if name.startswith('Cross') else '双向自注意力') + ' · 8 头'
                if both and name == 'Feed-forward':
                    name = 'FFN · 512 → 2048 → 512'
                self.box(x,y,266,name,color,38)
            self.line(f'M{x} {y-19}v-22')
            if both and not i:
                self.parts.append('<circle cx="174" cy="286" r="4" fill="#1358a2"/>')
            self.text(x,y-63,'H · 编码器输出' if both and not i else
                      ('h₁  h₂  …  hₙ' if enc else '投影 + softmax → p'), 21, BLUE, 294, True)
            if both and not i:
                self.line('M174 286H365V375H434', BLUE)
                self.text(396,349,'K, V',18,BLUE)
                self.text(174,157,'源句 · I love you',19)
                self.text(174,197,'目标输入 · 〈起始〉 我 爱',18,BLUE)
                self.text(174,94,'Encoder  × 6',22,BLUE,300,True)
            if i:
                self.text(570, 94, 'Decoder  × 6', 22, BLUE, 300, True)
                self.text(549, 402, 'Q', 15, BLUE)
        if not both:
            self.text(563, 106, '双向可见' if enc else '只看前缀', 21, BLUE, 315, True)
            tokens = ['我','爱','[MASK]','京'] if enc else ['我','爱','北','京']
            for i, label in enumerate(tokens):
                for j in range(4):
                    self.rect(532+j*46,172+i*46,40,40,2 if enc or j<=i else 5)
                self.text(460,172+i*46,label,17)
                self.text(532+i*46,350,label,15)
            self.text(571,410, '行是查询，蓝格是可见的键', 17, BLUE)
        return bottom+30

    def angles(self, rows):
        for i, (label, angle) in enumerate(rows):
            x = 195+370*i
            self.text(x,92,label,20,BLUE,335,True)
            self.line(f'M{x-122} 240h244M{x} 118v244', '#b7c9dc', False)
            self.parts.append(f'<circle cx="{x}" cy="240" r="97" fill="none" stroke="#a4bcd6"/>')
            for a, length, color, tag in [(0,96,INK,'u'),(float(angle),96,BLUE,'Ru')]:
                dx,dy = cos(pi*a/180), -sin(pi*a/180)
                self.line(f'M{x} 240l{dx*length:g} {dy*length:g}',color)
                self.text(x+dx*(length+18)+12*(a==90),240+dy*(length+18)-12*(a==0),tag,17,color)
        return 375

    def recurrent(self, rows):
        for i, (token, state) in enumerate(zip(rows[0][1:], rows[1][1:])):
            x = 150 + 226*i
            self.box(x, 302, 124, token, 1)
            self.line(f'M{x} 278V218')
            self.box(x, 190, 156, state, 2)
            self.text(x, 108, '时间步 '+str(i+1), 20, BLUE, 165, True)
            self.text(x+32, 245, 'Wₓ', 18)
            if i:
                self.line(f'M{x-148} 190h66')
                self.text(x-113, 158, 'Wₕ', 17, BLUE)
        self.text(380, 374, '各步复用同一组权重，蓝框中的状态逐步更新。', 18, BLUE)
        return 408

    def memory(self, rows):
        self.box(130, 134, 194, '旧记忆 c(t−1)', 2)
        self.line('M227 134H380')
        self.text(295, 106, '权重 1', 18, BLUE)
        self.box(410,134,52,'+',3)
        self.line('M436 134H513')
        self.box(615,134,196,'新记忆 c(t)',2)
        self.line('M615 158V210')
        self.box(615,238,196,'非线性 φ',1)
        self.line('M615 262V314')
        self.box(615,342,52,'×',3)
        self.line('M615 366V401')
        self.text(615,424,'输出 h(t)',20,BLUE)
        self.box(410,255,52,'×',3)
        self.line('M410 231V162')
        self.box(130,255,194,'候选 g(t)',1)
        self.line('M227 255H380')
        self.box(130,342,194,'输入门 i(t)',4)
        self.line('M227 342H287V303H410V283')
        self.box(435,342,196,'输出门 o(t)',4)
        self.line('M533 342H585')
        self.text(230,424,'绿色门值逐通道控制写入与读出',18,BLUE)
        return 460

    def tiling(self, rows):
        for k, caption in enumerate(['整张分数矩阵', '分块计算与在线归一化']):
            x = 162+331*k
            self.text(x+45*k, 101, caption,20,BLUE,325,True)
            for i in range(8):
                for j in range(8):
                    color = 2 if not k else (0 if i in (2,3) and j in (4,5) else 5)
                    self.rect(x+(j-3.5)*26, 158+i*26, 23, 23, color, 3)
        self.line('M284 248h84')
        self.text(326,215,'切块',17,BLUE)
        self.line('M534 222H630')
        self.box(683,222,97,'更新 m、ℓ',3)
        self.text(169,398,'n × n 个分数',18,BLUE)
        self.text(551,398,'只需保留当前块和行统计量',18,BLUE)
        return 430

    def schedule(self, rows):
        self.line('M80 320V98M80 320H718')
        self.text(77, 78, '学习率', 18)
        self.text(682, 352, '步数', 18)
        self.line('M80 320L166 150H414', INK, False)
        self.line('M414 150L516 320', '#b93f34', False)
        self.line('M414 150H568L670 320', BLUE, False)
        self.parts.append('<circle cx="414" cy="150" r="6" fill="#172d46"/>')
        self.text(189, 222, '预热', 19)
        self.text(267, 121, '稳定训练', 20)
        self.text(447, 118, '保存分支点', 18, BLUE)
        self.text(385, 250, '提前衰减', 18, '#b93f34')
        self.text(576, 276, '稍后衰减', 18, BLUE)
        return 380


    def decoder_block(self, spec):
        # The two residuals start at the inputs to their own pre-norm sublayers.
        # The diagram expands one layer, not the complete network stack.
        width, norm, heads, operation, hidden, join, notes = spec
        self.text(224, 93, '层输出  ·  y', 20, BLUE, 400, True)
        self.text(224, 674, f'输入 x  ·  每个位置 {width} 维', 20, BLUE, 426, True)
        for y, label, color in [(142,'残差相加  ·  y = u + F',3),
                                (212,join,1), (346,norm,4),
                                (416,'残差相加  ·  u = x + A',3),
                                (486,operation,0),(550,heads,2),(614,norm,4)]:
            self.box(224,y,388,label,color,42)
        for a,b in [(655,638),(593,574),(529,510),(465,440),
                    (395,370),(191,166),(121,109)]:
            self.line(f'M224 {a}V{b}')
        for bottom,top in [(646,416),(382,142)]:
            self.line(f'M224 {bottom}H449V{top}H421')
            self.parts.append(f'<circle cx="224" cy="{bottom}" r="4" fill="{INK}"/>')
        for i,branch in enumerate(hidden):
            x = 123+202*i
            self.line(f'M224 325V313H{x}V302')
            self.box(x,279,186,branch,1 if i else 2,40)
            self.line(f'M{x} 259V247H224V236')
        self.line('M474 83V679','#ccdbe8',False)
        for i, (label,a,b) in enumerate(notes):
            y = 122+i*144
            self.text(617,y,label,21,BLUE,253,True)
            self.text(617,y+39,a,18,INK,251)
            self.text(617,y+69,b,18,INK,251)
        return 704

    def gates(self, kind):
        # Two parallel products and their sum. The GRU candidate itself has a reset gate.
        forget = kind == 'forget'
        self.text(380,96,'新记忆 cₜ' if forget else '新状态 hₜ',22,BLUE,400,True)
        self.line('M380 133V113')
        self.box(380,157,60,'+',3)
        for i,x in enumerate((190,570)):
            self.line(f'M{x} 209V157H{347 if not i else 413}')
            self.box(x,235,62,'⊙',3)
            self.line(f'M{x-87} 303V278H{x}V262')
            self.line(f'M{x+87} 303V278H{x}V262')
        labels = (['旧记忆 cₜ₋₁','遗忘门 fₜ','输入门 iₜ','候选 gₜ'] if forget else
                  ['旧状态 hₜ₋₁','更新门 zₜ','1 − zₜ','候选 h̃ₜ'])
        for i,x in enumerate((103,277,483,657)):
            self.box(x,327,155,labels[i],(2,4,4,1)[i])
        if forget:
            self.text(380,396,'fₜ = σ(W(f) [hₜ₋₁, xₜ] + b(f))      iₜ = σ(W(i) [hₜ₋₁, xₜ] + b(i))',19)
            self.text(380,444,'读出  ·  hₜ = oₜ ⊙ tanh(cₜ)     两条写入路径相互独立',19,BLUE)
            return 478
        self.line('M657 383V354')
        self.box(558,408,365,'tanh(W xₜ + U (rₜ ⊙ hₜ₋₁))',1)
        self.line('M558 473V435')
        self.box(558,497,365,'重置门 rₜ ⊙ 旧状态',4)
        self.text(185,410,'zₜ 控制保留的比例',19,BLUE,320,True)
        self.text(185,456,'rₜ 控制重写时能看到什么',18,BLUE,330)
        self.text(185,499,'两个门都读 xₜ 和 hₜ₋₁',18,INK,320)
        return 550

    def selective(self, rows):
        self.text(370,94,'层输出  ·  x + 投影后的增量',20,BLUE,570,True)
        self.line('M370 114V109',arrow=False)
        self.box(370,170,314,'输出投影',1)
        self.line('M370 224V197')
        self.box(370,248,60,'⊙',3)
        self.line('M212 310V248H337')
        self.line('M552 310V248H403')
        self.box(212,334,320,'选择性扫描  ·  状态读写',0)
        self.box(552,334,216,'SiLU 门控',4)
        self.line('M212 392V361')
        self.line('M212 458H28V334H49',BLUE)
        self.parts.append('<circle cx="212" cy="458" r="4" fill="#1358a2"/>')
        self.box(212,416,320,'输入决定 Δ、B、C',2)
        self.line('M212 474V443')
        self.box(212,498,320,'因果一维卷积 + SiLU',2)
        self.line('M212 556V525')
        self.line('M552 556V361')
        self.box(382,580,555,'归一化后分别投影到两条支路',1)
        self.line('M382 644V607')
        self.line('M382 624H706V129H387')
        self.parts.append(f'<circle cx="370" cy="129" r="15" fill="white" stroke="{INK}" stroke-width="2"/>')
        self.text(370,129,'+',22)
        self.text(382,665,'输入 x',20,BLUE)
        self.text(455,397,'步长 Δ',17,BLUE,130)
        self.text(455,444,'写入 B',17,BLUE,130)
        self.text(455,491,'读出 C',17,BLUE,130)
        return 695

    def mtp(self):
        self.text(187,93,'主干 · 第 t 位',22,BLUE,316,True)
        self.text(572,93,'辅助模块 · 深度 1',22,BLUE,336,True)
        for x,goal in [(187,'天气'),(572,'很好')]:
            self.text(x,144,'目标「'+goal+'」',21,INK)
            self.line(f'M{x} 178V162')
            self.box(x,202,306,'共享词表头 + softmax',3)
            self.line(f'M{x} 251V229')
        self.box(187,275,306,'主干表示 hₜ',2)
        self.box(572,275,306,'额外的 Transformer 块',0)
        self.line('M572 325V302')
        self.box(572,349,306,'拼接 → 投影至 7168 维',1)
        for x in (490,654):
            self.line(f'M{x} 405V376')
            self.box(x,429,150,'RMSNorm',4)
        self.line('M187 326V302')
        self.line('M340 275H376V480H490V456',BLUE)
        self.text(425,505,'hₜ',19,BLUE)
        self.box(187,350,306,'后 58 层 · MLA + MoE',1)
        self.line('M187 400V377')
        self.box(187,424,306,'前 3 层 · MLA + 稠密前馈',0)
        self.line('M187 542V451')
        self.line('M654 542V456')
        self.box(187,566,306,'共享嵌入表 · 取「今天」',2)
        self.box(572,566,306,'共享嵌入表 · 取「天气」',2)
        self.text(380,628,'左侧只读到「今天」。右侧额外看到真实的下一词「天气」。',19,BLUE)
        return 662

    def attention_head(self):
        self.text(380,95,'一个查询，三个可读位置  ·  省略掩码',20,BLUE,700,True)
        self.box(183,152,303,'查询 q · 1 × dₖ',2)
        self.box(565,152,305,'键 K · 3 × dₖ',2)
        self.line('M183 176V197H243V216')
        self.line('M565 176V197H337V216')
        self.box(290,243,376,'qKᵀ / √dₖ  ≈  [1.10, 0, 0]',0)
        self.line('M290 267V295')
        self.box(290,322,376,'按行 softmax  ·  [0.6, 0.2, 0.2]',3)
        self.text(610,304,'黄色 · 权重',18,BLUE,185,True)
        self.text(610,333,'橙色 · 对应的值',18,BLUE,185)
        for i,(w,v,r) in enumerate([('0.6','2','1.2'),('0.2','4','0.8'),('0.2','8','1.6')]):
            x = 154 + 226*i
            self.line(f'M290 346V366H{x-46}V391')
            self.box(x-46,418,86,w,3)
            self.box(x+46,418,86,v,1)
            self.line(f'M{x-46} 442V463H{x}V483')
            self.line(f'M{x+46} 442V463H{x}V483')
            self.box(x,510,206,f'{w} × {v} = {r}',4 if i==2 else 5)
            self.line(f'M{x} 534V582')
        self.box(380,609,546,'合计  ·  1.2 + 0.8 + 1.6 = 3.6',4)
        return 652

    def draw(self, guide):
        layout, rows = guide['layout'], guide['rows']
        if layout in DEPTH_PLATES:
            h = DEPTH_PLATES[layout](self)
        elif layout in ('tokens','paths','slots'):
            h = self.rows(rows, layout)
        elif layout == 'mtp':
            h = self.mtp()
        elif layout == 'head':
            h = self.attention_head()
        elif layout == 'decoder-block':
            h = self.decoder_block(rows)
        elif layout in ('forget','gru'):
            h = self.gates(layout)
        elif layout == 'selective':
            h = self.selective(rows)
        elif layout in ('fork','tree'):
            h = self.fork(rows, layout)
        elif layout in ('transformer','bert','gpt'):
            h = self.architecture(layout)
        else:
            h = {'bars': self.bars, 'masks': self.masks, 'heads': self.heads,
                 'recurrent': self.recurrent, 'memory': self.memory,
                 'tiling': self.tiling, 'schedule': self.schedule, 'angles': self.angles}[layout](rows)
        self.text(380,31,guide['heading'],25,'#08396c',710,True)
        self.line('M18 58H742','#ccdbe8',False)
        desc = escape(guide['reading'])
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="1520" height="{2*h}" '
                f'viewBox="0 0 760 {h}" role="img" lang="zh-CN" text-anchor="middle" '
                'font-family="Arial, PingFang SC, Microsoft YaHei, sans-serif">'
                f'<title>{escape(guide["heading"])}</title><desc>{desc}</desc>'
                '<defs><marker id="tip" markerWidth="6" markerHeight="6" refX="5" refY="3" '
                'orient="auto"><path d="M0 0L6 3L0 6Z" fill="#172d46"/></marker></defs>'
                '<rect width="100%" height="100%" fill="white"/>' + ''.join(self.parts) + '</svg>')
