// Arte do jogo: sprites em pixel art, blocos e cenários de cada fase.
window.ART = (() => {
  const PAL = {
    k: '#1b1214', K: '#4a3530', w: '#ffffff', W: '#d8dce8',
    g: '#38b85c', G: '#1f7a3c',
    s: '#c98a62', S: '#a5683f', j: '#eab48e', J: '#c98d68',
    h: '#3e2518', H: '#6a442c', m: '#c9475a', M: '#7a2433',
    r: '#e8435a', R: '#a3203a', p: '#ff8fb1', P: '#ffd0de',
    b: '#2c2f4a', B: '#46507e', y: '#ffd34d', Y: '#e8962c', o: '#ff6a1f',
    e: '#1b1214', c: '#e6dfca', C: '#cdb58a', n: '#9a6232', N: '#5e3b24',
    t: '#5fe0d2', T: '#1f9c98', v: '#b6f04a', z: '#8a8a96', Z: '#4b4b58',
    x: '#f6f1e4', q: '#e9edf5',
    // papel pardo do baseado (claro, médio, sombra)
    a: '#d2a675', A: '#b3865a', u: '#8e6644',
  };

  const mk = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  function build(rows, pal) {
    const h = rows.length, w = Math.max(...rows.map((r) => r.length));
    const c = mk(w, h), x = c.getContext('2d');
    for (let j = 0; j < h; j++) {
      const r = rows[j];
      for (let i = 0; i < r.length; i++) {
        const ch = r[i];
        if (ch === '.' || ch === ' ') continue;
        const col = (pal && pal[ch]) || PAL[ch];
        if (!col) continue;
        x.fillStyle = col;
        x.fillRect(i, j, 1, 1);
      }
    }
    return c;
  }
  function flip(c) {
    const f = mk(c.width, c.height), x = f.getContext('2d');
    x.translate(c.width, 0);
    x.scale(-1, 1);
    x.drawImage(c, 0, 0);
    return f;
  }
  // contorno de 1px em volta do desenho (ajuda a enxergar em fundo escuro)
  function outline(c, color) {
    const w = c.width + 2, h = c.height + 2;
    const o = mk(w, h), x = o.getContext('2d');
    const src = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const solid = (i, j) => i >= 0 && j >= 0 && i < c.width && j < c.height && src[(j * c.width + i) * 4 + 3] > 0;
    x.fillStyle = color;
    for (let j = -1; j <= c.height; j++)
      for (let i = -1; i <= c.width; i++) {
        if (solid(i, j)) continue;
        if (solid(i - 1, j) || solid(i + 1, j) || solid(i, j - 1) || solid(i, j + 1)) x.fillRect(i + 1, j + 1, 1, 1);
      }
    x.drawImage(c, 1, 1);
    return o;
  }

  const S = {};
  function add(name, rows, opts = {}) {
    let c = build(rows, opts.pal);
    if (opts.outline) c = outline(c, opts.outline);
    S[name] = { r: c, l: flip(c), w: c.width, h: c.height };
  }

  // ---------------- Lalinda ----------------
  const LALI_HEAD = [
    '................',
    '.....kkkkkk.....',
    '...kkkkkkkkkk...',
    '..kkkkkkkkkkkk..',
    '..kkkKKkkkkkkk..',
    '..kkkkkssssssk..',
    '..kkkkssssssss..',
    '..kkkksesssess..',
    '..kkkksssSqsss..',
    '..kkkkpssssspS..',
    '..kkkkkssmmss...',
    '..kkkkkksssS....',
    '..kkkkkkkSs.....',
  ];
  const LALI_BODY = [
    '..kkkkgggggggg..',
    '..kkkggggggggs..',
    '..kkkgggGggggs..',
    '...kkgggGgggg...',
    '....kggggggggg..',
  ];
  const LALI_BODY_JUMP = [
    '..kkkkggggggggs.',
    '..kkkgggggggg.s.',
    '..kkkgggGgggg...',
    '...kkgggGgggg...',
    '....kggggggggg..',
  ];
  const LEGS = {
    idle: ['....bbbbbbbbb...', '....bbbbbbbbb...', '....bbbb.bbbb...', '....bbbb.bbbb...', '....www..wwww...', '...wwww..wwwww..'],
    run1: ['....bbbbbbbbb...', '...bbbbb.bbbb...', '..bbbb....bbbb..', '.bbb.......bbb..', 'wwww........www.', 'www..........ww.'],
    run2: ['....bbbbbbbbb...', '.....bbbbbbb....', '......bbbbb.....', '......bbbbb.....', '.....wwwwwww....', '.....wwwwwww....'],
    jump: ['....bbbbbbbbb...', '....bbbbbbbbbb..', '...bbbb...bbbb..', '..bbb......wwww.', '..www.......www.', '................'],
  };
  const LO = { outline: 'rgba(20,10,20,0.55)' };
  add('lali_idle', [...LALI_HEAD, ...LALI_BODY, ...LEGS.idle], LO);
  add('lali_run1', [...LALI_HEAD, ...LALI_BODY, ...LEGS.run1], LO);
  add('lali_run2', [...LALI_HEAD, ...LALI_BODY, ...LEGS.run2], LO);
  add('lali_jump', [...LALI_HEAD, ...LALI_BODY_JUMP, ...LEGS.jump], LO);

  // ---------------- João ----------------
  const JOAO_HEAD = [
    '................',
    '....hhHhhHh.....',
    '...hhhhhhhhHh...',
    '..hHhhhhhhhhhhh.',
    '..hhhhhhhhhhhhh.',
    '..hhhhjjjjjjhhh.',
    '..hhhjjjjjjjjhh.',
    '..hhjjejjjjejjh.',
    '..hhjjjjjJjjjj..',
    '...hjjjjjJJjjj..',
    '...jjjhhhhhhjj..',
    '...jjjjwwwwjjj..',
    '....jjjjjjjjj...',
    '......jJJj......',
  ];
  const JOAO_BODY = [
    '....ckkkkkkc....',
    '...cccZZZZccc...',
    '..ccccZZZZcccc..',
    '..jcccZZZZcccj..',
    '...cccZZZZccc...',
  ];
  const JLEGS = {
    idle: ['....BBBBBBBB....', '....BBBB.BBB....', '....BBB..BBB....', '....kkk..kkk....', '...kkkk..kkkk...'],
    w1: ['...BBBB..BBBB...', '..BBB......BBB..', '..BBB......BBB..', '.kkk........kkk.', '.kkkk.......kkkk'],
    w2: ['....BBBBBBBB....', '.....BBBBBB.....', '......BBBB......', '......kkkk......', '.....kkkkkk.....'],
  };
  add('joao_idle', [...JOAO_HEAD, ...JOAO_BODY, ...JLEGS.idle], LO);
  add('joao_w1', [...JOAO_HEAD, ...JOAO_BODY, ...JLEGS.w1], LO);
  add('joao_w2', [...JOAO_HEAD, ...JOAO_BODY, ...JLEGS.w2], LO);

  // João Fungador (boné + óculos escuros, versão chefão)
  const JB_HEAD = [
    '................',
    '....kkkkkkk.....',
    '...kkzzzzzkk....',
    '..kkkkkkkkkkk...',
    '..kkkkkkkkkkkkkk',
    '..hhhjjjjjjjh...',
    '..hhjjjjjjjjjh..',
    '..hjkkkkjkkkkjh.',
    '..hjkkkkjkkkkj..',
    '...jjjjjjJjjjj..',
    '...jjjhhhhhhjj..',
    '...jjjjwwwwjjj..',
    '....jjjjjjjjj...',
    '......jJJj......',
  ];
  const JB_BODY = [
    '....MMMMMMMM....',
    '...MMMMMMMMMM...',
    '..MMMMMMMMMMMM..',
    '..jMMMMMMMMMMj..',
    '...MMMMMMMMMM...',
  ];
  add('chefe1_a', [...JB_HEAD, ...JB_BODY, ...JLEGS.idle], LO);
  add('chefe1_b', [...JB_HEAD, ...JB_BODY, ...JLEGS.w1], LO);
  add('chefe1_c', [...JB_HEAD, ...JB_BODY, ...JLEGS.w2], LO);

  // ---------------- inimigos ----------------
  const NOSE_TOP = [
    '.......jj.......',
    '......jjjj......',
    '......jjjj......',
    '.....jjjjjj.....',
    '....jwwjjwwj....',
    '....jwejjwej....',
    '...jjjjjjjjjj...',
    '..jjjjjjjjjjjj..',
    '.jjjjjjjjjjjjjj.',
    '.jjJkkJjjJkkJjj.',
    '.jJkkkJjjJkkkJj.',
    '..JJJJJJJJJJJJ..',
    '...JJJJJJJJJJ...',
  ];
  add('nariz1', [...NOSE_TOP, '.....j....j.....', '....rr...rr.....', '...rrr..rrr.....'], LO);
  add('nariz2', [...NOSE_TOP, '....j......j....', '...rr......rr...', '..rrr......rrr..'], LO);
  add('narizinho', ['...jj...', '..jjjj..', '.jwjjwj.', '.jjjjjj.', 'jjjjjjjj', 'jkkJJkkj', '.JJJJJJ.'], LO);

  add('coracao', [
    '..rr....rr..',
    '.rrrr..rrrr.',
    'rrPrrrrrrrrr',
    'rPrrrrrrrrrr',
    'rrrwerrwerrr',
    'rrrwerrwerrr',
    '.rrrrRRrrrr.',
    '..rrrrrrrr..',
    '...rrrrrr...',
    '....rrrr....',
    '.....rr.....',
  ], LO);
  add('miniCoracao', ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..']);
  add('miniCoracaoRosa', ['.p.p.', 'ppppp', 'ppppp', '.ppp.', '..p..']);

  const CUP_LOW = [
    '......jj.jj.....',
    '......jj.jj.....',
    '................',
  ];
  add('cupido1', [
    'PP....yyyy....PP',
    'PwP..yyyyyy..PwP',
    'PwwP.yjjjjy.PwwP',
    '.PwwPjejjejPwwP.',
    '..PwPjjjjjjPwP..',
    '...PPjjppjjPP...',
    '.....jjjjjj.....',
    '....jjjjjjjjN...',
    '...jjjjjjjjj.N..',
    '....wwwwwwww.N..',
    '.....wwwwww.N...',
    ...CUP_LOW,
  ], LO);
  add('cupido2', [
    '......yyyy......',
    '.....yyyyyy.....',
    '.....yjjjjy.....',
    '.PP..jejjej..PP.',
    'PwwPPjjjjjjPPwwP',
    'PwwwPjjppjjPwwwP',
    '.PwwPjjjjjjPwwP.',
    '..PP.jjjjjjjN...',
    '...jjjjjjjjj.N..',
    '....wwwwwwww.N..',
    '.....wwwwww.N...',
    ...CUP_LOW,
  ], LO);
  add('flecha', [
    '..........r.',
    'ww.......rrr',
    '.NNNNNNNNrrr',
    'ww.......rrr',
    '..........r.',
  ], LO);

  add('boca', [
    '....rrr..rrr....',
    '..rrrrrrrrrrrr..',
    '.rrPrrrrrrrrrrr.',
    'rrwwwwwwwwwwwwrr',
    'rkkkkkkkkkkkkkkr',
    'rkkkkpppppkkkkkr',
    'rkkkpppppppkkkkr',
    'rrwwwwwwwwwwwwrr',
    '.rrrrrrrrrrrrrr.',
    '..RrrrrrrrrrrR..',
    '....RRRRRRRR....',
  ], LO);
  add('bocaFechada', [
    '................',
    '....rrr..rrr....',
    '..rrrrrrrrrrrr..',
    '.rrPrrrrrrrrrrr.',
    'rrrrrrrrrrrrrrrr',
    'RRRRRRRRRRRRRRRR',
    'rrrrrrrrrrrrrrrr',
    '.rrrrrrrrrrrrrr.',
    '..RrrrrrrrrrrR..',
    '....RRRRRRRR....',
    '................',
  ], LO);

  add('folha', [
    '......g......',
    '......g......',
    '.....ggg.....',
    '.g...ggg...g.',
    '.gg..ggg..gg.',
    '..gg.gGg.gg..',
    '..gggGgGggg..',
    'gg..ggGgg..gg',
    '.gggggGggggg.',
    '...gggGggg...',
    '......G......',
    '......G......',
    '......G......',
  ], { outline: 'rgba(10,40,15,0.8)' });

  // baseado rolando: papel pardo em cone (ponta fina arredondada), faixas da dobra do papel,
  // brasa torcida na ponta larga e fumacinha subindo
  add('baseado1', [
    '......................z.',
    '.....................z..',
    '......................z.',
    '.............aaaaaaaa...',
    '.....aaaaaAaaaaaAaaaaRo.',
    '.aaaaaaaaAAaaaaaAAaaaro.',
    '.AAAAAAAAuAAAAAAuAAAARo.',
    '.....uuuuuuuuAAAAAAAAr..',
    '.............uuuuuuuu...',
  ], LO);
  add('baseado2', [
    '.....................z..',
    '......................z.',
    '.....................z..',
    '.............aaaaaaaa...',
    '.....aaaaaAaaaaaAaaaaro.',
    '.aaaaaaaaAAaaaaaAAaaaRo.',
    '.AAAAAAAAuAAAAAAuAAAAro.',
    '.....uuuuuuuuAAAAAAAAR..',
    '.............uuuuuuuu...',
  ], LO);
  add('baseadoAmassado', [
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '.aaaaaAaaaaaaAaaaaaaaZZ.',
    '.uuuuuuuuuuuuuuuuuuuuZ..',
  ], LO);

  // ---------------- gatinho preto ----------------
  const GATO = [
    '.k.....k....',
    '.kk...kk....',
    '.kkkkkkk....',
    'kkvkkkvkk...',
    'kkkkpkkkk...',
    'WkkkkkkkW...',
    '.kkkkkkk...k',
    '.kkkkkkkk.k.',
    '.kkkkkkkkkk.',
    '.kkkkkkkk...',
    '.kk.kk.kk...',
  ];
  add('gato', GATO, { outline: 'rgba(255,255,255,0.85)' });
  add('gatoPisca', GATO.map((r, i) => (i === 3 ? 'kkkkkkkkk...' : r)), { outline: 'rgba(255,255,255,0.85)' });
  add('icoGato', ['k.....k.', 'kk...kk.', 'kkkkkkk.', 'kvkkkvk.', 'kkkpkkk.', '.kkkkk..'], { outline: 'rgba(255,255,255,0.9)' });
  add('infinito', ['.ww...ww.', 'w..w.w..w', 'w...w...w', 'w..w.w..w', '.ww...ww.'], { outline: '#1b1214' });
  add('icoLali', ['..kkkk..', '.kkkkkk.', 'kssssssk', 'ksessesk', 'kpsssspk', 'kksmmskk', 'kk.ss.kk', 'k......k'], { outline: 'rgba(255,255,255,0.9)' });

  // ---------------- coletáveis ----------------
  add('flor', ['..pp.pp..', '.pPPpPPp.', '.ppyyypp.', 'ppyyYyypp', '.ppyyypp.', '.pPPpPPp.', '..pp.pp..', '....g....', '...gg.g..', '....g....'], LO);
  add('carta', ['zzzzzzzzzz', 'zwzwwwwzwz', 'zwwzwwzwwz', 'zwwwrrwwwz', 'zwwrrrrwwz', 'zwwwrrwwwz', 'zwwwwwwwwz', 'zzzzzzzzzz'], LO);
  // carrapato (item da cachoeira): cabecinha, corpo oval e 8 perninhas
  add('carrapato', ['....RR....', '...RRRR...', 'N.nnnnnn.N', '.NnwnnwnN.', 'N.nnnnnn.N', '.NnnnnnnN.', 'N.nnnnnn.N', '..nnnnnn..', '...nnnn...'], LO);
  // cookie com gotas de chocolate (item da fase 5)
  add('cookie', ['...AAAA...', '.AaaaaaaA.', 'AaaNaaaaaA', 'AaaaaaNaaA', 'AaNaaaaaaA', 'AaaaaNaaaA', 'AaaaaaaaNA', '.AaNaaaaA.', '...AAAA...'], { ...LO, pal: { N: '#4a2a14' } });
  // xícara de matcha (item do brunch): xícara branca, matcha verde com desenho de leite, fumacinha e pires
  add('matcha', [
    '...W...W....',
    '....W...W...',
    '..qqqqqqq...',
    '.qvvvvvvvq..',
    '.qvvwwwvvqqq',
    '.qqvvvvvqq.q',
    '.qqqqqqqqq.q',
    '..qqqqqqqqq.',
    '...qqqqqq...',
    'WWWWWWWWWWW.',
  ], { ...LO, pal: { v: '#86c04e', q: '#fbfcff', W: '#c3cad6', w: '#f4f1e2' } });

  // ---------------- brunch: despertador, travesseiro e a Soneca Suprema ----------------
  const DESP_TOP = [
    '.yy......yy.',
    'yyyy.kk.yyyy',
    '.y.rrrrrr.y.',
    '..rwwwwwwr..',
    '.rwwwkwwwwr.',
    '.rwkwkwwkwr.',
    '.rwwwwwwwwr.',
    '.rwwwmmwwwr.',
    '..rwwwwwwr..',
    '...rrrrrr...',
  ];
  add('despertador1', [...DESP_TOP, '...k....k...', '..kk....kk..'], LO);
  add('despertador2', [...DESP_TOP, '....k..k....', '...kk..kk...'], LO);
  // travesseiro: formato clássico com as 4 pontas, fronha azul clarinha, sombra embaixo e carinha dormindo
  add('travesseiro', [
    'WWW............WWW',
    'WqqWWWWWWWWWWWWqqW',
    '.WqqqqqqqqqqqqqqW.',
    '.WqqqqqqqqqqqqqqW.',
    '.WqqkkqqqqqqkkqqW.',
    '.WqqqqqqppqqqqqqW.',
    '.WSqqqqqqqqqqqqSW.',
    '.WSSqqqqqqqqqqSSW.',
    'WSSWWWWWWWWWWWWSSW',
    'WWW............WWW',
  ], { ...LO, pal: { W: '#7f97c8', q: '#eef4ff', S: '#c4d4f0', p: '#ff9ab8' } });
  const SON_TOP = [
    '.yy..........yy.',
    'yyyy...kk...yyyy',
    '.yy.rrrrrrrr.yy.',
    '..rrwwwwwwwwrr..',
    '.rrwwwwkkwwwwrr.',
    '.rwwwwwkkwwwwwr.',
    'rwwwwwwkkwwwwwwr',
  ];
  const SON_BOT = [
    'rwwwwwwwwwwwwwwr',
    '.rwwwwwwwwwwwwr.',
    '.rrwwwwwwwwwwrr.',
    '..rrrrrrrrrrrr..',
    '...rrrrrrrrrr...',
    '...k........k...',
    '..kk........kk..',
    '.kkk........kkk.',
  ];
  add('soneca', [...SON_TOP, 'rwwkkwwkkwwkkwwr', 'rwwkkwwwwwwkkwwr', 'rwwwwwmmmmwwwwwr', ...SON_BOT], LO);
  add('sonecaDorme', [...SON_TOP, 'rwwwwwwkkwwwwwwr', 'rwkkkwwwwwwkkkwr', 'rwwwwwwmmwwwwwwr', ...SON_BOT], LO);
  add('sonecaToca', [...SON_TOP, 'rwkkkwwkkwwkkkwr', 'rwkkkwwwwwwkkkwr', 'rwwwwkkkkkkwwwwr', ...SON_BOT], LO);

  // ---------------- O Bolado Gigante ----------------
  const BOL_TOP = [
    '......o.......',
    '.....oyo......',
    '....rRoRr.....',
    '...zZzzzZz....',
    '..xxxxxxxxxx..',
    '..xxxxxxxxxx..',
  ];
  const BOL_MID = [
    '..xxxxxxxxxx..',
    '..xxxxmmxxxx..',
    'x..xxxxxxxx..x',
    '.xxxxgxxxgxxx.',
    '...xxxxxxxx...',
    '...xgxxxxxx...',
    '...xxxxxgxx...',
    '....xxxxxx....',
    '....xxgxxx....',
    '....xxxxxx....',
    '....xxxxxx....',
    '....CCCCCC....',
    '....CzCzCC....',
    '....CCCCCC....',
    '....CCCCCC....',
  ];
  const BOL_LEGS = ['...kk....kk...', '...kk....kk...', '..kkk....kkk..'];
  // o chefão também é de papel pardo, como os baseados da fase
  const BOL_PAL = { x: '#d2a675', g: '#b3865a', C: '#b3865a' };
  add('bolado', [...BOL_TOP, '..xZZxxxxZZx..', '..xwkxxxxwkx..', ...BOL_MID, ...BOL_LEGS], { ...LO, pal: BOL_PAL });
  add('boladoChapado', [
    '..............',
    '..............',
    '....ZzZzZ.....',
    '...zZzzzZz....',
    '..xxxxxxxxxx..',
    '..xxxxxxxxxx..',
    '..xZZZxxZZZx..',
    '..xrrkxxrrkx..',
    ...BOL_MID, ...BOL_LEGS,
  ], { ...LO, pal: BOL_PAL });
  add('mesa', [
    '..........................y.y...........',
    '.........................yCyCy..........',
    '..........................CyC...........',
    '...........................c............',
    '.....W..W..................c........W...',
    '.....WRRW.................ccc.......WRRW',
    '.....WRRW.................ccc.......WRRW',
    '......WW..................ccc........WW.',
    '.......W.....wwwwwww.......c....wwwwwww.',
    '.....yYYYYYYwrYgrYoYwYYYYYYYYYYYwnYgYrYw',
    '...yyYYYYYYYYwwwwwwwYYYYYYYYYYYYYwwwwwwwY',
    '..yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy',
    '...YYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYY.',
    '.....n........................n.........',
    '......n......................n..........',
    '.......n....................n...........',
    '........n..................n............',
    '.........n................n.............',
  ], LO);

  // ---------------- blocos (tiles) por tema ----------------
  function rng(seed) {
    return () => {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function tile(fn) {
    const c = mk(16, 16), x = c.getContext('2d');
    const P = (i, j, col) => { x.fillStyle = col; x.fillRect(i, j, 1, 1); };
    const R = (i, j, w, h, col) => { x.fillStyle = col; x.fillRect(i, j, w, h); };
    fn(P, R, x);
    return c;
  }
  function speckle(P, rnd, y0, y1, cols, n) {
    for (let k = 0; k < n; k++) P((rnd() * 16) | 0, y0 + ((rnd() * (y1 - y0)) | 0), cols[(rnd() * cols.length) | 0]);
  }

  function makeTiles(theme) {
    const rnd = rng(theme * 999 + 7);
    const T = {};
    if (theme === 1) {
      const dirt = (P, R) => { R(0, 0, 16, 16, '#8b5a2b'); speckle(P, rnd, 0, 16, ['#6e4420', '#a8743c', '#7a4c24'], 22); };
      T.fill = tile((P, R) => dirt(P, R));
      T.top = tile((P, R) => {
        dirt(P, R);
        R(0, 0, 16, 4, '#5cbf3e');
        R(0, 4, 16, 1, '#3f8f2c');
        for (let i = 0; i < 16; i += 3) P(i, 4 + (i % 2), '#3f8f2c');
        for (let i = 1; i < 16; i += 4) P(i, 0, '#8be05a');
        P(6, 1, '#ff9ec0'); P(13, 2, '#fff3a0');
      });
      T.block = tile((P, R) => {
        R(0, 0, 16, 16, '#a0652e'); R(0, 0, 16, 2, '#c98a48'); R(0, 15, 16, 1, '#5e3a1a');
        R(0, 0, 1, 16, '#5e3a1a'); R(15, 0, 1, 16, '#5e3a1a');
        R(1, 7, 14, 1, '#7a4a22'); R(5, 2, 1, 5, '#7a4a22'); R(10, 8, 1, 7, '#7a4a22');
        R(0, 0, 16, 1, '#5cbf3e'); P(3, 1, '#5cbf3e'); P(12, 1, '#5cbf3e');
      });
      T.oneway = tile((P, R) => {
        R(0, 2, 16, 4, '#7a4a24'); R(0, 2, 16, 1, '#a06a3a'); R(0, 5, 16, 1, '#4e2e14');
        R(2, 0, 4, 2, '#4caf3c'); R(10, 0, 3, 2, '#4caf3c'); P(7, 1, '#6fd04a');
      });
    } else if (theme === 2) {
      const brick = (P, R, y0) => {
        R(0, y0, 16, 16 - y0, '#4a2238');
        for (let y = y0; y < 16; y += 4) {
          R(0, y, 16, 1, '#2a1020');
          const off = ((y - y0) / 4) % 2 ? 4 : 0;
          for (let xx = off; xx < 16; xx += 8) R(xx, y, 1, 4, '#2a1020');
        }
        speckle(P, rnd, y0, 16, ['#5a2c46', '#3e1a30'], 10);
      };
      T.fill = tile((P, R) => brick(P, R, 0));
      T.top = tile((P, R) => {
        brick(P, R, 6);
        R(0, 0, 16, 6, '#8a5a36'); R(0, 0, 16, 1, '#c08a5a'); R(0, 5, 16, 1, '#4a2e1c');
        R(7, 1, 1, 4, '#5a3820'); R(15, 1, 1, 4, '#5a3820'); P(3, 3, '#6e4628'); P(11, 2, '#6e4628');
      });
      T.block = tile((P, R) => {
        R(0, 0, 16, 16, '#c07a30'); R(0, 0, 16, 1, '#e0a050'); R(0, 15, 16, 1, '#6a3c10');
        R(0, 0, 1, 16, '#6a3c10'); R(15, 0, 1, 16, '#6a3c10');
        R(1, 5, 14, 1, '#8a5218'); R(1, 10, 14, 1, '#8a5218');
        for (const [a, b] of [[3, 2], [8, 2], [12, 2]]) { R(a, b, 2, 2, '#e8e8f0'); P(a, b, '#ff5a5a'); }
      });
      T.oneway = tile((P, R) => {
        R(0, 0, 16, 4, '#6b3e26'); R(0, 0, 16, 1, '#a8683e'); R(0, 4, 16, 1, '#2a160c');
        P(2, 2, '#82502e'); P(9, 1, '#82502e');
      });
    } else if (theme === 3) {
      const rock = (P, R, y0) => {
        R(0, y0, 16, 16 - y0, '#9c6a44');
        for (let y = y0 + 3; y < 16; y += 5) R(0, y, 16, 1, '#7a4e32');
        speckle(P, rnd, y0, 16, ['#6e4630', '#b8804e', '#c08050', '#5a3a2a'], 26);
      };
      T.fill = tile((P, R) => rock(P, R, 0));
      T.top = tile((P, R) => {
        rock(P, R, 3);
        R(0, 0, 16, 3, '#d4b85a'); R(0, 3, 16, 1, '#a88c3a');
        for (let i = 0; i < 16; i += 2) P(i, (i * 7) % 3, '#e8d478');
        P(4, 3, '#a88c3a'); P(11, 4, '#a88c3a');
      });
      T.block = tile((P, R) => {
        R(1, 1, 14, 14, '#a8744a'); R(0, 2, 16, 12, '#a8744a'); R(2, 0, 12, 16, '#a8744a');
        R(2, 1, 10, 2, '#d09a68'); R(1, 3, 2, 6, '#c08a58');
        R(3, 14, 12, 1, '#6e4630'); R(14, 4, 1, 10, '#6e4630'); R(15, 6, 1, 6, '#5a3a28');
        P(7, 7, '#6e4630'); P(8, 8, '#6e4630'); P(10, 5, '#8a5a3a');
      });
      T.oneway = tile((P, R) => {
        R(0, 1, 16, 4, '#9a6a3a'); R(0, 1, 16, 1, '#c08a50'); R(0, 5, 16, 1, '#4e3018');
        R(5, 1, 1, 4, '#6e4a26'); R(11, 1, 1, 4, '#6e4a26');
      });
      T.water = [0, 1, 2, 3].map((f) => tile((P, R) => {
        R(0, 0, 16, 16, '#1fa8a0');
        for (let k = 0; k < 6; k++) P((k * 5 + f * 3) % 16, 4 + ((k * 7) % 11), '#46d0c4');
      }));
      T.waterTop = [0, 1, 2, 3].map((f) => tile((P, R) => {
        R(0, 3, 16, 13, '#2fc2b5');
        for (let i = 0; i < 16; i++) {
          const yy = 2 + Math.round(Math.sin((i + f * 4) * 0.4));
          R(i, yy, 1, 2, '#8ff0e4');
        }
        for (let k = 0; k < 4; k++) P((k * 4 + f * 2) % 16, 8 + ((k * 5) % 6), '#5fe0d2');
      }));
    } else if (theme === 5) {
      // brunch: pedrisco laranja (como o chão da foto), mesa de azulejo branco e cadeira de ferro preto
      const gravel = (P, R, y0, base) => {
        R(0, y0, 16, 16 - y0, base);
        speckle(P, rnd, y0, 16, ['#d98a52', '#8e4a26', '#e8a06a', '#6e3a1e', '#c4703a'], 40);
      };
      T.fill = tile((P, R) => gravel(P, R, 0, '#9a522c'));
      T.top = tile((P, R) => {
        gravel(P, R, 0, '#b8663a');
        R(0, 0, 16, 1, '#e3955c');
        for (let i = 0; i < 16; i += 3) P(i, 1, '#f0b07a');
        R(0, 6, 16, 10, '#a95c32');
        speckle(P, rnd, 6, 16, ['#d98a52', '#7a3e1e', '#c4703a'], 20);
      });
      T.block = tile((P, R) => {
        R(0, 0, 16, 16, '#f4f6f8');
        R(0, 7, 16, 1, '#c9ced6'); R(7, 0, 1, 16, '#c9ced6');
        R(0, 0, 16, 1, '#2a2a30'); R(0, 15, 16, 1, '#2a2a30'); R(0, 0, 1, 16, '#2a2a30'); R(15, 0, 1, 16, '#2a2a30');
        P(3, 3, '#ffffff'); P(11, 10, '#ffffff'); P(2, 11, '#e4e8ee');
      });
      T.oneway = tile((P, R) => {
        R(0, 0, 16, 4, '#2a2a30'); R(0, 0, 16, 1, '#55555f');
        for (let i = 1; i < 16; i += 2) P(i, 2, '#55555f');
        R(0, 4, 16, 1, '#111116');
      });
    } else {
      const dark = (P, R, y0) => {
        R(0, y0, 16, 16 - y0, '#3a2418');
        for (let y = y0 + 2; y < 16; y += 6) R(0, y, 16, 1, '#2a180e');
        speckle(P, rnd, y0, 16, ['#4a2e1e', '#30200f'], 8);
      };
      T.fill = tile((P, R) => dark(P, R, 0));
      T.top = tile((P, R) => {
        dark(P, R, 7);
        R(0, 0, 16, 7, '#b07a3e'); R(0, 0, 16, 1, '#e0aa66'); R(0, 6, 16, 1, '#6a4420');
        for (let i = 0; i < 16; i += 4) { R(i, 1, 1, 5, '#8a5a2a'); P(i + 2, 3, '#c48a4a'); }
      });
      T.block = tile((P, R) => {
        const books = [['#b03a3a', '#7a2020'], ['#2f8a4a', '#1a5a2e'], ['#3a5aa8', '#22397a'], ['#d0a030', '#9a7018']];
        books.forEach(([c1, c2], i) => {
          const y = i * 4, inset = [0, 1, 0, 2][i];
          R(inset, y, 16 - inset - (i % 2), 4, c1); R(inset, y + 3, 16 - inset - (i % 2), 1, c2);
          R(inset + 2, y + 1, 2, 1, '#f0e6d0'); R(inset + 10, y + 1, 1, 2, c2);
        });
      });
      T.oneway = tile((P, R) => {
        R(0, 0, 16, 4, '#5a3620'); R(0, 0, 16, 1, '#8a5a36'); R(0, 4, 16, 1, '#1e120a');
        R(7, 5, 2, 3, '#2a180e');
      });
    }
    return T;
  }

  // ---------------- cenários de fundo ----------------
  const LW = 512;
  function layer(h, fn) {
    const c = mk(LW, h), x = c.getContext('2d');
    // desenha com "wrap" para o fundo repetir sem emenda
    const wrap = (f) => { f(x, 0); x.save(); x.translate(-LW, 0); f(x, -LW); x.restore(); x.save(); x.translate(LW, 0); f(x, LW); x.restore(); };
    fn(x, wrap);
    return c;
  }
  function circle(x, cx, cy, r, col) {
    x.fillStyle = col;
    x.beginPath();
    x.arc(Math.round(cx), Math.round(cy), r, 0, Math.PI * 2);
    x.fill();
  }

  function makeBackground(theme, VH) {
    const rnd = rng(theme * 31 + 3);
    const L = [];
    const B = { theme, layers: L, parts: [] };

    if (theme === 1) {
      B.sky = ['#2a6be0', '#5c9cf5', '#9cc8ff'];
      L.push({ f: 0.06, c: layer(VH, (x) => {
        for (let i = 0; i < 6; i++) {
          const cx = i * 90 + rnd() * 40, cy = 18 + rnd() * 50;
          for (let k = 0; k < 5; k++) circle(x, cx + k * 9 - 18, cy + (k % 2) * 3, 8 + rnd() * 6, 'rgba(255,255,255,0.92)');
        }
      }) });
      L.push({ f: 0.22, c: layer(VH, (x, wrap) => wrap((x) => {
        const r2 = rng(51);
        for (let i = 0; i < 12; i++) {
          const cx = i * 44 + r2() * 20, top = 105 + r2() * 30;
          x.fillStyle = '#3a2a1c'; x.fillRect(cx - 2, top + 10, 4, VH);
          circle(x, cx, top, 22 + r2() * 8, '#2f6b3a');
          circle(x, cx - 14, top + 12, 16, '#2f6b3a');
          circle(x, cx + 14, top + 10, 16, '#2f6b3a');
        }
        x.fillStyle = '#2f6b3a'; x.fillRect(0, 150, LW, VH);
      })) });
      L.push({ f: 0.45, c: layer(VH, (x, wrap) => wrap((x) => {
        const r2 = rng(77);
        for (let i = 0; i < 6; i++) {
          const cx = i * 88 + r2() * 30, top = 70 + r2() * 30;
          x.fillStyle = '#4a2e1a'; x.fillRect(cx - 3, top + 20, 7, VH);
          x.fillStyle = '#3a2414'; x.fillRect(cx + 2, top + 20, 2, VH);
          circle(x, cx, top, 26, '#3e8e3e');
          circle(x, cx - 20, top + 14, 18, '#3e8e3e');
          circle(x, cx + 20, top + 12, 18, '#3e8e3e');
          circle(x, cx - 6, top - 8, 12, '#5aac45');
          circle(x, cx + 12, top + 2, 8, '#5aac45');
        }
        x.fillStyle = '#3e8e3e'; x.fillRect(0, 175, LW, VH);
      })) });
      B.sun = true;
      B.particle = 'cheiro';
    } else if (theme === 2) {
      B.sky = ['#0c1a4e', '#22408e', '#4f6fc4'];
      L.push({ f: 0.02, c: layer(VH, (x) => {
        for (let i = 0; i < 70; i++) { x.fillStyle = rnd() > 0.7 ? '#fff6d0' : '#cfd8ff'; x.fillRect((rnd() * LW) | 0, (rnd() * 120) | 0, 1, 1); }
      }) });
      L.push({ f: 0.06, c: layer(VH, (x) => {
        for (let i = 0; i < 5; i++) {
          const cx = i * 110 + rnd() * 30, cy = 30 + rnd() * 60;
          for (let k = 0; k < 6; k++) circle(x, cx + k * 10, cy + Math.sin(k) * 3, 7 + rnd() * 5, 'rgba(150,170,230,0.45)');
        }
      }) });
      L.push({ f: 0.15, c: layer(VH, (x) => {
        x.fillStyle = '#c4a096';
        x.beginPath(); x.moveTo(330, 0); x.lineTo(420, 0); x.lineTo(512, 160); x.lineTo(512, VH); x.lineTo(470, VH); x.closePath(); x.fill();
        x.fillStyle = '#a88078';
        x.beginPath(); x.moveTo(330, 0); x.lineTo(345, 0); x.lineTo(480, VH); x.lineTo(470, VH); x.closePath(); x.fill();
      }) });
      L.push({ f: 0.3, c: layer(VH, (x, wrap) => wrap((x) => {
        const r2 = rng(9);
        let cx = 0;
        while (cx < LW) {
          const w = 20 + r2() * 30, h = 40 + r2() * 70;
          x.fillStyle = '#141c40'; x.fillRect(cx, VH - 40 - h, w, h + 40);
          for (let wy = VH - 36 - h; wy < VH - 40; wy += 6)
            for (let wx = cx + 3; wx < cx + w - 3; wx += 5) if (r2() > 0.55) { x.fillStyle = r2() > 0.3 ? '#ffd36b' : '#ff9ec8'; x.fillRect(wx, wy, 2, 2); }
          cx += w + 4 + r2() * 10;
        }
      })) });
      L.push({ f: 0.5, c: layer(VH, (x, wrap) => wrap((x) => {
        x.fillStyle = '#3a2216'; x.fillRect(0, 150, LW, VH);
        for (let i = 0; i < LW; i += 12) { x.fillStyle = '#2a170e'; x.fillRect(i, 150, 1, VH); }
        x.fillStyle = '#5a3828'; x.fillRect(0, 150, LW, 2);
        for (let seg = 0; seg < 4; seg++) {
          const x0 = seg * 128, x1 = x0 + 128;
          x.strokeStyle = '#1a1210'; x.lineWidth = 1; x.beginPath();
          for (let t = 0; t <= 1.0001; t += 0.05) { const px = x0 + (x1 - x0) * t, py = 55 + Math.sin(t * Math.PI) * 26; t === 0 ? x.moveTo(px, py) : x.lineTo(px, py); }
          x.stroke();
          for (let t = 0.08; t < 1; t += 0.12) {
            const px = x0 + (x1 - x0) * t, py = 55 + Math.sin(t * Math.PI) * 26;
            circle(x, px, py + 3, 5, 'rgba(255,214,120,0.18)');
            x.fillStyle = '#ffe08a'; x.fillRect(Math.round(px) - 1, Math.round(py) + 1, 3, 4);
          }
        }
      })) });
      B.particle = 'coracao';
    } else if (theme === 3) {
      B.sky = ['#2f84e0', '#5fa8f0', '#b5dcff'];
      L.push({ f: 0.06, c: layer(VH, (x) => {
        for (let i = 0; i < 5; i++) {
          const cx = i * 110 + rnd() * 40, cy = 16 + rnd() * 40;
          for (let k = 0; k < 5; k++) circle(x, cx + k * 9, cy + (k % 2) * 3, 7 + rnd() * 6, 'rgba(255,255,255,0.95)');
        }
      }) });
      L.push({ f: 0.15, c: layer(VH, (x, wrap) => wrap((x) => {
        x.fillStyle = '#c8a35c';
        x.beginPath(); x.moveTo(0, VH);
        for (let i = 0; i <= LW; i += 8) x.lineTo(i, 105 + Math.sin(i / 60) * 14 + Math.sin(i / 23) * 5);
        x.lineTo(LW, VH); x.fill();
        const r2 = rng(21);
        for (let i = 0; i < 30; i++) {
          const px = r2() * LW, py = 105 + Math.sin(px / 60) * 14 + Math.sin(px / 23) * 5;
          x.fillStyle = '#6a5a2a'; x.fillRect(px | 0, (py - 8) | 0, 1, 8);
          circle(x, px, py - 10, 3 + r2() * 2, r2() > 0.5 ? '#6b8a3a' : '#8a9a48');
        }
      })) });
      L.push({ f: 0.32, c: layer(VH, (x, wrap) => wrap((x) => {
        const r2 = rng(33);
        let cx = 0;
        while (cx < LW) {
          const w = 30 + r2() * 30, top = 125 + r2() * 25;
          x.fillStyle = ['#8a5a3a', '#6e4630', '#9a6a44'][(r2() * 3) | 0];
          x.fillRect(cx, top, w + 2, VH);
          x.fillStyle = '#5a3a28'; x.fillRect(cx, top + 8 + ((r2() * 10) | 0), w, 2);
          x.fillStyle = '#c9b25a'; x.fillRect(cx, top - 2, w + 2, 3);
          if (r2() > 0.5) { x.fillStyle = '#4a3a20'; x.fillRect(cx + w / 2, top - 14, 1, 12); circle(x, cx + w / 2, top - 15, 5, '#6b8f3a'); }
          cx += w;
        }
        x.fillStyle = '#e8fbff'; x.fillRect(250, 120, 18, VH);
        x.fillStyle = '#2fc2b5'; x.fillRect(0, 196, LW, VH);
      })) });
      B.waterfall = { lx: 250, w: 18, top: 120, f: 0.32 };
      B.particle = 'brilho';
    } else if (theme === 5) {
      // brunch: manhã de sol num café com jardim
      B.sky = ['#8fd0f5', '#c9ecff', '#fff1d6'];
      L.push({ f: 0.08, c: layer(VH, (x, wrap) => wrap((x) => {
        const r2 = rng(61);
        for (let i = 0; i < 9; i++) {
          const cx = i * 58 + r2() * 20;
          x.fillStyle = '#5a3a22'; x.fillRect(cx - 3, 40, 6, VH);
          for (let k = 0; k < 4; k++) circle(x, cx + (r2() - 0.5) * 50, 18 + r2() * 30, 22 + r2() * 10, k % 2 ? '#3f7a3a' : '#4f8f42');
        }
        x.fillStyle = '#3f7a3a'; x.fillRect(0, 0, LW, 14);
        for (let i = 0; i < 40; i++) circle(x, r2() * LW, 10 + r2() * 50, 3 + r2() * 4, 'rgba(255,240,170,0.35)');
      })) });
      L.push({ f: 0.3, c: layer(VH, (x, wrap) => wrap((x) => {
        // fachada do café
        const fx = 60;
        x.fillStyle = '#f3e3c8'; x.fillRect(fx, 74, 170, 120);
        x.fillStyle = '#e2cfae'; x.fillRect(fx, 74, 170, 4);
        x.fillStyle = '#3a2a20'; x.fillRect(fx + 14, 116, 60, 50); x.fillRect(fx + 100, 112, 32, 82);
        x.fillStyle = 'rgba(255,214,140,0.55)'; x.fillRect(fx + 16, 118, 56, 46);
        x.fillStyle = '#3a2a20'; x.fillRect(fx + 43, 116, 2, 50); x.fillRect(fx + 14, 140, 60, 2);
        x.fillStyle = '#c9a26a'; x.fillRect(fx + 126, 150, 3, 3);
        for (let i = 0; i < 17; i++) { x.fillStyle = i % 2 ? '#f4f6f8' : '#2f9e55'; x.fillRect(fx - 4 + i * 10.5, 96, 11, 12); circle(x, fx + 1 + i * 10.5, 108, 5, i % 2 ? '#f4f6f8' : '#2f9e55'); }
        x.fillStyle = '#2a2a30'; x.fillRect(fx + 40, 80, 90, 14);
        x.font = '8px "Press Start 2P", monospace'; x.textBaseline = 'top';
        x.fillStyle = '#ffd34d'; x.fillText('BRUNCH', fx + 61, 83);
        // vasos com plantas
        for (const px of [fx - 20, fx + 186, 330, 460]) {
          x.fillStyle = '#b8663a'; x.fillRect(px, 168, 14, 12); x.fillStyle = '#8e4a26'; x.fillRect(px, 168, 14, 2);
          circle(x, px + 7, 160, 10, '#3f8f3a'); circle(x, px + 2, 156, 6, '#56a84a'); circle(x, px + 12, 154, 5, '#2f7a33');
        }
        // mesas de azulejo e cadeiras de ferro
        for (const tx of [280, 400]) {
          x.fillStyle = '#2a2a30'; x.fillRect(tx, 150, 40, 3); x.fillRect(tx + 3, 153, 2, 30); x.fillRect(tx + 35, 153, 2, 30);
          x.fillStyle = '#f4f6f8'; x.fillRect(tx + 1, 147, 38, 3);
          x.fillStyle = '#2a2a30'; x.fillRect(tx - 14, 140, 2, 43); x.fillRect(tx - 14, 160, 12, 2); x.fillRect(tx - 4, 160, 2, 23);
          x.fillRect(tx + 52, 140, 2, 43); x.fillRect(tx + 42, 160, 12, 2); x.fillRect(tx + 42, 160, 2, 23);
          x.fillStyle = '#f4f6f8'; x.fillRect(tx + 8, 143, 5, 4); x.fillStyle = '#c4703a'; x.fillRect(tx + 9, 143, 3, 1);
        }
        x.fillStyle = '#c4703a'; x.fillRect(0, 183, LW, VH);
      })) });
      B.particle = 'folhinha';
    } else {
      B.sky = ['#24150c', '#3c2416', '#5a3a22'];
      L.push({ f: 0.12, c: layer(VH, (x, wrap) => wrap((x) => {
        for (let i = 0; i < 4; i++) {
          const x0 = i * 128 + 14;
          x.fillStyle = '#0e0a0c'; x.fillRect(x0, 20, 100, 150);
          x.fillStyle = '#2a1a10'; x.fillRect(x0 - 3, 17, 106, 4); x.fillRect(x0 - 3, 168, 106, 4);
          x.fillRect(x0 + 48, 20, 4, 150); x.fillRect(x0 - 3, 17, 4, 155); x.fillRect(x0 + 99, 17, 4, 155);
          x.fillStyle = 'rgba(255,220,160,0.07)';
          x.beginPath(); x.moveTo(x0 + 10, 30); x.lineTo(x0 + 30, 30); x.lineTo(x0 + 5, 120); x.lineTo(x0 - 0, 120); x.fill();
          circle(x, x0 + 76, 60, 3, 'rgba(255,210,140,0.35)');
        }
      })) });
      L.push({ f: 0.4, c: layer(VH, (x, wrap) => wrap((x) => {
        x.fillStyle = '#2a1a10'; x.fillRect(0, 150, LW, VH);
        x.fillStyle = '#4a2e1c'; x.fillRect(20, 118, 70, 4); x.fillRect(300, 108, 80, 4);
        x.fillStyle = '#f0e6d0'; x.fillRect(30, 104, 6, 14);
        x.fillStyle = '#d8b878';
        for (let i = 0; i < 14; i++) { x.fillRect(33 + Math.cos(i) * 8, 92 + Math.sin(i * 1.7) * 7, 1, 1); x.fillRect(33 + Math.cos(i * 2) * 5, 96 + Math.sin(i) * 5, 2, 1); }
        x.fillStyle = '#e8743a'; x.fillRect(60, 108, 14, 10); x.fillStyle = '#b04a1a'; x.fillRect(62, 110, 10, 6);
        x.fillStyle = '#3a0a14'; x.fillRect(320, 86, 6, 22); x.fillRect(322, 80, 2, 6);
        x.fillStyle = '#2f8a4a'; x.fillRect(345, 94, 10, 14);
        circle(x, 350, 88, 9, '#3a9a4a'); circle(x, 344, 84, 6, '#2f7a3c');
        x.fillStyle = '#b88a50'; x.fillRect(180, 160, 4, 40);
        circle(x, 182, 150, 16, 'rgba(255,190,90,0.25)');
        x.fillStyle = '#ffd08a'; x.fillRect(176, 146, 12, 10);
      })) });
      B.lamp = true;
      B.particle = 'fumaca';
    }
    return B;
  }

  function drawBackground(ctx, B, camX, t, VW, VH) {
    const g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, B.sky[0]);
    g.addColorStop(0.55, B.sky[1]);
    g.addColorStop(1, B.sky[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VW, VH);
    if (B.sun) {
      const sx = VW - 56, sy = 32;
      circle(ctx, sx, sy, 26 + Math.sin(t * 0.03) * 2, 'rgba(255,250,200,0.18)');
      circle(ctx, sx, sy, 18, 'rgba(255,250,210,0.35)');
      circle(ctx, sx, sy, 11, '#fffbe0');
    }
    if (B.lamp) {
      const rg = ctx.createRadialGradient(70, 30, 4, 70, 30, 170);
      rg.addColorStop(0, 'rgba(255,214,140,0.45)');
      rg.addColorStop(1, 'rgba(255,214,140,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, VW, VH);
    }
    for (const ly of B.layers) {
      const off = -(((camX * ly.f) % LW) + LW) % LW;
      for (let x = off; x < VW; x += LW) ctx.drawImage(ly.c, Math.round(x), 0);
      if (B.waterfall && ly.f === B.waterfall.f) {
        const wf = B.waterfall;
        for (let x = off; x < VW; x += LW) {
          const wx = Math.round(x + wf.lx);
          if (wx < -wf.w || wx > VW) continue;
          ctx.fillStyle = '#9feff0';
          for (let k = 0; k < 6; k++) {
            const yy = wf.top + ((t * 1.5 + k * 17) % (196 - wf.top));
            ctx.fillRect(wx + 2 + ((k * 5) % (wf.w - 4)), Math.round(yy), 2, 7);
          }
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          for (let k = 0; k < 5; k++) circle(ctx, wx + wf.w / 2 + Math.sin(t * 0.1 + k) * 10, 196 + Math.sin(t * 0.13 + k * 2) * 2, 3, 'rgba(255,255,255,0.75)');
        }
      }
    }
  }

  // ---------------- desenhos procedurais ----------------
  function drawTongue(ctx, x, baseY, ext, t) {
    const H = Math.round(30 * ext);
    if (H > 0) {
      const sway = Math.round(Math.sin(t * 0.25) * 1.5 * ext);
      ctx.fillStyle = '#ff7fa0';
      ctx.fillRect(x - 4 + sway, baseY - H + 3, 9, H - 3);
      ctx.fillRect(x - 3 + sway, baseY - H + 1, 7, 2);
      ctx.fillRect(x - 2 + sway, baseY - H, 5, 1);
      ctx.fillStyle = '#e0507a';
      ctx.fillRect(x + sway, baseY - H + 4, 1, H - 6);
      ctx.fillStyle = '#ffc0d0';
      ctx.fillRect(x - 3 + sway, baseY - H + 3, 1, Math.max(1, H - 8));
    }
    ctx.fillStyle = '#a3203a';
    ctx.fillRect(x - 8, baseY - 3, 17, 3);
    ctx.fillStyle = '#e8435a';
    ctx.fillRect(x - 7, baseY - 5, 15, 3);
    ctx.fillRect(x - 6, baseY - 6, 5, 1);
    ctx.fillRect(x + 2, baseY - 6, 5, 1);
    ctx.fillStyle = '#ff9ab0';
    ctx.fillRect(x - 5, baseY - 5, 2, 1);
    ctx.fillStyle = '#1b1214';
    ctx.fillRect(x - 5, baseY - 2, 11, 1);
  }
  function drawSmoke(ctx, x, y, t, s = 1, face = true) {
    const a = 0.82;
    const puffs = [[-7, 1, 6], [0, -2, 8], [8, 0, 6], [-2, 4, 6], [5, 4, 5]];
    for (const [dx, dy, r] of puffs) circle(ctx, x + dx * s + Math.sin(t * 0.05 + dx) * 1.2, y + dy * s, r * s, `rgba(120,128,120,${a})`);
    for (const [dx, dy, r] of puffs) circle(ctx, x + dx * s - 1, y + dy * s - 1, (r - 2) * s, `rgba(205,214,200,${a})`);
    if (face) {
      ctx.fillStyle = '#3a3a3a';
      ctx.fillRect(Math.round(x - 4 * s), Math.round(y), 3, 1);
      ctx.fillRect(Math.round(x + 2 * s), Math.round(y), 3, 1);
      ctx.fillStyle = '#c0304a';
      ctx.fillRect(Math.round(x - 1), Math.round(y + 4 * s), 3, 1);
    }
  }
  function drawCheckpoint(ctx, x, y, active, t) {
    ctx.fillStyle = '#4b4b58';
    ctx.fillRect(x, y - 34, 2, 34);
    ctx.fillStyle = '#e9edf5';
    ctx.fillRect(x, y - 34, 1, 34);
    const fy = active ? y - 34 : y - 14;
    const wave = Math.round(Math.sin(t * 0.15));
    ctx.fillStyle = active ? '#38b85c' : '#9a9aa6';
    ctx.fillRect(x + 2, fy, 13, 9 + wave);
    ctx.fillStyle = active ? '#1f7a3c' : '#6a6a76';
    ctx.fillRect(x + 2, fy + 8 + wave, 13, 1);
    if (active) {
      ctx.fillStyle = '#1b1214';
      ctx.fillRect(x + 6, fy + 2, 1, 1); ctx.fillRect(x + 10, fy + 2, 1, 1);
      ctx.fillRect(x + 5, fy + 3, 7, 4);
      ctx.fillStyle = '#b6f04a';
      ctx.fillRect(x + 6, fy + 4, 1, 1); ctx.fillRect(x + 10, fy + 4, 1, 1);
    }
  }
  function drawStars(ctx, cx, cy, t) {
    for (let i = 0; i < 3; i++) {
      const a = t * 0.12 + (i * Math.PI * 2) / 3;
      const px = Math.round(cx + Math.cos(a) * 12), py = Math.round(cy + Math.sin(a) * 4);
      ctx.fillStyle = '#ffd34d';
      ctx.fillRect(px - 1, py, 3, 1);
      ctx.fillRect(px, py - 1, 1, 3);
    }
  }
  function wrapText(ctx, text, maxW) {
    const words = text.split(' '), lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }
  function drawBubble(ctx, x, y, text, VW) {
    ctx.font = '8px "Press Start 2P", monospace';
    const lines = wrapText(ctx, text, 150);
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 10;
    const h = lines.length * 11 + 7;
    let bx = Math.round(x - w / 2);
    bx = Math.max(4, Math.min(VW - w - 4, bx));
    const by = Math.round(y - h - 6);
    ctx.fillStyle = '#1b1214';
    ctx.fillRect(bx - 1, by - 1, w + 2, h + 2);
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(bx, by, w, h);
    const tx = Math.max(bx + 4, Math.min(bx + w - 8, Math.round(x - 3)));
    ctx.fillStyle = '#1b1214';
    ctx.fillRect(tx, by + h + 1, 6, 1); ctx.fillRect(tx + 1, by + h + 2, 4, 1); ctx.fillRect(tx + 2, by + h + 3, 2, 1);
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(tx + 1, by + h, 4, 1); ctx.fillRect(tx + 2, by + h + 1, 2, 1);
    ctx.fillStyle = '#1b1214';
    ctx.textBaseline = 'top';
    lines.forEach((l, i) => ctx.fillText(l, bx + 5, by + 5 + i * 11));
  }
  function textOutline(ctx, text, x, y, color = '#fff', out = '#1b1214', align = 'left') {
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.fillStyle = out;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) ctx.fillText(text, x + dx, y + dy);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.textAlign = 'left';
  }
  function iconURL(name, scale = 4) {
    const s = S[name];
    const c = mk(s.w * scale, s.h * scale), x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(s.r, 0, 0, s.w * scale, s.h * scale);
    return c.toDataURL();
  }

  // balão de reclamação (inimigo do brunch). x,y = canto superior esquerdo; largura = 8 por letra + 6
  function drawComplaint(ctx, x, y, text, t) {
    const w = text.length * 8 + 6, h = 13;
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = '#1b1214';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillRect(x + 2, y + h + 1, 4, 2);
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(x, y, w, h);
    ctx.fillRect(x + 3, y + h, 2, 2);
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = (t >> 4) % 2 ? '#c0304a' : '#a3203a';
    ctx.fillText(text, x + 3, y + 3);
  }
  // onda sonora do despertador gigante, correndo pelo chão
  function drawWave(ctx, x, y, dir, t) {
    x = Math.round(x); y = Math.round(y);
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = k === 0 ? '#ffd34d' : k === 1 ? '#ffe98a' : '#fff6c0';
      const hh = 10 - k * 2;
      ctx.fillRect(x - dir * k * 3, y + (10 - hh), 2, hh);
      ctx.fillRect(x - dir * k * 3 + dir, y + (10 - hh) - 1, 1, 1);
    }
  }
  // mesa de brunch que aparece no fim da fase do brunch (cx = centro, gy = chão)
  function drawMesaBrunch(ctx, cx, gy) {
    cx = Math.round(cx);
    ctx.fillStyle = '#2a2a30';
    ctx.fillRect(cx - 23, gy - 19, 46, 3);
    ctx.fillRect(cx - 20, gy - 16, 2, 16);
    ctx.fillRect(cx + 18, gy - 16, 2, 16);
    ctx.fillStyle = '#f4f6f8';
    ctx.fillRect(cx - 22, gy - 22, 44, 3);
    ctx.fillStyle = '#c9ced6';
    for (let i = -16; i < 22; i += 8) ctx.fillRect(cx + i, gy - 22, 1, 3);
    // café com arte no leite
    ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 18, gy - 28, 6, 6); ctx.fillRect(cx - 12, gy - 27, 2, 3);
    ctx.fillStyle = '#c08a5a'; ctx.fillRect(cx - 17, gy - 28, 4, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(cx - 16, gy - 31, 1, 2); ctx.fillRect(cx - 15, gy - 33, 1, 2);
    // prato com torrada de abacate
    ctx.fillStyle = '#d8dce8'; ctx.fillRect(cx - 7, gy - 24, 14, 2);
    ctx.fillStyle = '#9a6232'; ctx.fillRect(cx - 5, gy - 27, 10, 3);
    ctx.fillStyle = '#7cc04a'; ctx.fillRect(cx - 4, gy - 28, 8, 2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 2, gy - 28, 1, 1); ctx.fillRect(cx + 2, gy - 28, 1, 1);
    // tigelinha de homus com azeite e matcha
    ctx.fillStyle = '#c3cad6'; ctx.fillRect(cx + 7, gy - 25, 9, 3);
    ctx.fillStyle = '#e8d3a0'; ctx.fillRect(cx + 8, gy - 26, 7, 1);
    ctx.fillStyle = '#d9a54a'; ctx.fillRect(cx + 10, gy - 26, 2, 1);
    ctx.fillStyle = '#7cc04a'; ctx.fillRect(cx + 13, gy - 26, 1, 1);
    ctx.drawImage(S.matcha.r, cx + 15, gy - 34);
  }

  return { S, makeTiles, makeBackground, drawBackground, drawTongue, drawSmoke, drawCheckpoint, drawStars, drawBubble, textOutline, iconURL, circle, drawComplaint, drawWave, drawMesaBrunch };
})();
