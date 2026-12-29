"""Architecture plates for the recurrent-depth reading path."""

BLUE = '#1358a2'


def heading(p, x, y, title, width=340):
    p.text(x, y, title, 20, BLUE, width, True)


def act(p):
    heading(p, 170, 93, '外部时钟  ·  固定在位置 t')
    heading(p, 535, 93, '内部时钟  ·  第 n 次更新')
    p.box(170, 160, 255, '输入 xₜ ＋ 首步标志', 1)
    p.box(510, 160, 268, '共享 RNN → 状态 sₙ', 2)
    p.line('M298 160H373', BLUE)
    p.box(510, 245, 268, 'hₙ = σ(wᵀsₙ + b)', 4)
    p.line('M510 184V218')
    p.box(510, 330, 300, '累计 ≥ 1 − ε 或达到上限？', 3)
    p.line('M510 269V303')
    # The feedback carries the state. The decision enables the next update.
    p.line('M660 330H715V160H647', BLUE)
    p.text(691, 243, '否', 18, BLUE)
    p.text(686, 274, '再算', 17, BLUE)
    p.box(170, 245, 255, '保存各步 sₙ 与输出 yₙ', 5)
    p.line('M510 201H333V245H300')
    p.box(170, 330, 255, '末步权重 R 补足到 1', 3)
    p.line('M360 330H301')
    p.text(329, 311, '是', 17, BLUE)
    p.line('M170 269V303')
    p.box(170, 424, 255, '按权重分别求和', 2)
    p.line('M170 354V397')
    for y, label in [(401, '状态 → 下一个位置'), (466, '输出 → 当前预测')]:
        p.box(536, y, 310, label, 4, 44)
        p.line(f'M298 424H338V{y}H378')
    return 517


def universal(p):
    heading(p, 183, 90, '编码器  ·  三轮展开')
    heading(p, 557, 90, '共享模块  ·  一轮内部')
    for r in range(4):
        y = 460 - 105*r
        p.text(43, y, ['输入', '轮 1', '轮 2', '轮 3'][r], 17, BLUE)
        for i,x in enumerate((111,208,305)):
            p.box(x, y, 72, ['钥匙','红盒','书架'][i] if r==0 else f'h{"₁₂₃"[i]}({r})', 2 if r else 1, 42)
            if r<3:
                p.line(f'M{x} {y-21}v-62')
        if r:
            p.box(208, y+52, 276, '双向注意力 ＋ 变换  θ', 0, 39)
    p.line('M371 82V512','#cad9e7',False)
    for i, (name,c) in enumerate([('H 前一轮 ＋ 位置码 ＋ 轮次码',1),
                                   ('多头自注意力',0),('Add & Norm',3),
                                   ('FFN 或可分离卷积',1),('Add & Norm',3)]):
        y = 460 - 79*i
        p.box(550,y,286,name,c,44)
        if i:
            p.line(f'M550 {y+57}V{y+25}')
    for y in [302,144]:
        p.line(f'M550 {y+119}H728V{y}H696')
    p.text(208, 506, 'hᵢ(r) 表示位置 i 在第 r 轮的状态',17,BLUE)
    p.text(550, 506, '每个位置各有一个 d 维向量',17,BLUE)
    return 535


def albert(p):
    heading(p,185,93,'①  分解词表矩阵')
    heading(p,555,93,'②  固定深度，共用权重')
    for i,(label,c,w) in enumerate([('词元 ID',5,126),('查词表  V × 128',1,205),
                                     ('加入位置和句段信息',3,228),('投影  128 × 768',2,273),
                                     ('上下文输入  H₀  ·  768 维',4,320)]):
        y=469-85*i
        p.box(185,y,w,label,c)
        if i:
            p.line(f'M185 {y+61}v-34')
    p.line('M377 80V510','#cad9e7',False)
    for i,label in enumerate(['第 1 次调用','第 2 次调用','第 12 次调用']):
        y=[383,296,169][i]
        p.box(503,y,181,label,2)
        p.line(f'M632 {y}H596',BLUE)
    p.line('M503 442V410')
    p.text(503,464,'输入 H₀')
    p.line('M503 359V323')
    p.line('M503 272V249')
    p.text(503,231,'⋮',25)
    p.line('M503 220V196')
    p.line('M632 169V383',BLUE,False)
    p.line('M650 296H632',BLUE,False)
    p.box(695,296,90,'θ',3,68)
    p.text(695,233,'一份',18,BLUE)
    p.text(695,356,'参数',18,BLUE)
    p.text(550,512,'θ 包含注意力、FFN 与归一化参数',17,BLUE,346)
    return 540


def looped(p):
    heading(p,188,92,'每轮注入相同的提示 P')
    heading(p,559,92,'展开一次 Mθ')
    p.box(188,149,300,'取查询行 → 线性读出 ŷ',4)
    p.box(188,243,300,'Mθ  ·  1 层 / 8 头 / 256 维',0)
    p.line('M188 219V176')
    p.line('M188 199H20V350H155',BLUE)
    p.text(94,297,'更新草稿 Y',18,BLUE)
    p.box(188,350,60,'＋',3,50)
    p.line('M188 325V270')
    p.text(301,350,'初值 Y₀ = 0',18)
    p.line('M246 350H221')
    p.box(188,433,302,'题纸 P  ·  输入投影',1)
    p.line('M188 409V378',BLUE)
    for i,label in enumerate(['1','3','2','6','4']):
        x=60+i*64
        p.box(x,514,49,label,2 if i!=4 else 4,42)
        p.line(f'M{x} 493V460')
    p.text(188,562,'两组示例 ＋ 查询，答案留在序列外',17,BLUE,353)
    p.line('M373 80V574','#cad9e7',False)
    p.box(563,147,306,'残差 ＋ 前馈网络更新',1)
    p.box(563,234,306,'残差 ＋ 掩码自注意力更新',0)
    p.line('M563 210V174')
    p.text(563,298,'因果掩码  ·  蓝绿可读，灰色屏蔽',18,BLUE)
    for i,t in enumerate(['1','3','2','6','4']):
        p.text(453,365+40*i,t,18,BLUE)
        p.text(503+i*40,332,t,18,BLUE)
        for j in range(5):
            p.rect(503+j*40,365+i*40,35,35,5 if j>i else 4 if i==4 else 2,4)
    p.text(563,565,'末行 4 可读取全部已知数对',17,BLUE)
    return 594


def huginn(p):
    p.box(380,108,344,'词表投影 ＋ softmax → 下一个词',4)
    p.box(380,187,344,'Coda  ·  2 层 ＋ 归一化',1)
    p.line('M380 163V135')
    p.line('M380 251V214')
    p.text(478,232,'完成 r 轮后',17,BLUE)
    p.rect(380,312,430,122,2)
    heading(p,380,276,'共享核心  ·  4 层 ＋ RMSNorm')
    p.box(380,315,385,'因果注意力  ·  55 头 × 96 维',0,34)
    p.text(380,352,'门控 MLP  ·  中间宽度 17,920',18)
    p.line('M380 409V376')
    p.box(380,433,430,'适配器 A  ·  10,560 → 5,280',3)
    p.box(380,515,430,'按特征拼接  [ sᵣ , E ]',5)
    p.line('M380 491V460')
    p.line('M595 312H696V515H598',BLUE)
    p.text(644,394,'下一轮',18,BLUE)
    p.text(644,430,'新状态',18,BLUE)
    p.box(215,606,320,'Prelude  ·  2 层 → E',1)
    p.box(547,606,285,'初始状态 s₀  ·  高斯噪声',5)
    p.line('M215 582V542',BLUE)
    p.line('M547 582V542')
    p.text(85,486,'固定证据',18,BLUE)
    p.text(85,517,'每轮接入',18,BLUE)
    p.line('M215 564H85V540',BLUE,False)
    p.text(380,661,'每个位置各有 5,280 维的 E 和 5,280 维的状态',18,BLUE)
    return 690


def mor(p):
    heading(p,380,91,'位置  ·  自下而上读，灰色位置沿旁路保留')
    p.box(429,149,585,'独立末层  ·  每个位置接收各自最后一次更新的状态',4)
    p.box(429,503,585,'独立首层  ·  输入 A 到 F',1)
    for j,t in enumerate('ABCDEF'):
        x=189+j*96
        p.line(f'M{x} 479V176')
        for r,active in enumerate(['ABCDEF','BCEF','CF']):
            y=417-92*r
            p.box(x,y,74,t+' 更新' if t in active else '保留',2 if t in active else 5,46)
            if r<2:
                p.line(f'M{x} {y-23}v-43')
        p.line(f'M{x} 479V443')
    for i,k in enumerate([6,4,2]):
        y=417-92*i
        p.text(75,y-13,f'第 {i+1} 轮',18,BLUE,125,True)
        p.text(75,y+14,f'选 {k} 个',17)
    p.text(429,568,'路由器打分 → 选前 k 个 → 共享层计算 → 门控残差相加',18,BLUE,600)
    return 600


DRAW = {'adaptive-computation-time': act, 'universal-transformer': universal,
        'albert': albert, 'looped-transformer': looped, 'huginn': huginn,
        'mixture-of-recursions': mor}
