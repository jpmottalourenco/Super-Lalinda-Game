// Super Lalinda World — motor do jogo
(() => {
  'use strict';
  const TX = window.TEXTOS, ART = window.ART, AUD = window.AUDIO, LEVELS = window.LEVELS;
  const S = ART.S;
  const TILE = 16, VH = 224, ROWS = 14, GROUND = 192;
  const params = new URLSearchParams(location.search);
  const GOD = params.has('god');
  let VW = 400;

  const cv = document.getElementById('tela');
  const ctx = cv.getContext('2d');
  const ov = document.getElementById('overlay');
  const touchUI = document.getElementById('touch');
  const btnPausa = document.getElementById('btnPausa');
  const isTouch = params.has('toque') || window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const sgn = (v) => (v < 0 ? -1 : 1);
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  // A fonte pixelada não tem maiúsculas acentuadas (só o Ç), então tira o acento nos títulos.
  const UP = (s) => String(s).toUpperCase().split('Ç').map((p) => p.normalize('NFD').replace(/[̀-ͯ]/g, '')).join('Ç');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ------------------------------------------------------------ progresso salvo
  const SAVE_KEY = 'superLalinda.v2';
  const NF = LEVELS.length; // número de fases
  const defSave = () => ({ unlocked: 1, cats: {}, deaths: 0, cleared: Array(NF).fill(false), vol: 1, dif: 1 });
  let save = defSave();
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s) save = Object.assign(defSave(), s);
    // quem tinha salvo "som desligado" na versão antiga continua no mudo
    if (s && s.vol === undefined && s.muted) save.vol = 0;
    delete save.muted;
    // garante uma posição por fase (caso o número de fases mude)
    save.cleared = Array.from({ length: NF }, (_, i) => !!(save.cleared || [])[i]);
  } catch (e) { /* sem armazenamento: segue sem salvar */ }
  const writeSave = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ok */ } };
  // volume em 5 níveis: mudo, 25%, 50%, 75% e 100%
  const VOLS = [0, 0.25, 0.5, 0.75, 1];
  const volIdx = () => VOLS.reduce((best, v, i) => (Math.abs(v - save.vol) < Math.abs(VOLS[best] - save.vol) ? i : best), VOLS.length - 1);
  AUD.setVolume(save.vol);
  function volBarHTML() {
    const n = volIdx();
    return [1, 2, 3, 4].map((k) => `<i class="${k <= n ? 'on' : ''}" style="height:${6 + k * 4}px"></i>`).join('');
  }
  const volLabel = () => (save.vol === 0 ? 'MUDO' : Math.round(save.vol * 100) + '%');
  function volHTML() {
    return `<div class="vol" role="group" aria-label="Volume do som">
      <span class="vol-rot">SOM</span>
      <button class="btn sec vol-btn" data-act="vol" data-arg="-1" aria-label="Abaixar o som">-</button>
      <span class="vol-barra">${volBarHTML()}</span>
      <button class="btn sec vol-btn" data-act="vol" data-arg="1" aria-label="Aumentar o som">+</button>
      <span class="vol-num">${volLabel()}</span>
    </div>`;
  }

  // ------------------------------------------------------------ dificuldade
  // vel = velocidade dos inimigos · tiro = frequência de ataques · hit = quanto a "caixa" dos inimigos encolhe
  // chefeVel = agressividade dos chefões · janela = tempo em que o chefão fica vulnerável
  const DIFS = [
    { nome: 'Muito fácil', desc: 'Vidas infinitas, inimigos lentinhos e você volta de onde caiu.', vidas: Infinity, vel: 0.55, tiro: 0.4, hit: 3, chefeHp: 2, chefeVel: 0.6, janela: 1.8, voltaOnde: true },
    { nome: 'Fácil', desc: '6 vidas por fase e inimigos mais lentos.', vidas: 6, vel: 0.7, tiro: 0.6, hit: 2, chefeHp: 2, chefeVel: 0.75, janela: 1.5 },
    { nome: 'Médio', desc: '4 vidas por fase. Um desafio de leve.', vidas: 4, vel: 0.85, tiro: 0.8, hit: 1, chefeHp: 3, chefeVel: 0.9, janela: 1.2 },
    { nome: 'Difícil', desc: '3 vidas por fase e tudo na velocidade máxima.', vidas: 3, vel: 1, tiro: 1, hit: 0, chefeHp: 3, chefeVel: 1, janela: 1 },
  ];
  const D = () => DIFS[clamp(save.dif | 0, 0, DIFS.length - 1)];
  const lifeText = (n) => (n === Infinity ? '∞' : String(n));

  // ------------------------------------------------------------ tela
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    VW = clamp(Math.round((VH * w) / h), 300, 480);
    cv.width = VW;
    cv.height = VH;
    const sc = Math.min(w / VW, h / VH);
    cv.style.width = Math.floor(VW * sc) + 'px';
    cv.style.height = Math.floor(VH * sc) + 'px';
    ctx.imageSmoothingEnabled = false;
  }
  window.addEventListener('resize', resize);
  resize();

  // ------------------------------------------------------------ controles
  const keys = { left: false, right: false, jump: false };
  const tkeys = { left: false, right: false, jump: false };
  let jumpQueued = false;
  const input = () => ({ left: keys.left || tkeys.left, right: keys.right || tkeys.right, jump: keys.jump || tkeys.jump });
  const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyZ: 'jump', KeyK: 'jump' };

  window.addEventListener('keydown', (e) => {
    AUD.unlock();
    if (ov.classList.contains('on')) {
      const btns = [...ov.querySelectorAll('button:not([disabled])')];
      const i = btns.indexOf(document.activeElement);
      const next = ['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'].includes(e.code);
      const prev = ['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'].includes(e.code);
      if ((next || prev) && btns.length > 1) {
        e.preventDefault();
        const n = i < 0 ? 0 : (i + (next ? 1 : -1) + btns.length) % btns.length;
        btns[n].focus();
      } else if (['Enter', 'Space', 'KeyZ', 'KeyK'].includes(e.code) && !e.repeat) {
        e.preventDefault();
        const b = i >= 0 ? btns[i] : ov.querySelector('.btn.primary') || btns[0];
        if (b) b.click();
      } else if ((e.code === 'Escape' || e.code === 'KeyP') && mode === 'pause') resumeGame();
      return;
    }
    if (mode === 'play' && (e.code === 'Escape' || e.code === 'KeyP')) { pauseGame(); return; }
    const k = KEYMAP[e.code];
    if (k) {
      e.preventDefault();
      if (k === 'jump' && !keys.jump) jumpQueued = true;
      keys[k] = true;
    }
  });
  window.addEventListener('keyup', (e) => { const k = KEYMAP[e.code]; if (k) keys[k] = false; });
  window.addEventListener('blur', () => { keys.left = keys.right = keys.jump = false; });

  const touches = new Map();
  function keyAt(x, y) {
    const el = document.elementFromPoint(x, y);
    const b = el && el.closest ? el.closest('[data-k]') : null;
    return b ? b.dataset.k : null;
  }
  function refreshTouch() {
    const on = new Set(touches.values());
    for (const k of ['left', 'right', 'jump']) {
      const v = on.has(k);
      if (k === 'jump' && v && !tkeys.jump) jumpQueued = true;
      tkeys[k] = v;
      const b = touchUI.querySelector(`[data-k=${k}]`);
      if (b) b.classList.toggle('on', v);
    }
  }
  touchUI.querySelectorAll('[data-k]').forEach((b) =>
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      AUD.unlock();
      touches.set(e.pointerId, b.dataset.k);
      refreshTouch();
    }));
  window.addEventListener('pointermove', (e) => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, keyAt(e.clientX, e.clientY));
    refreshTouch();
  });
  const endTouch = (e) => { if (touches.delete(e.pointerId)) refreshTouch(); };
  window.addEventListener('pointerup', endTouch);
  window.addEventListener('pointercancel', endTouch);
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('pointerdown', () => AUD.unlock(), { capture: true });
  btnPausa.addEventListener('click', () => pauseGame());

  function goFullscreen() {
    if (!isTouch) return;
    const el = document.documentElement;
    const rq = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!rq || document.fullscreenElement) return;
    try {
      const pr = rq.call(el, { navigationUI: 'hide' });
      if (pr && pr.then) pr.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* ok */ } }).catch(() => {});
    } catch (e) { /* ok */ }
  }

  // ------------------------------------------------------------ estado
  let mode = 'title';
  let L = null;
  let frameN = 0;

  // ------------------------------------------------------------ mapa
  const isSolid = (ch) => ch === '#' || ch === '=' || ch === 'W';
  function tileAt(lv, c, r) {
    if (c < 0 || c >= lv.cols) return '#';
    if (r >= ROWS) return '.';
    if (r < 0) return isSolid(lv.map[0][c]) ? '#' : '.';
    return lv.map[r][c];
  }
  function moveBody(lv, b) {
    const res = { left: false, right: false, up: false, down: false };
    b.x += b.vx;
    let top = Math.floor(b.y / TILE), bot = Math.floor((b.y + b.h - 0.01) / TILE);
    if (b.vx > 0) {
      const c = Math.floor((b.x + b.w - 0.01) / TILE);
      for (let r = top; r <= bot; r++) if (isSolid(tileAt(lv, c, r))) { b.x = c * TILE - b.w; res.right = true; break; }
    } else if (b.vx < 0) {
      const c = Math.floor(b.x / TILE);
      for (let r = top; r <= bot; r++) if (isSolid(tileAt(lv, c, r))) { b.x = (c + 1) * TILE; res.left = true; break; }
    }
    const prevBottom = b.y + b.h;
    b.y += b.vy;
    const l = Math.floor(b.x / TILE), rr = Math.floor((b.x + b.w - 0.01) / TILE);
    if (b.vy > 0) {
      const r = Math.floor((b.y + b.h - 0.01) / TILE);
      for (let c = l; c <= rr; c++) {
        const t = tileAt(lv, c, r);
        if (isSolid(t) || (t === '-' && prevBottom <= r * TILE + 0.5)) { b.y = r * TILE - b.h; b.vy = 0; res.down = true; break; }
      }
    } else if (b.vy < 0) {
      const r = Math.floor(b.y / TILE);
      for (let c = l; c <= rr; c++) if (isSolid(tileAt(lv, c, r))) { b.y = (r + 1) * TILE; b.vy = 0; res.up = true; break; }
    }
    return res;
  }

  function createLevel(idx) {
    const def = LEVELS[idx];
    const map = def.map.map((r) => r.split(''));
    const lv = {
      idx, def, theme: def.theme, map, cols: map[0].length, t: 0, camX: 0, lastCam: 0, shake: 0,
      tiles: ART.makeTiles(def.theme), bg: ART.makeBackground(def.theme, VH),
      spawns: [], enemies: [], items: [], cats: [], cps: [], parts: [], amb: [], speech: [],
      lives: D().vidas, itemCount: 0, deaths: 0, safe: null, arenaCol: null, arenaActive: false, bossSpawn: null, boss: null,
      bossReached: false, celebrating: false, celebT: 0, joao: null, mesa: null, banner: null, deadBoss: null,
    };
    lv.w = lv.cols * TILE;
    let catN = 0;
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < lv.cols; c++) {
        const ch = map[r][c];
        if ('#=-~.'.includes(ch)) continue;
        const below = r + 1 < ROWS ? map[r + 1][c] : '.';
        map[r][c] = '.';
        const x = c * TILE, y = r * TILE;
        if (ch === 'P') lv.start = { x: x + 3, y: y + TILE - 20 };
        else if (ch === 'C') lv.cps.push({ x: x + 6, y: y + TILE, on: false });
        else if (ch === 'G') lv.cats.push({ id: `${idx}-${catN++}`, x: x + 1, y: y + TILE - 13, got: false });
        else if (ch === 'o') lv.items.push({ x: x + 3, y: y + 3, got: false });
        else if (ch === '[') lv.arenaCol = c;
        else if (ch === 'B') { lv.bossSpawn = { x: x + 8, y: y + TILE }; if (below === '~') map[r][c] = '~'; }
        else { lv.spawns.push({ t: ch, x, y }); if (ch === 'm' && below === '~') map[r][c] = '~'; }
      }
    lv.respawn = { ...lv.start };
    return lv;
  }

  function resetActors(lv, pos, invul) {
    lv.enemies = lv.spawns.map((s) => makeEnemy(s));
    lv.parts = [];
    lv.speech = [];
    pos = pos || lv.respawn;
    lv.player = makePlayer(pos.x, pos.y);
    if (invul) lv.player.inv = 90;
    lv.camX = clamp(lv.player.x - VW * 0.35, 0, lv.w - VW);
    lv.lastCam = lv.camX;
    lv.boss = null;
    lv.arenaActive = false;
    lv.banner = null;
    if (lv.arenaCol != null) for (let r = 0; r < 12; r++) lv.map[r][lv.arenaCol] = '.';
    jumpQueued = false;
  }

  // ------------------------------------------------------------ Lalinda
  const PHY = { acc: 0.28, accAir: 0.2, fric: 0.26, max: 1.9, grav: 0.32, jump: -6.3, maxFall: 6.2 };
  function makePlayer(x, y) {
    return { x, y, w: 10, h: 20, vx: 0, vy: 0, ext: 0, pull: 0, face: 1, onGround: false, coyote: 0, jumpBuf: 0, anim: 0, alive: true, prevBottom: y + 20, deadT: 0, inv: 0 };
  }
  function updatePlayer(lv) {
    const p = lv.player, inp = input();
    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (dir) {
      p.vx += dir * (p.onGround ? PHY.acc : PHY.accAir);
      p.face = dir;
    } else if (p.onGround) {
      p.vx = Math.abs(p.vx) <= PHY.fric ? 0 : p.vx - sgn(p.vx) * PHY.fric;
    }
    p.vx = clamp(p.vx, -PHY.max, PHY.max);
    if (jumpQueued) { p.jumpBuf = 7; jumpQueued = false; }
    if (p.jumpBuf > 0) {
      p.jumpBuf--;
      if (p.onGround || p.coyote > 0) {
        p.vy = PHY.jump;
        p.onGround = false;
        p.coyote = 0;
        p.jumpBuf = 0;
        AUD.sfx('jump');
      }
    }
    if (!inp.jump && p.vy < -2.4) p.vy = -2.4;
    p.vy = Math.min(p.vy + PHY.grav, PHY.maxFall);
    p.ext = p.ext * 0.85 + p.pull;
    p.pull = 0;
    p.prevBottom = p.y + p.h;
    const keep = p.vx;
    p.vx = keep + p.ext;
    const r = moveBody(lv, p);
    p.vx = r.left || r.right ? 0 : keep;
    p.onGround = r.down;
    if (p.inv > 0) p.inv--;
    if (p.onGround) {
      p.coyote = 6;
      // último chão firme (no "muito fácil" ela volta daqui quando morre)
      const below = tileAt(lv, Math.floor((p.x + p.w / 2) / TILE), Math.floor((p.y + p.h + 1) / TILE));
      if (isSolid(below) || below === '-') lv.safe = { x: p.x, y: p.y };
    } else if (p.coyote > 0) p.coyote--;
    p.anim += p.onGround ? Math.abs(p.vx) * 0.55 : 0;

    // água e buracos
    const cx = Math.floor((p.x + p.w / 2) / TILE), fr = Math.floor((p.y + p.h - 5) / TILE);
    const inWater = tileAt(lv, cx, fr) === '~';
    if (lv.celebrating) {
      if (inWater || p.y > VH) { p.vy = -7.5; p.y = Math.min(p.y, GROUND - 4); }
      return;
    }
    if (inWater) { splash(lv, p.x + 5, GROUND); killPlayer('agua'); }
    else if (p.y > VH + 6) killPlayer('buraco');
  }

  function killPlayer(type) {
    const p = L.player;
    if (!p.alive || L.celebrating || GOD) return;
    if (p.inv > 0 && type !== 'buraco' && type !== 'agua') return;
    p.alive = false;
    p.vy = -5.2;
    p.vx = 0;
    p.deadT = 0;
    L.deathType = type;
    mode = 'dying';
    updateTouchUI();
    AUD.play('morte');
    burst(L, p.x + 5, p.y + 10, ['#ff8fb1', '#ffffff', '#ffd34d'], 14, 2);
  }

  // ------------------------------------------------------------ inimigos
  function makeEnemy(s) {
    const e = { t: s.t, alive: true, active: false, vx: 0, vy: 0, dir: -1, stomp: true, anim: 0, tm: 0 };
    const gx = s.x, gy = s.y;
    switch (s.t) {
      case 'n': return Object.assign(e, { kind: 'walker', x: gx + 2, y: gy + 2, w: 12, h: 14, speed: 0.45, spr: ['nariz1', 'nariz2'], death: 'nariz', ledge: true });
      case 'j': return Object.assign(e, { kind: 'hopper', x: gx + 2, y: gy + 2, w: 12, h: 14, speed: 0.5, jv: -4.3, wait: 40, waitMax: 50, spr: ['nariz1', 'nariz2'], death: 'nariz', ledge: true });
      case 'h': return Object.assign(e, { kind: 'hopper', x: gx + 3, y: gy + 5, w: 10, h: 10, speed: 0.55, jv: -4.6, wait: 0, waitMax: 4, spr: ['coracao'], death: 'coracao', ledge: true, pop: true });
      case 'c': return Object.assign(e, { kind: 'flyer', x: gx, y: gy, x0: gx, y0: gy, w: 12, h: 12, spr: ['cupido1', 'cupido2'], death: 'cupido', shootT: 70 + (gx % 50) });
      case 't': return Object.assign(e, { kind: 'tongue', stomp: false, x: gx, y: gy, w: 16, h: 16, bx: gx + 8, by: gy + TILE, ext: 0, st: 'hidden', tm: 30 + (((gx / TILE) * 37) % 120), death: 'lingua' });
      case 'm': return Object.assign(e, { kind: 'leaper', stomp: false, x: gx, y: gy + 8, by: gy, w: 16, h: 10, st: 'wait', tm: 40 + (((gx / TILE) * 29) % 80), death: 'boca' });
      case 'f': return Object.assign(e, { kind: 'spawner', stomp: false, x: gx, y: gy, w: 0, h: 0, tm: ((gx / TILE) * 13) % 60 });
      case 'x': return Object.assign(e, { kind: 'walker', x: gx, y: gy + 10, w: 20, h: 6, speed: 0.8, spr: ['baseado1', 'baseado2'], death: 'baseado', ledge: false, squash: 'baseadoAmassado' });
      case 's': return Object.assign(e, { kind: 'smoke', stomp: false, x: gx, y: gy, x0: gx + 8, y0: gy + 8, w: 16, h: 10, ph: gx % 100, death: 'fumaca' });
      case 'r': return Object.assign(makeComplaint(gx + 8, gy + 8, 0, gx), { active: false });
      case 'd': return Object.assign(e, { kind: 'walker', x: gx + 2, y: gy + 3, w: 12, h: 12, speed: 0.55, spr: ['despertador1', 'despertador2'], death: 'soneca', ledge: true });
      case 'v': return Object.assign(e, { kind: 'hopper', x: gx, y: gy + 6, w: 16, h: 10, speed: 0.45, jv: -3.8, wait: 30, waitMax: 60, spr: ['travesseiro'], death: 'travesseiro', ledge: true, puffy: true });
    }
    return Object.assign(e, { kind: 'none', alive: false });
  }
  // balão de reclamação: parado (vx = 0) flutua indo e voltando; com vx, voa em linha reta (atirado pelo chefão)
  const RECLAMACOES = ['POXA', 'CARO', 'DIETA', 'SONO', 'NAO!', 'MEH'];
  function makeComplaint(cx, cy, vx, seed) {
    const text = RECLAMACOES[Math.abs(Math.round(seed / 16)) % RECLAMACOES.length];
    const w = text.length * 8 + 6, h = 13;
    return { kind: 'bubble', t: 'r', active: true, alive: true, stomp: true, text, x: cx - w / 2, y: cy - h / 2, x0: cx, y0: cy, w, h, vx, tm: 0, ph: seed % 100, life: 420, death: 'reclamacao', anim: 0 };
  }
  const makeLeaf = (x, y) => ({ kind: 'leaf', active: true, alive: true, stomp: false, x, y, x0: x, w: 9, h: 9, vy: rnd(0.55, 0.8), tm: rnd(0, 100), death: 'folha', anim: 0 });
  function shootArrow(lv, x, y, tx, ty, sp) {
    const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy) || 1;
    lv.enemies.push({ kind: 'proj', active: true, alive: true, stomp: false, x: x - 3, y: y - 2, w: 6, h: 4, vx: (dx / d) * sp, vy: (dy / d) * sp, spr: 'flecha', rot: Math.atan2(dy, dx), death: 'flecha', life: 420, anim: 0 });
    AUD.sfx('shoot');
  }
  const onScreen = (lv, x) => x > lv.camX - 16 && x < lv.camX + VW + 16;

  function updateEnemies(lv) {
    const p = lv.player, pcx = p.x + p.w / 2, dif = D();
    for (const e of lv.enemies) {
      if (!e.alive) continue;
      if (!e.active) {
        if (e.x < lv.camX + VW + 24) e.active = true;
        else continue;
      }
      if (e.x + 60 < lv.camX - 260) { e.alive = false; continue; }
      e.anim++;
      switch (e.kind) {
        case 'walker':
        case 'hopper': {
          e.vx = e.dir * e.speed * dif.vel;
          if (e.kind === 'hopper' && e.onG && --e.wait <= 0) { e.vy = e.jv; e.wait = Math.round(e.waitMax / dif.tiro); }
          e.vy = Math.min(e.vy + 0.3, 6);
          const r = moveBody(lv, e);
          if (r.left || r.right) e.dir *= -1;
          e.onG = r.down;
          if (r.down && e.ledge) {
            const fx = e.dir > 0 ? e.x + e.w + 1 : e.x - 1;
            const t = tileAt(lv, Math.floor(fx / TILE), Math.floor((e.y + e.h + 2) / TILE));
            if (!isSolid(t) && t !== '-') e.dir *= -1;
          }
          if (e.y > VH + 20) e.alive = false;
          break;
        }
        case 'flyer': {
          e.tm += dif.vel;
          e.x = e.x0 + Math.sin(e.tm * 0.02) * 40;
          e.y = e.y0 + Math.sin(e.tm * 0.07) * 6;
          e.dir = pcx < e.x + 6 ? -1 : 1;
          if (--e.shootT <= 0) {
            e.shootT = Math.round(150 / dif.tiro);
            if (p.alive && Math.abs(pcx - e.x) < 210 && onScreen(lv, e.x)) shootArrow(lv, e.x + 6, e.y + 8, pcx, p.y + 8, 1.4 * Math.max(0.6, dif.vel));
          }
          break;
        }
        case 'proj': {
          if (e.g) e.vy += e.g;
          e.x += e.vx;
          e.y += e.vy;
          if (e.spr === 'flecha') e.rot = Math.atan2(e.vy, e.vx);
          if (--e.life <= 0 || e.y > VH + 10) e.alive = false;
          const t = tileAt(lv, Math.floor((e.x + e.w / 2) / TILE), Math.floor((e.y + e.h / 2) / TILE));
          if (isSolid(t)) {
            if (e.bounce && e.vy > 0) { e.y -= e.vy; e.vy = -Math.abs(e.vy) * 0.7; e.bounce--; }
            else { e.alive = false; burst(lv, e.x + e.w / 2, e.y + e.h / 2, ['#ffffff', '#ffd0de'], 5, 1); }
          }
          break;
        }
        case 'tongue': {
          if (e.st === 'hidden') {
            if (--e.tm <= 0) {
              if (Math.abs(pcx - e.bx) < 24) e.tm = 20;
              else { e.st = 'rise'; if (onScreen(lv, e.bx)) AUD.sfx('lick'); }
            }
          } else if (e.st === 'rise') { e.ext += 1 / 12; if (e.ext >= 1) { e.ext = 1; e.st = 'out'; e.tm = Math.max(25, Math.round(55 * dif.tiro)); } }
          else if (e.st === 'out') { if (--e.tm <= 0) e.st = 'fall'; }
          else { e.ext -= 1 / 14; if (e.ext <= 0) { e.ext = 0; e.st = 'hidden'; e.tm = Math.round(85 / dif.tiro); } }
          break;
        }
        case 'leaper': {
          if (e.st === 'wait') {
            e.y = e.by + 8;
            if (--e.tm <= 0) {
              e.st = 'jump';
              e.vy = -5.6;
              if (onScreen(lv, e.x)) { AUD.sfx('splash'); splash(lv, e.x + 8, e.by); }
            }
          } else {
            e.vy += 0.2;
            e.y += e.vy;
            if (e.vy > 0 && e.y > e.by + 8) {
              e.st = 'wait';
              e.tm = Math.round((70 + Math.random() * 50) / dif.tiro);
              splash(lv, e.x + 8, e.by);
              if (e.temp) e.alive = false;
            }
          }
          break;
        }
        case 'spawner': {
          if (p.alive && Math.abs(pcx - e.x) < 170 && --e.tm <= 0) {
            e.tm = Math.round(80 / dif.tiro);
            const leaf = makeLeaf(e.x + rnd(-30, 30), -14);
            leaf.vy *= Math.max(0.7, dif.vel);
            lv.enemies.push(leaf);
          }
          break;
        }
        case 'leaf': {
          e.tm++;
          e.y += e.vy;
          e.x = e.x0 + Math.sin(e.tm * 0.05) * 10;
          const t = tileAt(lv, Math.floor((e.x + 4) / TILE), Math.floor((e.y + 8) / TILE));
          if (e.y > 0 && (isSolid(t) || e.y > VH)) { e.alive = false; burst(lv, e.x + 4, e.y + 6, ['#38b85c', '#1f7a3c'], 4, 0.8); }
          break;
        }
        case 'bubble': {
          e.tm += dif.vel;
          if (e.vx) {
            e.x0 += e.vx;
            if (--e.life <= 0 || isSolid(tileAt(lv, Math.floor(e.x0 / TILE), Math.floor(e.y0 / TILE)))) { e.alive = false; puff(lv, e.x0, e.y0); }
          }
          const cx = e.vx ? e.x0 : e.x0 + Math.sin((e.tm + e.ph) * 0.015) * 44;
          e.x = cx - e.w / 2;
          e.y = e.y0 + Math.sin(e.tm * 0.05) * (e.vx ? 2 : 4) - e.h / 2;
          break;
        }
        case 'wave': {
          e.x += e.vx;
          if (--e.life <= 0 || isSolid(tileAt(lv, Math.floor((e.x + (e.vx > 0 ? e.w : 0)) / TILE), Math.floor((e.y + 4) / TILE)))) e.alive = false;
          break;
        }
        case 'smoke': {
          e.tm += dif.vel;
          if (e.vx) { e.x0 += e.vx; if (--e.life <= 0) e.alive = false; e.x = e.x0 - 8; }
          else e.x = e.x0 + Math.sin((e.tm + e.ph) * 0.012) * 48 - 8;
          e.y = e.y0 + Math.sin(e.tm * 0.04) * 5 - 5;
          break;
        }
      }
    }
    lv.enemies = lv.enemies.filter((e) => e.alive);
  }

  function hitbox(e) {
    switch (e.kind) {
      case 'walker':
      case 'hopper': return { x: e.x + 1, y: e.y + 2, w: e.w - 2, h: e.h - 2 };
      case 'tongue': return e.ext > 0.3 ? { x: e.bx - 3, y: e.by - 30 * e.ext + 2, w: 8, h: 30 * e.ext - 2 } : null;
      case 'leaper': return e.y < e.by - 1 ? { x: e.x + 2, y: e.y + 1, w: 12, h: 9 } : null;
      case 'spawner': return null;
      default: return e;
    }
  }
  function enemyHits(lv) {
    const p = lv.player;
    if (!p.alive || lv.celebrating) return;
    const s = D().hit;
    for (const e of lv.enemies) {
      if (!e.alive || !e.active) continue;
      const h0 = hitbox(e);
      if (!h0) continue;
      const sx = Math.min(s, (h0.w - 2) / 2), sy = Math.min(s, (h0.h - 2) / 2);
      const hb = { x: h0.x + sx, y: h0.y + sy, w: h0.w - 2 * sx, h: h0.h - 2 * sy };
      if (!overlap(p, hb)) continue;
      if (e.stomp && p.vy > 0.3 && p.prevBottom <= hb.y + 6) { stompEnemy(lv, e); continue; }
      killPlayer(e.death);
      return;
    }
  }
  function stompEnemy(lv, e) {
    const p = lv.player;
    e.alive = false;
    p.vy = input().jump ? -6.4 : -4.4;
    AUD.sfx(e.pop ? 'pop' : 'stomp');
    const cx = e.x + e.w / 2, by = e.y + e.h;
    if (e.pop) for (let i = 0; i < 6; i++) addPart(lv, { kind: 'spr', name: 'miniCoracao', x: cx, y: by - 6, vx: rnd(-1.5, 1.5), vy: rnd(-2.5, -0.5), g: 0.12, life: 40 });
    else if (e.kind === 'flyer') burst(lv, cx, e.y + 6, ['#ffffff', '#ffd0de', '#ffd34d'], 12, 1.8);
    else if (e.kind === 'bubble') { burst(lv, cx, e.y + 6, ['#ffffff', '#fffaf0', '#c0304a'], 12, 1.6); floatText(lv, cx, e.y - 4, 'POP!', '#ffffff'); }
    else if (e.puffy) { puff(lv, cx, e.y + 4); burst(lv, cx, e.y + 4, ['#ffffff', '#e9edf5'], 8, 1.2); }
    else addPart(lv, { kind: 'spr', name: e.squash || e.spr[0], x: cx, y: by, sy: e.squash ? 1 : 0.45, life: 26, bottom: true, flip: e.dir < 0 });
  }

  // ------------------------------------------------------------ partículas
  function addPart(lv, o) {
    const pt = Object.assign({ vx: 0, vy: 0, g: 0, life: 30, kind: 'px', color: '#fff', size: 2 }, o);
    pt.max = pt.life;
    lv.parts.push(pt);
  }
  function burst(lv, x, y, colors, n = 10, sp = 2) {
    for (let i = 0; i < n; i++) addPart(lv, { x, y, vx: rnd(-sp, sp), vy: rnd(-sp * 1.4, sp * 0.4), g: 0.12, life: (25 + Math.random() * 15) | 0, color: pick(colors), size: Math.random() < 0.3 ? 3 : 2 });
  }
  function splash(lv, x, y) {
    for (let i = 0; i < 8; i++) addPart(lv, { x: x + rnd(-6, 6), y, vx: rnd(-1.2, 1.2), vy: rnd(-3, -1.2), g: 0.18, life: 30, color: pick(['#ffffff', '#8ff0e4', '#5fe0d2']), size: 2 });
  }
  function puff(lv, x, y, big) {
    const n = big ? 16 : 8;
    for (let i = 0; i < n; i++) addPart(lv, { kind: 'puff', x: x + rnd(-6, 6) * (big ? 2 : 1), y: y + rnd(-6, 6) * (big ? 2 : 1), vx: rnd(-0.6, 0.6), vy: rnd(-0.8, -0.1), life: 36, r: big ? rnd(5, 9) : rnd(3, 6) });
  }
  const floatText = (lv, x, y, text, color) => addPart(lv, { kind: 'text', x, y, vy: -0.45, life: 70, text, color });
  const heartsUp = (lv, x, y, n) => { for (let i = 0; i < n; i++) addPart(lv, { kind: 'spr', name: pick(['miniCoracao', 'miniCoracaoRosa']), x: x + rnd(-10, 10), y, vx: rnd(-0.3, 0.3), vy: rnd(-1, -0.5), life: 80 }); };
  function updateParts(lv) {
    for (const pt of lv.parts) {
      if (pt.home) { pt.x += (pt.tx - pt.x) * 0.07; pt.y += (pt.ty - pt.y) * 0.07; }
      else { pt.vy += pt.g; pt.x += pt.vx; pt.y += pt.vy; }
      pt.life--;
    }
    lv.parts = lv.parts.filter((pt) => pt.life > 0);
  }
  function say(lv, who, text, t) {
    lv.speech = lv.speech.filter((s) => s.who !== who);
    lv.speech.push({ who, text, t });
  }

  // ------------------------------------------------------------ coletáveis
  function updatePickups(lv) {
    const p = lv.player;
    if (!p.alive) return;
    for (const it of lv.items)
      if (!it.got && overlap(p, { x: it.x, y: it.y, w: 10, h: 10 })) {
        it.got = true;
        lv.itemCount++;
        AUD.sfx('item');
        burst(lv, it.x + 5, it.y + 5, ['#ffffff', '#ffd34d'], 5, 1);
        if (lv.itemCount % 25 === 0) {
          lv.lives = Math.min(9, lv.lives + 1);
          AUD.sfx('life');
          floatText(lv, p.x + 5, p.y - 8, '+1 VIDA', '#b6f04a');
        }
      }
    for (const c of lv.cats)
      if (!c.got && overlap(p, { x: c.x, y: c.y, w: 13, h: 12 })) {
        c.got = true;
        AUD.sfx('meow');
        floatText(lv, c.x + 6, c.y - 6, save.cats[c.id] ? 'MIAU!' : 'GATINHO!', '#ffffff');
        heartsUp(lv, c.x + 6, c.y, 5);
        if (!save.cats[c.id]) { save.cats[c.id] = true; writeSave(); }
      }
    for (const cp of lv.cps)
      if (!cp.on && overlap(p, { x: cp.x - 4, y: cp.y - 36, w: 18, h: 36 })) {
        cp.on = true;
        lv.respawn = { x: cp.x - 2, y: cp.y - 20 };
        AUD.sfx('checkpoint');
        burst(lv, cp.x + 8, cp.y - 30, ['#38b85c', '#b6f04a', '#ffffff'], 12, 1.5);
        floatText(lv, cp.x + 6, cp.y - 46, 'CHECKPOINT', '#b6f04a');
      }
  }

  // ------------------------------------------------------------ chefões
  function arenaBounds(lv) { return { aL: (lv.arenaCol + 1) * TILE, aR: lv.w - TILE }; }
  function checkArena(lv) {
    if (lv.arenaActive || lv.arenaCol == null) return;
    const p = lv.player;
    if (p.x > lv.arenaCol * TILE + 22) {
      lv.arenaActive = true;
      lv.bossReached = true;
      for (let r = 0; r < 12; r++) lv.map[r][lv.arenaCol] = 'W';
      lv.enemies = lv.enemies.filter((e) => e.x > lv.arenaCol * TILE);
      lv.boss = BOSSES[lv.def.boss](lv);
      lv.banner = { top: 'CHEFAO', text: UP(TX.fases[lv.idx].chefao), t: 0 };
      lv.shake = 6;
      AUD.play('chefao');
    }
  }
  function bossTouch(lv, b, canStomp, hb, sideSafe) {
    const p = lv.player;
    if (!p.alive || b.inv > 0 || lv.celebrating || b.st === 'dead') return;
    hb = hb || b;
    if (!overlap(p, hb)) return;
    if (canStomp && p.vy > 0 && p.prevBottom <= hb.y + 10) {
      b.hp--;
      b.inv = 80;
      p.vy = -6.4;
      p.y = hb.y - p.h - 1;
      AUD.sfx('bossHit');
      lv.shake = 12;
      burst(lv, p.x + 5, hb.y, ['#ffffff', '#ffd34d', '#ff8fb1'], 14, 2.5);
      if (b.hp <= 0) bossDefeated(lv, b);
      else b.onHit();
      return;
    }
    if (sideSafe) return;
    killPlayer(b.death);
  }
  function bossDefeated(lv, b) {
    b.st = 'dead';
    b.inv = 0;
    lv.celebrating = true;
    lv.celebT = 0;
    lv.deadBoss = b;
    for (const e of lv.enemies) if (e.kind !== 'spawner') puff(lv, e.x + e.w / 2, e.y + e.h / 2);
    lv.enemies = [];
    AUD.stop();
    AUD.sfx('bossDie');
    lv.shake = 22;
    say(lv, b, TX.fases[lv.idx].chefaoDerrota, 110);
  }
  const blink = (b) => b.inv > 0 && (b.inv >> 2) % 2 === 1;

  // 1. João Fungador
  function boss1(lv) {
    const sp = lv.bossSpawn;
    const b = { x: sp.x - 13, y: GROUND - 46, w: 26, h: 46, vx: 0, vy: 0, hp: D().chefeHp, maxHp: D().chefeHp, inv: 0, st: 'intro', tm: 120, face: -1, anim: 0, death: 'joao', onG: true };
    say(lv, b, TX.fases[lv.idx].chefaoEntrada, 120);
    b.update = () => {
      const p = lv.player, pcx = p.x + p.w / 2, bcx = b.x + b.w / 2, rage = b.maxHp - b.hp, C = D().chefeVel, Jn = D().janela;
      b.anim++;
      if (b.inv > 0) b.inv--;
      if (b.st === 'intro') { b.face = sgn(pcx - bcx); if (--b.tm <= 0) { b.st = 'walk'; b.tm = 140; } }
      else if (b.st === 'walk') {
        b.face = sgn(pcx - bcx);
        b.vx = b.face * (0.6 + rage * 0.3) * C;
        if (--b.tm <= 0) { b.st = 'sniff'; b.tm = 120; b.vx = 0; }
      } else if (b.st === 'sniff') {
        b.vx = 0;
        b.face = sgn(pcx - bcx);
        if (b.tm % 40 === 0) AUD.sfx('sniff');
        if (p.alive && Math.abs(pcx - bcx) < 300) {
          p.pull = -sgn(pcx - bcx) * (0.14 + rage * 0.05) * C;
          if (b.anim % 3 === 0) addPart(lv, { kind: 'px', home: true, x: p.x + rnd(0, 10), y: p.y + rnd(0, 18), tx: bcx + b.face * 10, ty: b.y + 20, color: pick(['#ff9ec8', '#ffd0de', '#fff3a0']), size: 2, life: 40 });
        }
        if (--b.tm <= 0) { b.st = 'sneeze'; b.tm = 50; }
      } else if (b.st === 'sneeze') {
        b.vx = 0;
        if (b.tm === 25) {
          AUD.sfx('sneeze');
          for (let i = 0; i < Math.max(1, Math.round((2 + rage) * C)); i++)
            lv.enemies.push({ kind: 'proj', active: true, alive: true, stomp: false, x: bcx + b.face * 14, y: b.y + 16, w: 7, h: 6, vx: b.face * (1.1 + i * 0.55) * C, vy: -2.6 - i * 0.5, g: 0.18, bounce: 2, spr: 'narizinho', death: 'espirro', life: 360, anim: 0 });
        }
        if (--b.tm <= 0) { b.st = 'walk'; b.tm = Math.round((150 - rage * 30) / C); }
      } else if (b.st === 'hop') {
        if (b.onG && b.vy >= 0 && --b.tm <= 0) { b.st = 'walk'; b.tm = 110; }
      } else if (b.st === 'dead') b.vx = 0;
      b.vy = Math.min(b.vy + 0.3, 6);
      const r = moveBody(lv, b);
      b.onG = r.down;
      bossTouch(lv, b, true);
    };
    b.onHit = () => { b.st = 'hop'; b.vy = -5; b.vx = -b.face * 2.2; b.tm = 10; };
    b.draw = (cam) => {
      if (blink(b)) return;
      const moving = Math.abs(b.vx) > 0.1 && b.onG;
      const fr = moving ? ((b.anim >> 3) % 2 ? 'chefe1_b' : 'chefe1_c') : 'chefe1_a';
      drawSpr(fr, b.x + b.w / 2, b.y + b.h, b.face < 0, 2, cam);
      if (b.st === 'sniff') {
        const s = 2 + Math.round(Math.sin(b.anim * 0.4));
        drawSprC('narizinho', b.x + b.w / 2 + b.face * 9, b.y + 22, b.face < 0, s, cam);
      }
    };
    return b;
  }

  // 2. Cupido Supremo
  function boss2(lv) {
    const { aL, aR } = arenaBounds(lv);
    const b = { x: (aL + aR) / 2 - 12, y: -40, w: 24, h: 22, vx: 1, vy: 0, hp: D().chefeHp, maxHp: D().chefeHp, inv: 0, st: 'intro', tm: 120, face: -1, anim: 0, baseY: 34, shots: 0, shootT: 60, death: 'cupido' };
    say(lv, b, TX.fases[lv.idx].chefaoEntrada, 120);
    b.update = () => {
      const p = lv.player, pcx = p.x + p.w / 2, bcx = b.x + b.w / 2, rage = b.maxHp - b.hp, C = D().chefeVel, Jn = D().janela;
      b.anim++;
      if (b.inv > 0) b.inv--;
      b.face = sgn(pcx - bcx);
      if (b.st === 'intro') { b.y += (b.baseY - b.y) * 0.05; if (--b.tm <= 0) { b.st = 'fly'; b.shots = 0; b.shootT = 40; } }
      else if (b.st === 'fly') {
        b.x += b.vx * (1 + rage * 0.35) * C;
        if (b.x < aL + 4) { b.x = aL + 4; b.vx = 1; }
        if (b.x + b.w > aR - 4) { b.x = aR - 4 - b.w; b.vx = -1; }
        b.y = b.baseY + Math.sin(b.anim * 0.06) * 10;
        if (--b.shootT <= 0) {
          shootArrow(lv, bcx, b.y + 14, pcx, p.y + 10, (1.6 + rage * 0.25) * C);
          if (rage >= 2) shootArrow(lv, bcx, b.y + 14, pcx + sgn(pcx - bcx) * 48, p.y + 10, 1.6 * C);
          b.shots++;
          b.shootT = Math.round((72 - rage * 12) / C);
        }
        if (b.shots >= Math.max(2, Math.round(4 * C))) { b.st = 'aim'; b.tm = 55; }
      } else if (b.st === 'aim') {
        b.x = clamp(b.x + (pcx - b.w / 2 - b.x) * 0.07, aL + 4, aR - 4 - b.w);
        if (--b.tm <= 0) { b.st = 'dive'; b.vy = 1; }
      } else if (b.st === 'dive') {
        b.vy = Math.min(b.vy + 0.35, 7);
        b.y += b.vy;
        if (b.y + b.h >= GROUND) {
          b.y = GROUND - b.h;
          b.st = 'dizzy';
          b.tm = Math.round((125 - rage * 15) * Jn);
          lv.shake = 8;
          AUD.sfx('land');
          for (let i = 0; i < rage; i++) {
            const hrt = makeEnemy({ t: 'h', x: b.x + i * 20, y: GROUND - 40 });
            hrt.active = true;
            hrt.dir = i % 2 ? 1 : -1;
            lv.enemies.push(hrt);
          }
        }
      } else if (b.st === 'dizzy') { if (--b.tm <= 0) b.st = 'rise'; }
      else if (b.st === 'rise') { b.y -= 2; if (b.y <= b.baseY) { b.st = 'fly'; b.shots = 0; b.shootT = 40; } }
      else if (b.st === 'dead') { if (b.y + b.h < GROUND) b.y = Math.min(GROUND - b.h, b.y + 2); }
      if (b.st !== 'intro') bossTouch(lv, b, b.st === 'dizzy', null, b.st === 'dizzy');
    };
    b.onHit = () => { b.st = 'rise'; };
    b.draw = (cam) => {
      if (blink(b)) return;
      const fr = b.st === 'dizzy' || b.st === 'dead' ? 'cupido2' : (b.anim >> 3) % 2 ? 'cupido1' : 'cupido2';
      if (b.st === 'aim' && (b.anim >> 2) % 2) ctx.globalAlpha = 0.6;
      drawSpr(fr, b.x + b.w / 2, b.y + b.h + 4, b.face < 0, 2, cam);
      ctx.globalAlpha = 1;
      if (b.st === 'dizzy') ART.drawStars(ctx, Math.round(b.x + b.w / 2 - cam), Math.round(b.y - 8), frameN);
    };
    return b;
  }

  // 3. Bocão da Cachoeira
  // Ele sempre sai da água pelo barranco do lado OPOSTO ao da Lalinda (com bolhas avisando antes),
  // dá a lambida, cansa e volta pra água. Ela atravessa o lago pelas pedras e pisa nele quando cansa.
  function boss3(lv) {
    const a0 = lv.arenaCol * TILE;
    const poolL = a0 + 8 * TILE, poolR = a0 + 18 * TILE, poolC = (poolL + poolR) / 2;
    // emerge = onde ele sai da água (beirada do lago, longe das pedras); land = onde pousa no barranco
    const SIDE = {
      L: { emerge: poolL + 18, land: poolL - 40, min: a0 + TILE, max: poolL },
      R: { emerge: poolR - 18, land: poolR + 40, min: poolR, max: lv.w - TILE },
    };
    const b = { x: poolC - 20, y: GROUND + 6, w: 40, h: 26, vx: 0, vy: 0, hp: D().chefeHp, maxHp: D().chefeHp, inv: 0, st: 'intro', tm: 130, face: -1, anim: 0, tongue: 0, side: 'R', death: 'bocao' };
    splash(lv, poolC, GROUND);
    say(lv, b, TX.fases[lv.idx].chefaoEntrada, 120);
    const pcxNow = () => lv.player.x + lv.player.w / 2;
    const onBank = (s, x) => x >= SIDE[s].min - 4 && x <= SIDE[s].max + 4;
    const startUnder = (t) => {
      b.st = 'under';
      b.tm = t;
      b.tongue = 0;
      b.side = pcxNow() < poolC ? 'R' : 'L';
      b.x = SIDE[b.side].emerge - b.w / 2;
      b.y = GROUND + 8;
    };
    // volta pra água com um pulinho curto, pela beirada do próprio lado (não passa pelas pedras)
    const goBack = () => { b.st = 'back'; b.tongue = 0; b.vy = -4.6; b.vx = (SIDE[b.side].emerge - (b.x + b.w / 2)) / 43; };
    b.update = () => {
      const p = lv.player, pcx = p.x + p.w / 2, bcx = b.x + b.w / 2, rage = b.maxHp - b.hp, C = D().chefeVel, Jn = D().janela;
      b.anim++;
      if (b.inv > 0) b.inv--;
      if (b.st === 'intro') {
        b.face = sgn(pcx - bcx);
        b.y += (GROUND - 34 - b.y) * 0.08;
        if (--b.tm <= 0) b.st = 'sink';
      } else if (b.st === 'sink') {
        b.y += 1.5;
        if (b.y > GROUND + 8) { splash(lv, bcx, GROUND); startUnder(Math.round(70 / C)); }
      } else if (b.st === 'under') {
        // bolhas bem visíveis onde ele vai sair
        if (b.anim % 4 === 0) for (let k = 0; k < 2; k++) addPart(lv, { x: SIDE[b.side].emerge + rnd(-14, 14), y: GROUND + 2, vy: -0.8, life: 24, color: '#ffffff', size: 3 });
        if (--b.tm <= 0) {
          // se ela correu pro barranco onde ele ia pousar, ele troca de lado (nunca cai em cima dela)
          if (onBank(b.side, pcx)) { b.side = b.side === 'L' ? 'R' : 'L'; b.x = SIDE[b.side].emerge - b.w / 2; }
          const S2 = SIDE[b.side];
          b.y = GROUND + 4;
          b.vy = -4.6;
          b.vx = (S2.land - S2.emerge) / 28;
          b.face = sgn(S2.land - S2.emerge);
          b.st = 'leap';
          AUD.sfx('splash');
          splash(lv, S2.emerge, GROUND);
          // boquinhas pulam só no vão do meio, entre as duas pedras
          for (let i = 0; i < rage; i++) {
            const m = makeEnemy({ t: 'm', x: a0 + (12 + (i % 2)) * TILE, y: GROUND });
            m.active = true;
            m.temp = true;
            m.tm = 20 + i * 35;
            lv.enemies.push(m);
          }
        }
      } else if (b.st === 'leap') {
        b.vy += 0.25;
        b.x += b.vx;
        b.y += b.vy;
        if (b.vy > 0 && b.y + b.h >= GROUND) {
          const c = b.x + b.w / 2;
          if (c < poolL || c > poolR) {
            b.y = GROUND - b.h;
            b.vx = 0;
            b.st = 'lick';
            b.tm = 70;
            lv.shake = 6;
            AUD.sfx('land');
          } else if (b.y > GROUND + 8) startUnder(50);
        }
      } else if (b.st === 'lick') {
        b.face = sgn(pcx - bcx);
        const el = 70 - b.tm;
        b.tongue = b.tm > 14 ? Math.min(el * 3.2 * C, (56 + rage * 8) * C) : Math.max(0, b.tongue - 6);
        if (b.tm === 62) AUD.sfx('lick');
        if (--b.tm <= 0) { b.st = 'tired'; b.tm = Math.round((120 - rage * 20) * Jn); b.tongue = 0; }
      } else if (b.st === 'tired') {
        if (--b.tm <= 0) goBack();
      } else if (b.st === 'back') {
        b.vy += 0.25;
        b.x += b.vx;
        b.y += b.vy;
        if (b.vy > 0 && b.y > GROUND + 8) { splash(lv, b.x + b.w / 2, GROUND); startUnder(Math.round((60 - rage * 10) / C)); }
      }
      // cansado: dá pra pisar e encostar não mata · voltando pra água: não machuca
      if (b.y < GROUND - 4 && b.st !== 'dead') bossTouch(lv, b, b.st === 'tired', { x: b.x + 2, y: b.y + 4, w: b.w - 4, h: b.h - 4 }, b.st === 'tired' || b.st === 'back');
      if (b.tongue > 4 && lv.player.alive && !lv.celebrating) {
        const th = { x: b.face > 0 ? b.x + b.w - 6 : b.x + 6 - b.tongue, y: b.y + 17, w: b.tongue, h: 6 };
        if (overlap(lv.player, th)) killPlayer('lingua');
      }
    };
    b.onHit = goBack;
    b.draw = (cam) => {
      if (b.st === 'under' || blink(b)) return;
      const bx = Math.round(b.x - cam), by = Math.round(b.y);
      if (b.tongue > 0) {
        const tx = b.face > 0 ? bx + b.w - 6 : bx + 6 - b.tongue;
        ctx.fillStyle = '#ff7fa0';
        ctx.fillRect(Math.round(tx), by + 17, Math.round(b.tongue), 6);
        ctx.fillStyle = '#e0507a';
        ctx.fillRect(Math.round(tx), by + 20, Math.round(b.tongue), 1);
        ctx.fillStyle = '#ff7fa0';
        ctx.fillRect(b.face > 0 ? Math.round(tx + b.tongue) : Math.round(tx) - 2, by + 18, 2, 4);
      }
      const fr = b.st === 'back' || b.st === 'sink' ? 'bocaFechada' : 'boca';
      drawSpr(fr, b.x + b.w / 2, b.y + b.h + 6, b.face < 0, 3, cam);
      const look = sgn(lv.player.x - b.x - b.w / 2);
      for (const ex of [12, 26]) {
        ctx.fillStyle = '#1b1214';
        ctx.fillRect(bx + ex - 1, by - 9, 8, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx + ex, by - 8, 6, 6);
        ctx.fillStyle = '#1b1214';
        if (b.st === 'tired') ctx.fillRect(bx + ex, by - 5, 6, 1);
        else ctx.fillRect(bx + ex + 2 + look, by - 6, 2, 3);
      }
      if (b.st === 'tired') {
        ctx.fillStyle = '#ff7fa0';
        ctx.fillRect(bx + 16, by + 20, 8, 10 + Math.round(Math.sin(frameN * 0.2) * 2));
        ART.drawStars(ctx, bx + b.w / 2, by - 14, frameN);
      }
    };
    return b;
  }

  // 4. O Bolado Gigante
  function boss4(lv) {
    const { aL, aR } = arenaBounds(lv);
    const sp = lv.bossSpawn;
    const b = { x: sp.x - 11, y: GROUND - 50, w: 22, h: 50, vx: 0, vy: 0, hp: D().chefeHp, maxHp: D().chefeHp, inv: 0, st: 'intro', tm: 120, face: -1, anim: 0, hops: 0, air: false, death: 'bolado', onG: true };
    say(lv, b, TX.fases[lv.idx].chefaoEntrada, 120);
    b.update = () => {
      const p = lv.player, pcx = p.x + p.w / 2, bcx = b.x + b.w / 2, rage = b.maxHp - b.hp, C = D().chefeVel, Jn = D().janela;
      b.anim++;
      if (b.inv > 0) b.inv--;
      if (b.anim % 12 === 0 && b.st !== 'chapado') addPart(lv, { kind: 'puff', x: bcx - 2, y: b.y - 2, vx: rnd(-0.2, 0.2), vy: -0.5, life: 40, r: 3 });
      if (b.st === 'intro') { b.face = sgn(pcx - bcx); if (--b.tm <= 0) { b.st = 'hop'; b.tm = 20; } }
      else if (b.st === 'hop') {
        if (b.onG) {
          if (b.air) {
            b.air = false;
            lv.shake = 8;
            AUD.sfx('land');
            puff(lv, bcx, GROUND - 2);
            for (let i = 0; i < 1 + rage; i++) lv.enemies.push(makeLeaf(rnd(aL + 10, aR - 20), -14 - i * 30));
            b.tm = Math.round((28 - rage * 6) / C);
          }
          b.vx = 0;
          if (--b.tm <= 0) {
            if (b.hops >= 3) { b.st = 'exhale'; b.tm = 80; }
            else {
              b.face = sgn(pcx - bcx);
              b.vy = -6.2;
              b.vx = b.face * (1.2 + rage * 0.35) * C;
              b.hops++;
              b.air = true;
            }
          }
        }
      } else if (b.st === 'exhale') {
        b.vx = 0;
        b.face = sgn(pcx - bcx);
        if (b.tm === 45) {
          AUD.sfx('smoke');
          for (let i = 0; i <= (rage >= 2 ? 1 : 0); i++)
            lv.enemies.push({ kind: 'smoke', active: true, alive: true, stomp: false, x: bcx, y: GROUND - 40, x0: bcx + b.face * 18, y0: GROUND - 34 - i * 34, w: 16, h: 10, vx: b.face * (0.8 + rage * 0.15) * C, life: 360, tm: 0, ph: 0, death: 'fumaca', anim: 0 });
        }
        if (--b.tm <= 0) { b.st = 'chapado'; b.tm = Math.round((140 - rage * 25) * Jn); }
      } else if (b.st === 'chapado') {
        if (--b.tm <= 0) { b.st = 'hop'; b.hops = 0; b.tm = 20; }
      } else if (b.st === 'dead') b.vx = 0;
      b.vy = Math.min(b.vy + 0.3, 6);
      const r = moveBody(lv, b);
      b.onG = r.down;
      bossTouch(lv, b, b.st === 'chapado', { x: b.x, y: b.y + 4, w: b.w, h: b.h - 4 }, b.st === 'chapado');
    };
    b.onHit = () => { b.st = 'hop'; b.hops = 0; b.tm = 40; b.vy = -4; b.vx = -b.face * 1.5; b.air = true; };
    b.draw = (cam) => {
      if (blink(b)) return;
      const fr = b.st === 'chapado' || b.st === 'dead' ? 'boladoChapado' : 'bolado';
      drawSpr(fr, b.x + b.w / 2, b.y + b.h, b.face < 0, 2, cam);
      if (b.st === 'chapado') ART.drawStars(ctx, Math.round(b.x + b.w / 2 - cam), Math.round(b.y - 4), frameN);
    };
    return b;
  }

  // 3. Soneca Suprema (fase do brunch): despertador gigante que só quer "mais 5 minutinhos"
  function bossSoneca(lv) {
    const sp = lv.bossSpawn;
    const b = { x: sp.x - 14, y: GROUND - 34, w: 28, h: 34, vx: 0, vy: 0, hp: D().chefeHp, maxHp: D().chefeHp, inv: 0, st: 'intro', tm: 120, face: -1, anim: 0, cycle: 0, death: 'sonecaChefe', onG: true };
    say(lv, b, TX.fases[lv.idx].chefaoEntrada, 120);
    b.update = () => {
      const p = lv.player, pcx = p.x + p.w / 2, bcx = b.x + b.w / 2, rage = b.maxHp - b.hp, C = D().chefeVel, Jn = D().janela;
      b.anim++;
      if (b.inv > 0) b.inv--;
      if (b.st === 'intro') { b.face = sgn(pcx - bcx); if (--b.tm <= 0) { b.st = 'walk'; b.tm = 100; } }
      else if (b.st === 'walk') {
        b.face = sgn(pcx - bcx);
        b.vx = b.face * (0.7 + rage * 0.3) * C;
        if (b.onG && b.anim % 36 === 0) b.vy = -3;
        if (--b.tm <= 0) { b.vx = 0; b.st = b.cycle++ % 2 === 0 ? 'ring' : 'complain'; b.tm = 80; }
      } else if (b.st === 'ring') {
        b.vx = 0;
        if (b.tm === 50) {
          AUD.sfx('ring');
          lv.shake = 8;
          for (const d of [-1, 1]) lv.enemies.push({ kind: 'wave', active: true, alive: true, stomp: false, x: bcx - 3, y: GROUND - 10, w: 6, h: 10, vx: d * (1.6 + rage * 0.3) * C, life: 260, death: 'sonecaChefe', anim: 0 });
        }
        if (--b.tm <= 0) { b.st = 'snooze'; b.tm = Math.round((120 - rage * 20) * Jn); }
      } else if (b.st === 'complain') {
        b.vx = 0;
        b.face = sgn(pcx - bcx);
        const shots = Math.min(3, 1 + rage);
        if (b.tm % 24 === 0 && b.tm <= shots * 24) {
          AUD.sfx('shoot');
          lv.enemies.push(makeComplaint(bcx + b.face * 16, b.tm % 48 === 0 ? GROUND - 40 : GROUND - 16, b.face * (1.0 + rage * 0.2) * C, b.anim * 16 + b.tm));
        }
        if (--b.tm <= 0) { b.st = 'snooze'; b.tm = Math.round((120 - rage * 20) * Jn); }
      } else if (b.st === 'snooze') {
        b.vx = 0;
        if (b.anim % 30 === 0) floatText(lv, bcx + 10, b.y - 2, 'Z', '#c9ecff');
        if (--b.tm <= 0) { b.st = 'walk'; b.tm = 110; }
      } else if (b.st === 'hop') {
        if (b.onG && b.vy >= 0 && --b.tm <= 0) { b.st = 'walk'; b.tm = 90; }
      } else if (b.st === 'dead') b.vx = 0;
      b.vy = Math.min(b.vy + 0.3, 6);
      const r = moveBody(lv, b);
      b.onG = r.down;
      bossTouch(lv, b, b.st === 'snooze', null, b.st === 'snooze');
    };
    b.onHit = () => { b.st = 'hop'; b.vy = -5; b.vx = -b.face * 2; b.tm = 10; AUD.sfx('ring'); };
    b.draw = (cam) => {
      if (blink(b)) return;
      let fr = 'soneca', dx = 0;
      if (b.st === 'snooze' || b.st === 'dead') fr = 'sonecaDorme';
      else if (b.st === 'ring' && b.tm < 60) { fr = 'sonecaToca'; dx = (b.anim >> 1) % 2 ? 1 : -1; }
      drawSpr(fr, b.x + b.w / 2 + dx, b.y + b.h, b.face < 0, 2, cam);
      if (fr === 'sonecaToca') {
        const cx = Math.round(b.x + b.w / 2 - cam), ty = Math.round(b.y - 2);
        ctx.fillStyle = '#ffd34d';
        ctx.fillRect(cx - 22, ty, 3, 1); ctx.fillRect(cx - 21, ty - 3, 1, 2); ctx.fillRect(cx + 19, ty, 3, 1); ctx.fillRect(cx + 20, ty - 3, 1, 2);
      }
    };
    return b;
  }
  const BOSSES = { joao: boss1, cupido: boss2, soneca: bossSoneca, bocao: boss3, bolado: boss4 };

  function updateCelebration(lv) {
    lv.celebT++;
    const b = lv.deadBoss, p = lv.player;
    if (lv.celebT < 100 && b && b.update) b.update();
    if (lv.celebT < 100 && lv.celebT % 10 === 0 && b) burst(lv, b.x + b.w / 2 + rnd(-10, 10), b.y + rnd(0, b.h), ['#ffffff', '#ffd34d', '#ff8fb1'], 6, 1.5);
    if (lv.celebT === 100) {
      puff(lv, b.x + b.w / 2, b.y + b.h / 2, true);
      AUD.sfx('pop');
      const { aL, aR } = arenaBounds(lv);
      let jx, minX = aL + 2, maxX = aR - 12;
      if (lv.def.joaoDoChefe) jx = b.x + b.w / 2 - 5;
      else if (lv.def.boss === 'bocao') {
        const a0 = lv.arenaCol * TILE, poolL = a0 + 8 * TILE, poolR = a0 + 18 * TILE;
        if (p.x + p.w / 2 < (poolL + poolR) / 2) { jx = aL + 2; maxX = poolL - 12; }
        else { jx = aR - 12; minX = poolR + 2; }
      } else jx = aR - 14;
      lv.joao = { x: clamp(jx, minX, maxX), y: GROUND - 20, w: 10, h: 20, face: -1, anim: 0, arrived: false, minX, maxX };
      lv.boss = null;
      if (lv.def.mesa) {
        lv.mesa = { kind: lv.def.mesa, x: Math.round((aL + aR) / 2), y: GROUND };
        puff(lv, lv.mesa.x, GROUND - 10, true);
      }
      AUD.play('vitoria');
    }
    const j = lv.joao;
    if (j) {
      j.anim++;
      if (!j.arrived) {
        const target = clamp(p.x + p.w / 2 + (j.x > p.x ? 16 : -16) - 5, j.minX, j.maxX);
        const d = target - j.x;
        if (Math.abs(d) > 1.2) { j.x += sgn(d) * 1.1; j.face = sgn(d); j.walking = true; }
        else {
          j.arrived = true;
          j.walking = false;
          j.arrT = lv.celebT;
          say(lv, j, TX.fases[lv.idx].joaoFinal, 175);
          AUD.sfx('heart');
        }
      } else {
        j.face = sgn(p.x - j.x);
        if (lv.celebT % 9 === 0) heartsUp(lv, (j.x + p.x) / 2 + 5, j.y - 4, 1);
        if (lv.celebT - j.arrT > 175 && mode === 'play') showClear();
      }
    }
  }

  // ------------------------------------------------------------ atualização
  function updateLevel(lv) {
    lv.t++;
    if (mode === 'dying') {
      const p = lv.player;
      p.deadT++;
      p.vy += 0.3;
      p.y += p.vy;
      updateParts(lv);
      if (p.deadT === 85) {
        lv.lives--;
        lv.deaths++;
        save.deaths++;
        writeSave();
        if (lv.lives > 0) showDeath();
        else showGameOver();
      }
      return;
    }
    updatePlayer(lv);
    if (lv.celebrating) updateCelebration(lv);
    else {
      checkArena(lv);
      updateEnemies(lv);
      if (lv.boss) lv.boss.update();
      enemyHits(lv);
      updatePickups(lv);
    }
    if (lv.celebrating) updateEnemies(lv);
    updateParts(lv);
    for (const s of lv.speech) s.t--;
    lv.speech = lv.speech.filter((s) => s.t > 0);
    if (lv.banner && ++lv.banner.t > 170) lv.banner = null;
    // câmera
    const p = lv.player;
    const target = p.x + p.w / 2 - VW / 2 + p.face * 28;
    lv.lastCam = lv.camX;
    lv.camX += (target - lv.camX) * 0.1;
    const minC = lv.arenaActive ? Math.min(lv.arenaCol * TILE, lv.w - VW) : 0;
    lv.camX = clamp(lv.camX, minC, lv.w - VW);
    if (lv.shake > 0) lv.shake--;
    updateAmb(lv);
  }

  function updateAmb(lv) {
    const kind = lv.bg.particle;
    if (lv.amb.length < 16 && Math.random() < 0.08) {
      const a = { t: 0, kind };
      if (kind === 'cheiro') Object.assign(a, { x: rnd(0, VW), y: rnd(40, 180), vx: rnd(0.1, 0.4), vy: rnd(-0.3, -0.1), life: 220 });
      else if (kind === 'folhinha') Object.assign(a, { x: rnd(0, VW), y: -4, vx: rnd(-0.2, 0.2), vy: rnd(0.3, 0.55), life: 600, c: pick(['#4f8f42', '#7cc04a', '#e8c25a']) });
      else if (kind === 'coracao') Object.assign(a, { x: rnd(0, VW), y: VH + 4, vx: rnd(-0.1, 0.1), vy: rnd(-0.5, -0.25), life: 600 });
      else if (kind === 'brilho') Object.assign(a, { x: rnd(0, VW), y: rnd(150, 222), vx: 0, vy: 0, life: 40 });
      else Object.assign(a, { x: rnd(0, VW), y: VH + 10, vx: rnd(-0.1, 0.2), vy: rnd(-0.35, -0.2), life: 700, r: rnd(6, 14) });
      lv.amb.push(a);
    }
    const dc = lv.camX - lv.lastCam;
    for (const a of lv.amb) { a.x += a.vx - dc * 0.6; a.y += a.vy; a.t++; }
    lv.amb = lv.amb.filter((a) => a.t < a.life && a.x > -20 && a.x < VW + 20 && a.y > -20);
  }

  // ------------------------------------------------------------ desenho
  function drawSpr(name, cx, bottom, flipL, scale, cam) {
    const s = S[name];
    if (!s) return;
    const w = s.w * scale, h = s.h * scale;
    ctx.drawImage(flipL ? s.l : s.r, Math.round(cx - w / 2 - cam), Math.round(bottom - h + scale), w, h);
  }
  function drawSprC(name, cx, cy, flipL, scale, cam, rot) {
    const s = S[name];
    if (!s) return;
    const w = s.w * scale, h = s.h * scale;
    if (rot) {
      ctx.save();
      ctx.translate(Math.round(cx - cam), Math.round(cy));
      ctx.rotate(rot);
      ctx.drawImage(s.r, -w / 2, -h / 2, w, h);
      ctx.restore();
    } else ctx.drawImage(flipL ? s.l : s.r, Math.round(cx - w / 2 - cam), Math.round(cy - h / 2), w, h);
  }

  function drawTiles(lv, cam, water) {
    const T = lv.tiles;
    const c0 = Math.max(0, Math.floor(cam / TILE)), c1 = Math.min(lv.cols - 1, Math.floor((cam + VW) / TILE));
    const wf = (lv.t >> 3) % 4;
    for (let r = 0; r < ROWS; r++)
      for (let c = c0; c <= c1; c++) {
        const ch = lv.map[r][c];
        if (ch === '.') continue;
        const sx = c * TILE - cam, sy = r * TILE;
        if (water) {
          if (ch === '~') ctx.drawImage(r > 0 && lv.map[r - 1][c] === '~' ? T.water[wf] : T.waterTop[wf], sx, sy);
          continue;
        }
        if (ch === '#') ctx.drawImage(r > 0 && lv.map[r - 1][c] === '#' ? T.fill : T.top, sx, sy);
        else if (ch === '=' || ch === 'W') ctx.drawImage(T.block, sx, sy);
        else if (ch === '-') ctx.drawImage(T.oneway, sx, sy);
      }
  }

  function drawEnemy(lv, e, cam) {
    switch (e.kind) {
      case 'walker':
      case 'hopper': {
        const fr = e.spr[(e.anim >> 3) % e.spr.length];
        drawSpr(fr, e.x + e.w / 2, e.y + e.h, e.dir < 0, 1, cam);
        if (e.puffy) {
          // "z" subindo em cima do travesseiro, pra deixar claro que é sono
          ctx.font = '8px "Press Start 2P", monospace';
          const k = (e.anim % 90) / 90;
          ctx.globalAlpha = k < 0.8 ? 1 : (1 - k) * 5;
          ART.textOutline(ctx, 'z', Math.round(e.x + e.w - 2 + k * 6 - cam), Math.round(e.y - 6 - k * 10), '#c9ecff', '#1b1214');
          ctx.globalAlpha = 1;
        }
        break;
      }
      case 'flyer': drawSpr(e.spr[(e.anim >> 3) % 2], e.x + e.w / 2, e.y + e.h + 2, e.dir < 0, 1, cam); break;
      case 'proj':
        if (e.spr === 'flecha') drawSprC('flecha', e.x + e.w / 2, e.y + e.h / 2, false, 1, cam, e.rot);
        else drawSprC(e.spr, e.x + e.w / 2, e.y + e.h / 2, e.vx < 0, 1, cam);
        break;
      case 'tongue': ART.drawTongue(ctx, Math.round(e.bx - cam), e.by, e.ext, lv.t); break;
      case 'leaper': if (e.y < e.by + 6) drawSpr(e.vy > -2 ? 'boca' : 'bocaFechada', e.x + 8, e.y + 12, false, 1, cam); break;
      case 'leaf': drawSprC('folha', e.x + 4, e.y + 4, Math.sin(e.tm * 0.05) < 0, 1, cam); break;
      case 'smoke': ART.drawSmoke(ctx, Math.round(e.x + 8 - cam), Math.round(e.y + 5), lv.t, 1); break;
      case 'bubble': ART.drawComplaint(ctx, e.x - cam, e.y, e.text, lv.t + e.ph); break;
      case 'wave': ART.drawWave(ctx, e.x + e.w / 2 - cam, e.y, sgn(e.vx), lv.t); break;
    }
  }

  function drawPlayer(lv, cam) {
    const p = lv.player;
    if (!p.alive) {
      const s = S.lali_jump;
      ctx.save();
      ctx.translate(Math.round(p.x + p.w / 2 - cam), Math.round(p.y + p.h / 2));
      ctx.scale(1, -1);
      ctx.drawImage(s.r, -s.w / 2, -s.h / 2);
      ctx.restore();
      return;
    }
    if (p.inv > 0 && (p.inv >> 2) % 2 === 1) return;
    let fr = 'lali_idle';
    if (!p.onGround) fr = 'lali_jump';
    else if (Math.abs(p.vx) > 0.3) fr = Math.floor(p.anim / 5) % 2 ? 'lali_run1' : 'lali_run2';
    drawSpr(fr, p.x + p.w / 2, p.y + p.h, p.face < 0, 1, cam);
  }

  function drawLevel(lv) {
    let cam = Math.round(lv.camX);
    let shy = 0;
    if (lv.shake > 0) { cam += Math.round(rnd(-2, 2)); shy = Math.round(rnd(-2, 2)); }
    ctx.save();
    ctx.translate(0, shy);
    ART.drawBackground(ctx, lv.bg, cam, lv.t, VW, VH);
    drawTiles(lv, cam, false);
    for (const cp of lv.cps) ART.drawCheckpoint(ctx, Math.round(cp.x - cam), cp.y, cp.on, lv.t);
    const item = lv.def.item;
    for (const it of lv.items) if (!it.got) drawSprC(item, it.x + 5, it.y + 5 + Math.sin((lv.t + it.x) * 0.08) * 1.5, false, 1, cam);
    for (const c of lv.cats) {
      if (c.got) continue;
      if (save.cats[c.id]) ctx.globalAlpha = 0.45;
      drawSpr((lv.t + c.x) % 160 < 8 ? 'gatoPisca' : 'gato', c.x + 6, c.y + 12, false, 1, cam);
      ctx.globalAlpha = 1;
    }
    if (lv.mesa) {
      if (lv.mesa.kind === 'brunch') ART.drawMesaBrunch(ctx, lv.mesa.x - cam, lv.mesa.y);
      else drawSpr('mesa', lv.mesa.x, lv.mesa.y, false, 1, cam);
    }
    for (const e of lv.enemies) if (e.active && e.kind !== 'leaf' && e.kind !== 'smoke') drawEnemy(lv, e, cam);
    if (lv.boss) lv.boss.draw(cam);
    if (lv.joao) {
      const j = lv.joao;
      const fr = j.walking ? ((j.anim >> 3) % 2 ? 'joao_w1' : 'joao_w2') : 'joao_idle';
      drawSpr(fr, j.x + 5, j.y + 20, j.face < 0, 1, cam);
    }
    drawPlayer(lv, cam);
    for (const e of lv.enemies) if (e.active && (e.kind === 'leaf' || e.kind === 'smoke')) drawEnemy(lv, e, cam);
    if (lv.theme === 3) { ctx.globalAlpha = 0.9; drawTiles(lv, cam, true); ctx.globalAlpha = 1; }
    drawParts(lv, cam);
    drawAmb(lv);
    for (const s of lv.speech) {
      const w = s.who;
      ART.drawBubble(ctx, Math.round(w.x + w.w / 2 - cam), Math.round(Math.max(40, w.y - 4)), s.text, VW);
    }
    ctx.restore();
    drawHUD(lv);
    if (lv.banner) drawBanner(lv.banner);
  }

  function drawParts(lv, cam) {
    for (const pt of lv.parts) {
      const a = Math.min(1, pt.life / 12);
      ctx.globalAlpha = a;
      if (pt.kind === 'px') { ctx.fillStyle = pt.color; ctx.fillRect(Math.round(pt.x - cam), Math.round(pt.y), pt.size, pt.size); }
      else if (pt.kind === 'spr') {
        const s = S[pt.name];
        if (pt.bottom) {
          const w = s.w, h = Math.max(1, Math.round(s.h * (pt.sy || 1)));
          ctx.drawImage(pt.flip ? s.l : s.r, Math.round(pt.x - w / 2 - cam), Math.round(pt.y - h + 1), w, h);
        } else drawSprC(pt.name, pt.x, pt.y, false, 1, cam);
      } else if (pt.kind === 'puff') {
        const r = pt.r * (0.6 + (1 - pt.life / pt.max) * 0.8);
        ART.circle(ctx, pt.x - cam, pt.y, r, 'rgba(225,225,220,0.85)');
      } else if (pt.kind === 'text') {
        ctx.font = '8px "Press Start 2P", monospace';
        ART.textOutline(ctx, pt.text, Math.round(pt.x - cam), Math.round(pt.y), pt.color, '#1b1214', 'center');
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawAmb(lv) {
    for (const a of lv.amb) {
      const x = Math.round(a.x), y = Math.round(a.y);
      if (a.kind === 'cheiro') {
        ctx.fillStyle = 'rgba(255,158,200,0.75)';
        const k = a.t * 0.15;
        for (let i = 0; i < 3; i++) ctx.fillRect(x + Math.round(Math.cos(k + i) * 3), y + Math.round(Math.sin(k + i) * 3), 1, 1);
      } else if (a.kind === 'coracao') {
        ctx.globalAlpha = 0.5;
        ctx.drawImage(S.miniCoracaoRosa.r, x, y);
        ctx.globalAlpha = 1;
      } else if (a.kind === 'brilho') {
        const s = a.t < 20 ? a.t / 20 : (40 - a.t) / 20;
        ctx.fillStyle = `rgba(255,255,255,${0.8 * s})`;
        ctx.fillRect(x - 1, y, 3, 1);
        ctx.fillRect(x, y - 1, 1, 3);
      } else if (a.kind === 'folhinha') {
        const sw = Math.round(Math.sin(a.t * 0.06) * 3);
        ctx.fillStyle = a.c;
        ctx.fillRect(x + sw, y, 3, 2);
        ctx.fillRect(x + sw + (sw > 0 ? -1 : 3), y + 1, 1, 1);
      } else ART.circle(ctx, x, y, a.r, 'rgba(200,214,190,0.1)');
    }
  }

  function drawHUD(lv) {
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.drawImage(S.icoLali.r, 6, 5);
    if (lv.lives === Infinity) { ART.textOutline(ctx, 'x', 18, 7); ctx.drawImage(S.infinito.r, 26, 7); }
    else ART.textOutline(ctx, 'x' + lv.lives, 18, 7);
    ctx.drawImage(S.icoGato.r, 44, 6);
    const found = lv.cats.filter((c) => save.cats[c.id]).length;
    ART.textOutline(ctx, `${found}/${lv.cats.length}`, 55, 7);
    const it = S[lv.def.item];
    ctx.drawImage(it.r, 90, 3);
    ART.textOutline(ctx, String(lv.itemCount), 104, 7);
    const b = lv.boss;
    if (b && b.st !== 'dead' && lv.arenaActive) {
      const name = UP(TX.fases[lv.idx].chefao);
      ART.textOutline(ctx, name, Math.round(VW / 2), VH - 14, '#ffd34d', '#1b1214', 'center');
      for (let i = 0; i < b.maxHp; i++) {
        ctx.globalAlpha = i < b.hp ? 1 : 0.25;
        ctx.drawImage(S.miniCoracao.r, Math.round(VW / 2 - (b.maxHp * 9) / 2) + i * 9 + 2, VH - 24);
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawBanner(bn) {
    const t = bn.t;
    const a = t < 15 ? t / 15 : t > 150 ? (170 - t) / 20 : 1;
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = 'rgba(20,10,30,0.75)';
    ctx.fillRect(0, 58, VW, 34);
    ctx.font = '8px "Press Start 2P", monospace';
    ART.textOutline(ctx, bn.top, Math.round(VW / 2), 63, '#ff8fb1', '#1b1214', 'center');
    ART.textOutline(ctx, bn.text, Math.round(VW / 2), 77, '#ffd34d', '#1b1214', 'center');
    ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------ cenas do título e do final
  const scenes = {};
  function scene(theme) {
    if (!scenes[theme]) scenes[theme] = { tiles: ART.makeTiles(theme), bg: ART.makeBackground(theme, VH), parts: [] };
    return scenes[theme];
  }
  function drawGround(sc, cam) {
    const off = -(((cam % 16) + 16) % 16);
    for (let x = off; x < VW; x += 16) {
      ctx.drawImage(sc.tiles.top, Math.round(x), 192);
      ctx.drawImage(sc.tiles.fill, Math.round(x), 208);
    }
  }
  function drawAttract() {
    const sc = scene(1);
    const cam = frameN * 0.9;
    ART.drawBackground(ctx, sc.bg, cam, frameN, VW, VH);
    drawGround(sc, cam);
    const lx = Math.round(VW * 0.62);
    const fr = (frameN >> 2) % 2 ? 'lali_run1' : 'lali_run2';
    ctx.drawImage(S[fr].r, lx, 192 - 25);
    const nx = lx - 70 + Math.round(Math.sin(frameN * 0.03) * 14);
    const hop = Math.abs(Math.sin(frameN * 0.12)) * 10;
    ctx.drawImage(S[(frameN >> 3) % 2 ? 'nariz1' : 'nariz2'].r, nx, Math.round(192 - 17 - hop));
    ctx.drawImage(S.gato.r, lx + 40, 192 - 12);
    ctx.fillStyle = 'rgba(18,10,28,0.35)';
    ctx.fillRect(0, 0, VW, VH);
  }
  function drawEnding() {
    const sc = scene(2);
    ART.drawBackground(ctx, sc.bg, frameN * 0.15, frameN, VW, VH);
    drawGround(sc, frameN * 0.15);
    const cx = Math.round(VW / 2);
    ctx.drawImage(S.lali_idle.r, cx - 22, 192 - 25);
    ctx.drawImage(S.joao_idle.l, cx + 4, 192 - 25);
    ctx.drawImage(S.gato.r, cx - 44, 192 - 12);
    if (frameN % 10 === 0) sc.parts.push({ x: cx + rnd(-20, 20), y: 165, vy: rnd(-0.9, -0.4), vx: rnd(-0.3, 0.3), life: 140, s: pick(['miniCoracao', 'miniCoracaoRosa']) });
    if (frameN % 70 === 0) {
      const fx = rnd(40, VW - 40), fy = rnd(30, 90), col = pick(['#ff8fb1', '#ffd34d', '#38b85c', '#ffffff']);
      for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; sc.parts.push({ x: fx, y: fy, vx: Math.cos(a) * 1.4, vy: Math.sin(a) * 1.4, g: 0.02, life: 60, c: col }); }
    }
    for (const p of sc.parts) {
      p.vy += p.g || 0;
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      ctx.globalAlpha = Math.min(1, p.life / 20);
      if (p.s) ctx.drawImage(S[p.s].r, Math.round(p.x), Math.round(p.y));
      else { ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
    }
    ctx.globalAlpha = 1;
    sc.parts = sc.parts.filter((p) => p.life > 0);
  }

  // ------------------------------------------------------------ telas (overlays)
  function updateTouchUI() {
    touchUI.classList.toggle('hidden', !(isTouch && mode === 'play'));
    btnPausa.classList.toggle('hidden', mode !== 'play');
  }
  function showOverlay(html, dark = true) {
    ov.innerHTML = html;
    ov.className = 'on' + (dark ? ' escuro' : '');
    ov.scrollTop = 0;
    const first = ov.querySelector('.btn.primary:not([disabled])') || ov.querySelector('button:not([disabled])');
    if (first) try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); }
    updateTouchUI();
  }
  function hideOverlay() {
    ov.className = '';
    ov.innerHTML = '';
    updateTouchUI();
  }
  ov.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    AUD.unlock();
    AUD.sfx('select');
    act(b.dataset.act, b.dataset.arg);
  });

  const icon = (name, scale = 3) => `<img src="${ART.iconURL(name, scale)}" alt="">`;
  function procIcon(w, h, fn) {
    const c = document.createElement('canvas');
    c.width = w * 4;
    c.height = h * 4;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    const t = document.createElement('canvas');
    t.width = w;
    t.height = h;
    fn(t.getContext('2d'));
    x.drawImage(t, 0, 0, w * 4, h * 4);
    return `<img src="${c.toDataURL()}" alt="">`;
  }
  // ícones dos inimigos na tela de início de cada fase (pela chave do chefão)
  const ENEMY_ICONS = {
    joao: () => icon('nariz1') + icon('narizinho') + icon('chefe1_a', 2),
    cupido: () => icon('coracao') + icon('flecha') + icon('cupido1'),
    soneca: () => procIcon(40, 17, (x) => ART.drawComplaint(x, 1, 1, 'POXA', 0)) + icon('despertador1') + icon('travesseiro'),
    bocao: () => procIcon(20, 34, (x) => ART.drawTongue(x, 10, 33, 1, 0)) + icon('boca'),
    bolado: () => icon('folha') + icon('baseado1') + procIcon(26, 20, (x) => ART.drawSmoke(x, 13, 10, 0, 1)),
  };

  function nextLevelIndex() {
    const i = save.cleared.findIndex((c) => !c);
    return i < 0 ? 0 : i;
  }
  function showTitle(aviso) {
    mode = 'title';
    L = null;
    const progress = save.cleared.some((c) => c);
    const allDone = save.cleared.every((c) => c);
    const label = allDone ? '▶ JOGAR DE NOVO' : progress ? `▶ CONTINUAR · FASE ${nextLevelIndex() + 1}` : '▶ JOGAR';
    showOverlay(`
      <div class="painel sem-fundo titulo-tela">
        <div class="logo"><span class="l1">SUPER</span><span class="l2">${esc(UP(TX.nomeDela))}</span><span class="l3">WORLD</span></div>
        <div class="sub">${esc(TX.subtitulo)}</div>
        ${aviso ? `<p class="aviso">${esc(aviso)}</p>` : ''}
        <div class="menu">
          <button class="btn primary" data-act="jogar">${label}</button>
        </div>
        <div class="dif-titulo">DIFICULDADE</div>
        <div class="difs">${DIFS.map((d, i) => `<button class="btn dif${i === save.dif ? ' sel' : ''}" data-act="dif" data-arg="${i}">${esc(UP(d.nome))}</button>`).join('')}</div>
        <p class="dif-desc">${esc(D().desc)}</p>
        <div class="linha">
          <button class="btn sec" data-act="fases">ESCOLHER FASE</button>
          ${volHTML()}
        </div>
        <p class="miudo" style="margin-top:1.2em">${isTouch ? 'Use os botões na tela para andar e pular' : 'Setas ou A/D andam · Espaço pula · Esc pausa'}</p>
      </div>`, false);
    AUD.play('titulo');
  }
  function showSelect() {
    mode = 'select';
    const cards = TX.fases.map((f, i) => {
      const unlocked = i < save.unlocked || save.cleared[i] || i === 0;
      const found = Object.keys(save.cats).filter((k) => k.startsWith(i + '-')).length;
      const thumb = save.cleared[i] ? `<img src="fotos/fase${i + 1}.jpg" alt="">` : unlocked ? '?' : '🔒';
      return `<button class="card" data-act="fase" data-arg="${i}" ${unlocked ? '' : 'disabled'}>
        <div class="thumb">${thumb}</div>
        <div class="num">FASE ${i + 1}</div>
        <div class="nome">${esc(f.nome)}</div>
        <div class="gatos">${icon('icoGato', 2)} ${found}/3</div>
      </button>`;
    }).join('');
    showOverlay(`
      <div class="painel">
        <h2>ESCOLHA A FASE</h2>
        <div class="grade">${cards}</div>
        <div class="linha">
          <button class="btn sec" data-act="titulo">◀ VOLTAR</button>
          ${hasProgress() ? '<button class="btn rosa" data-act="zerar" data-arg="fases">APAGAR PROGRESSO</button>' : ''}
        </div>
      </div>`);
  }
  function hasProgress() {
    return save.cleared.some(Boolean) || save.unlocked > 1 || Object.keys(save.cats).length > 0 || save.deaths > 0;
  }
  function showConfirmReset(from) {
    mode = 'confirm';
    showOverlay(`
      <div class="painel morte">
        <h1>APAGAR PROGRESSO?</h1>
        <p>Isso tranca as fases de novo e apaga os gatinhos encontrados e o contador de mortes. A dificuldade e o som continuam como estão.</p>
        <div class="menu">
          <button class="btn sec" data-act="zerarNao" data-arg="${from}">NÃO, VOLTAR</button>
          <button class="btn rosa" data-act="zerarSim">SIM, APAGAR TUDO</button>
        </div>
      </div>`);
  }
  function showIntro() {
    const f = TX.fases[L.idx];
    mode = 'intro';
    showOverlay(`
      <div class="painel tema${L.theme}">
        <div class="fase-num">FASE ${L.idx + 1} DE ${NF}</div>
        <h1>${esc(UP(f.nome))}</h1>
        <p>${esc(f.intro)}</p>
        <div class="inimigos">${(ENEMY_ICONS[L.def.boss] || (() => ''))()}</div>
        <p class="objetivo">${esc(f.objetivo)}</p>
        <p class="miudo">Ache os 3 gatinhos pretos escondidos! · Dificuldade: ${esc(UP(D().nome))}</p>
        <div class="linha"><button class="btn primary" data-act="comecar">COMEÇAR ▶</button></div>
      </div>`);
  }
  function livesHTML(n) {
    if (n === Infinity) return `<div class="vidas"><img src="${ART.iconURL('icoLali', 4)}" alt=""><img src="${ART.iconURL('infinito', 4)}" alt="infinitas"></div>`;
    let h = '';
    for (let i = 0; i < Math.max(3, n); i++) h += `<img src="${ART.iconURL('icoLali', 4)}" class="${i < n ? '' : 'perdida'}" alt="">`;
    return `<div class="vidas">${h}</div>`;
  }
  function showDeath() {
    mode = 'death';
    const msg = pick(TX.mortes[L.deathType] || TX.mortes.buraco);
    showOverlay(`
      <div class="painel morte">
        <h1>OPS!</h1>
        <p>${esc(msg)}</p>
        ${livesHTML(L.lives)}
        <div class="linha"><button class="btn primary" data-act="respawn">TENTAR DE NOVO ▶</button></div>
      </div>`);
  }
  function showGameOver() {
    mode = 'gameover';
    AUD.play('gameover');
    const msg = pick(TX.mortes[L.deathType] || TX.mortes.buraco);
    const btns = L.bossReached
      ? `<button class="btn primary" data-act="chefao">TENTAR O CHEFAO DE NOVO</button><button class="btn sec" data-act="reiniciar">RECOMEÇAR A FASE</button>`
      : `<button class="btn primary" data-act="reiniciar">RECOMEÇAR A FASE</button>`;
    showOverlay(`
      <div class="painel morte">
        <h1>GAME OVER</h1>
        <p>${esc(msg)}</p>
        <p class="objetivo">${esc(pick(TX.gameOver))}</p>
        <div class="menu">${btns}<button class="btn sec" data-act="titulo">MENU INICIAL</button></div>
      </div>`);
  }
  function pauseGame() {
    if (mode !== 'play') return;
    mode = 'pause';
    keys.left = keys.right = keys.jump = false;
    showOverlay(`
      <div class="painel">
        <h1>PAUSA</h1>
        <div class="menu">
          <button class="btn primary" data-act="continuar">CONTINUAR</button>
          <button class="btn sec" data-act="reiniciar">RECOMEÇAR A FASE</button>
          <button class="btn sec" data-act="difciclo">DIFICULDADE: ${esc(UP(D().nome))}</button>
          ${volHTML()}
          <button class="btn sec" data-act="titulo">MENU INICIAL</button>
        </div>
      </div>`);
    AUD.suspend();
  }
  function resumeGame() {
    mode = 'play';
    hideOverlay();
    AUD.resume();
    jumpQueued = false;
  }
  function showClear() {
    mode = 'clear';
    const i = L.idx, f = TX.fases[i];
    save.cleared[i] = true;
    save.unlocked = Math.max(save.unlocked, Math.min(NF, i + 2));
    writeSave();
    const found = L.cats.filter((c) => save.cats[c.id]).length;
    showOverlay(`
      <div class="painel tema${L.theme}">
        <h2>FASE ${i + 1} CONCLUIDA!</h2>
        <div class="conteudo">
          <div class="polaroid"><img src="fotos/fase${i + 1}.jpg" alt=""><div class="leg">${esc(f.nome)}</div></div>
          <div class="lado">
            <div class="mem">♥ MEMORIA DESBLOQUEADA</div>
            <p>${esc(f.memoria)}</p>
            <div class="stats">
              <span>${icon('icoGato', 2)} ${found}/3 gatinhos</span>
              <span>${icon(L.def.item, 2)} ${L.itemCount}</span>
              <span>mortes: ${L.deaths}</span>
            </div>
            <button class="btn primary" data-act="proxima">${i < NF - 1 ? 'PROXIMA FASE ▶' : 'CONTINUAR ▶'}</button>
          </div>
        </div>
      </div>`);
    updateTouchUI();
  }
  function showEnding() {
    mode = 'ending';
    L = null;
    scene(2).parts = [];
    const total = Object.keys(save.cats).length;
    const fotos = TX.fases.map((f, i) => `<figure><img src="fotos/fase${i + 1}.jpg" alt=""><figcaption>${esc(f.nome)}</figcaption></figure>`).join('');
    showOverlay(`
      <div class="painel final">
        <h1>VOCE ZEROU!</h1>
        <h2>Feliz 6 meses, ${esc(TX.nomeDela)} ♥</h2>
        <div class="carta">${esc(TX.mensagemFinal)}</div>
        ${(TX.figurinhas || []).length ? `<div class="figurinhas">${TX.figurinhas.map((f) => `<img src="${esc(f)}" alt="">`).join('')}</div>` : ''}
        <div class="galeria">${fotos}</div>
        <div class="stats" style="justify-content:center">
          <span>${icon('icoGato', 2)} ${total}/${NF * 3} gatinhos</span>
          <span>morreu ${save.deaths} vezes (todas de amor)</span>
        </div>
        <div class="assinatura">${esc(TX.assinatura)}</div>
        <div class="linha">
          <button class="btn primary" data-act="titulo">MENU INICIAL</button>
          <button class="btn rosa" data-act="zerar" data-arg="final">RECOMEÇAR DO ZERO</button>
        </div>
      </div>`, false);
    AUD.play('final');
  }

  function startLevel(idx, skipIntro) {
    L = createLevel(idx);
    resetActors(L);
    AUD.play(L.def.music);
    if (skipIntro) { mode = 'play'; hideOverlay(); }
    else showIntro();
  }
  function respawn() {
    // no "muito fácil" volta do último chão firme; nos outros, do checkpoint
    resetActors(L, D().voltaOnde && L.safe ? L.safe : null, true);
    mode = 'play';
    hideOverlay();
    AUD.play(L.def.music);
  }

  function act(a, arg) {
    switch (a) {
      case 'jogar': goFullscreen(); startLevel(nextLevelIndex()); break;
      case 'fases': showSelect(); break;
      case 'fase': goFullscreen(); startLevel(+arg); break;
      case 'vol': {
        const i = Math.max(0, Math.min(VOLS.length - 1, volIdx() + (+arg)));
        save.vol = VOLS[i];
        AUD.setVolume(save.vol);
        writeSave();
        ov.querySelectorAll('.vol-barra').forEach((el) => (el.innerHTML = volBarHTML()));
        ov.querySelectorAll('.vol-num').forEach((el) => (el.textContent = volLabel()));
        AUD.sfx('item'); // amostra do novo volume
        break;
      }
      case 'titulo': AUD.resume(); showTitle(); break;
      case 'comecar': mode = 'play'; hideOverlay(); jumpQueued = false; break;
      case 'respawn': respawn(); break;
      case 'dif': {
        save.dif = +arg;
        writeSave();
        showTitle();
        const b = ov.querySelector('.btn.dif.sel');
        if (b) b.focus();
        break;
      }
      case 'difciclo': {
        // trocar no meio da fase: vale na hora e as vidas viram as da nova dificuldade
        save.dif = (save.dif + 1) % DIFS.length;
        writeSave();
        if (L) L.lives = D().vidas;
        const b = ov.querySelector('[data-act=difciclo]');
        if (b) b.textContent = 'DIFICULDADE: ' + UP(D().nome);
        break;
      }
      case 'zerar': showConfirmReset(arg); break;
      case 'zerarNao': if (arg === 'final') showEnding(); else showSelect(); break;
      case 'zerarSim':
        save = Object.assign(defSave(), { dif: save.dif, vol: save.vol });
        writeSave();
        showTitle('Progresso apagado! Agora é só escolher a dificuldade e jogar.');
        break;
      case 'chefao': L.lives = D().vidas; respawn(); break;
      case 'reiniciar': AUD.resume(); startLevel(L.idx, true); break;
      case 'continuar': resumeGame(); break;
      case 'proxima': if (L.idx < NF - 1) startLevel(L.idx + 1); else showEnding(); break;
    }
  }

  // ------------------------------------------------------------ laço principal
  const portraitBlocked = () => isTouch && window.innerHeight > window.innerWidth;
  function update() {
    frameN++;
    if (portraitBlocked()) return;
    if (L && (mode === 'play' || mode === 'dying')) updateLevel(L);
  }
  function render() {
    ctx.imageSmoothingEnabled = false;
    if (L && mode !== 'title' && mode !== 'select') drawLevel(L);
    else if (mode === 'ending') drawEnding();
    else drawAttract();
  }
  let last = performance.now(), acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    let n = 0;
    while (acc >= 1 / 60 && n < 5) { update(); acc -= 1 / 60; n++; }
    if (n === 5) acc = 0;
    render();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (mode === 'play') pauseGame(); else AUD.suspend(); }
    else if (mode !== 'pause') AUD.resume();
  });

  // ------------------------------------------------------------ início (com atalhos para teste)
  function boot() {
    const fase = parseInt(params.get('fase'), 10);
    const tela = params.get('tela');
    if (fase >= 1 && fase <= NF) {
      L = createLevel(fase - 1);
      const col = parseInt(params.get('x'), 10);
      if (col >= 0) L.respawn = { x: col * TILE + 3, y: 0 };
      resetActors(L);
      mode = 'play';
      updateTouchUI();
      if (tela === 'intro') showIntro();
      else if (tela === 'morte') { L.deathType = 'coracao'; L.lives = 2; showDeath(); }
      else if (tela === 'gameover') { L.deathType = 'nariz'; L.bossReached = true; showGameOver(); }
      else if (tela === 'clear') showClear();
      else if (tela === 'pausa') pauseGame();
      const passos = Math.min(5000, parseInt(params.get('passos'), 10) || 0);
      for (let i = 0; i < passos; i++) update();
      return;
    }
    if (tela === 'sprites') {
      mode = 'select';
      const imgs = Object.keys(S).map((k) => `<div style="display:inline-block;margin:6px;text-align:center;font-size:8px"><img style="image-rendering:pixelated;background:#7a8aa0" src="${ART.iconURL(k, 4)}"><br>${k}</div>`).join('');
      showOverlay(`<div class="painel" style="max-width:none">${imgs}</div>`);
      return;
    }
    if (tela === 'fases') showSelect();
    else if (tela === 'final') showEnding();
    else showTitle();
  }
  const fontReady = document.fonts && document.fonts.load ? document.fonts.load('8px "Press Start 2P"').catch(() => {}) : Promise.resolve();
  Promise.race([fontReady, new Promise((r) => setTimeout(r, 1500))]).then(() => {
    boot();
    requestAnimationFrame(frame);
  });
  window.__jogo = {
    get L() { return L; }, get mode() { return mode; }, keys, act, startLevel, save: () => save,
    step(n = 1) { for (let i = 0; i < n; i++) update(); },
    jump() { jumpQueued = true; },
  };
})();
