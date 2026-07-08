/* ==========================================================
   星语谷物语 · 主循环 / 渲染 / 输入 / 粒子 / 光照
   ========================================================== */
const MAIN = (() => {
  const T = D.TILE;
  const canvas = document.getElementById('world');
  const ctx = canvas.getContext('2d');
  const titleFx = document.getElementById('titleFx');
  const tctx = titleFx.getContext('2d');
  let dpr = 1, cw = 0, chh = 0, scale = 1;
  let ground = null, lightCv = null, lightCtx = null, vignette = null;
  let mini = null, showMap = false;
  const cam = { x: 0, y: 0 };
  const keys = {};
  const mouse = { x: 0, y: 0, down: false };
  let inPlay = false;
  let lastT = 0;
  const P = [];          // 世界粒子
  const rain = [];       // 屏幕雨/雪
  const titleP = [];     // 标题花瓣

  /* ================= 启动 ================= */
  function boot() {
    UI.init();
    PORTRAITS.preload();
    resize();
    window.addEventListener('resize', resize);
    bindInput();
    requestAnimationFrame(loop);
  }
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cw = window.innerWidth; chh = window.innerHeight;
    canvas.width = cw * dpr; canvas.height = chh * dpr;
    canvas.style.width = cw + 'px'; canvas.style.height = chh + 'px';
    titleFx.width = cw; titleFx.height = chh;
    scale = Math.max(0.6, Math.min(1.25, chh / 950));
    lightCv = document.createElement('canvas');
    lightCv.width = cw; lightCv.height = chh;
    lightCtx = lightCv.getContext('2d');
    vignette = document.createElement('canvas');
    vignette.width = cw; vignette.height = chh;
    const vc = vignette.getContext('2d');
    const g = vc.createRadialGradient(cw / 2, chh / 2, Math.min(cw, chh) * 0.42, cw / 2, chh / 2, Math.max(cw, chh) * 0.72);
    g.addColorStop(0, 'rgba(30,20,40,0)'); g.addColorStop(1, 'rgba(30,20,40,.20)');
    vc.fillStyle = g; vc.fillRect(0, 0, cw, chh);
  }
  function begin(isNew, name, hair) {
    if (isNew) GAME.newGame(name, hair);
    else if (!GAME.load()) { UI.toast('没有找到存档', '📂'); return; }
    rebake();
    UI.hideTitle();
    UI.refreshHUD(); UI.refreshHotbar(); UI.selectSlot(GAME.player.sel);
    inPlay = true;
    if (isNew) UI.toast('用锄头开垦农田，种下第一颗种子吧！', '🌱');
  }
  function rebake() {
    ground = ART.bakeGround(WORLD, GAME.season());
    mini = document.createElement('canvas');
    mini.width = WORLD.W * 3; mini.height = WORLD.H * 3;
    mini.getContext('2d').drawImage(ground, 0, 0, mini.width, mini.height);
  }

  /* ================= 输入 ================= */
  const KEYMAP = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
  function bindInput() {
    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      const mv = KEYMAP[e.code];
      if (mv) { keys[mv] = true; e.preventDefault(); return; }
      if (e.repeat) return;
      if (e.code === 'Escape') {
        if (!UI.escape() && inPlay) UI.openMenu();
        e.preventDefault(); return;
      }
      if (e.code === 'Tab') {
        e.preventDefault();
        if (inPlay && !UI.isBlocking()) { showMap = !showMap; AUDIO.sfx('ui'); }
        return;
      }
      if (UI.isBlocking()) {
        if (['Space', 'Enter', 'KeyX', 'KeyC'].includes(e.code) && UI.dialogueActive) { UI.advanceDialogue(); e.preventDefault(); }
        return;
      }
      if (!inPlay) return;
      const idx = '1234567890-='.split('').findIndex((c, i) => e.key === c || (e.code === 'Digit' + c));
      if ('1234567890-='.includes(e.key) && e.key.length === 1) { UI.selectSlot('1234567890-='.indexOf(e.key)); return; }
      switch (e.code) {
        case 'KeyC': if (GAME.fishing) GAME.fishInput(true); else GAME.useTool(); break;
        case 'KeyX': case 'Space': case 'Enter':
          if (GAME.fishing) GAME.fishInput(true); else GAME.interact(); e.preventDefault(); break;
        case 'KeyG': GAME.giftToNearby(); break;
        case 'KeyF': GAME.eatSelected(); break;
        case 'KeyV':
          if (GAME.knowsFirebolt && !charging) { charging = true; chargeLevel = 0; }
          break;
        case 'ShiftLeft': case 'ShiftRight': GAME.dash(); break;
        case 'KeyE': UI.openMenu(); break;
        case 'KeyM': GAME.options.music = !GAME.options.music; AUDIO.setMusicOn(GAME.options.music); UI.toast(GAME.options.music ? '音乐开启' : '音乐关闭', '🎵'); break;
      }
    });
    window.addEventListener('keyup', e => {
      const mv = KEYMAP[e.code]; if (mv) keys[mv] = false;
      if (['KeyC', 'KeyX', 'Space', 'Enter'].includes(e.code) && GAME.fishing) GAME.fishInput(false);
      if (e.code === 'KeyV' && charging) { charging = false; GAME.fireboltRelease(); }
    });
    canvas.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
    canvas.addEventListener('mousedown', e => {
      if (!inPlay) return;
      if (UI.dialogueActive) { UI.advanceDialogue(); return; }
      if (UI.isBlocking()) return;
      AUDIO.unlock();
      if (e.button === 0) { mouse.down = true; if (GAME.fishing) GAME.fishInput(true); else GAME.useTool(); }
      else if (e.button === 2) { if (!GAME.fishing) GAME.interact(); }
    });
    window.addEventListener('mouseup', e => {
      mouse.down = false;
      if (e.button === 0 && GAME.fishing) GAME.fishInput(false);
    });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => {
      if (!inPlay || UI.isBlocking()) return;
      const d = e.deltaY > 0 ? 1 : -1;
      UI.selectSlot(((GAME.player.sel + d) % 12 + 12) % 12);
    }, { passive: true });
  }
  /* 鼠标所指的世界 tile / 世界坐标 */
  function mouseTile() {
    if (!inPlay || !GAME.player) return null;
    const wx = mouse.x / scale + cam.x, wy = mouse.y / scale + cam.y;
    return { tx: Math.floor(wx / T), ty: Math.floor(wy / T) };
  }
  function mouseWorld() {
    if (!inPlay || !GAME.player) return null;
    return { x: mouse.x / scale + cam.x, y: mouse.y / scale + cam.y };
  }
  let hurtT = 0;
  let shakeAmp = 0, shakeT = 0, flashT = 0, flashMax = 1;
  const slashes = [];        // 斩击弧
  const afterimages = [];    // 冲刺残影
  const shockwaves = [];     // 冲击波
  let charging = false, chargeLevel = 0;

  /* ================= 主循环（rAF + 定时器兜底：窗口被遮挡时继续运行） ================= */
  let lastStep = 0;
  function loop(t) {
    requestAnimationFrame(loop);
    step(t);
  }
  setInterval(() => {
    const t = performance.now();
    if (t - lastStep > 90) step(t);   // rAF 停摆（窗口被遮挡）时兜底
  }, 45);
  function step(t) {
    lastStep = t;
    const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
    lastT = t;
    const ts = t / 1000;
    if (!inPlay) { renderTitle(ts, dt); return; }
    // 蓄力（不受 isBlocking 影响，但对话/菜单时停）
    if (charging && !UI.isBlocking()) chargeLevel = GAME.fireboltCharge(dt);
    if (!UI.isBlocking()) GAME.update(dt, keys);
    // 视觉计时器衰减（独立于 hitstop）
    if (shakeT > 0) { shakeT -= dt; if (shakeT <= 0) shakeAmp = 0; }
    if (flashT > 0) flashT -= dt;
    render(ts, dt);
  }
  function applyShake() {
    if (shakeAmp <= 0.1 || shakeT <= 0) return { x: 0, y: 0 };
    const k = shakeT > 0 ? shakeAmp * (shakeT / 0.32) : 0;
    return { x: (Math.random() - 0.5) * k * 2, y: (Math.random() - 0.5) * k * 2 };
  }

  /* ================= 标题动画 ================= */
  function renderTitle(ts, dt) {
    if (document.getElementById('title').classList.contains('hidden')) return;
    tctx.clearRect(0, 0, cw, chh);
    if (titleP.length < 26 && Math.random() < 0.1)
      titleP.push({ x: Math.random() * cw, y: -20, vx: 20 + Math.random() * 30, vy: 28 + Math.random() * 36, r: 4 + Math.random() * 5, a: Math.random() * 6.28, va: (Math.random() - 0.5) * 3 });
    for (let i = titleP.length - 1; i >= 0; i--) {
      const p = titleP[i];
      p.x += (p.vx + Math.sin(ts + p.a) * 16) * dt; p.y += p.vy * dt; p.a += p.va * dt;
      if (p.y > chh + 20 || p.x > cw + 30) { titleP.splice(i, 1); continue; }
      tctx.save(); tctx.translate(p.x, p.y); tctx.rotate(p.a);
      tctx.fillStyle = 'rgba(255,214,228,.85)';
      tctx.beginPath(); tctx.ellipse(0, 0, p.r, p.r * 0.62, 0, 0, 6.28); tctx.fill();
      tctx.fillStyle = 'rgba(255,255,255,.5)';
      tctx.beginPath(); tctx.ellipse(-p.r * 0.25, -p.r * 0.2, p.r * 0.4, p.r * 0.22, 0, 0, 6.28); tctx.fill();
      tctx.restore();
    }
  }

  /* ================= 游戏渲染 ================= */
  function render(ts, dt) {
    if (GAME.dungeon) { renderDungeon(ts, dt); return; }
    const p = GAME.player;
    // 摄像机
    const vw = cw / scale, vh = chh / scale;
    const txx = Math.max(0, Math.min(WORLD.W * T - vw, p.x - vw / 2));
    const tyy = Math.max(0, Math.min(WORLD.H * T - vh, p.y - vh / 2 - 20));
    cam.x += (txx - cam.x) * Math.min(1, dt * 7);
    cam.y += (tyy - cam.y) * Math.min(1, dt * 7);
    const sh = applyShake();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#2b2436'; ctx.fillRect(0, 0, cw, chh);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, (-cam.x + sh.x) * dpr * scale, (-cam.y + sh.y) * dpr * scale);
    ctx.imageSmoothingEnabled = true;
    // 地面
    if (ground) ctx.drawImage(ground, 0, 0);
    const x0 = Math.floor(cam.x / T) - 1, y0 = Math.floor(cam.y / T) - 1;
    const x1 = Math.ceil((cam.x + vw) / T) + 1, y1 = Math.ceil((cam.y + vh) / T) + 1;
    // 耕地 & 作物 & 洒水器
    const sea = GAME.season();
    for (const key of Object.keys(GAME.plots)) {
      const [tx, ty] = key.split(',').map(Number);
      if (tx < x0 || tx > x1 || ty < y0 || ty > y1) continue;
      const plot = GAME.plots[key];
      ART.drawTilled(ctx, tx, ty, plot.watered, sea);
      if (plot.crop) {
        const def = D.CROPS[plot.crop.id];
        ART.drawCrop(ctx, tx, ty, def, plot.crop.vis, def.stages.length, plot.crop.withered, ts);
      }
      if (plot.sprinkler) ART.drawSprinkler(ctx, tx, ty, ts);
    }
    // 水面高光
    ART.drawWater(ctx, WORLD, x0, y0, x1, y1, ts);
    // 目标格提示
    drawTargetHint();
    // 杂草 & 采集物
    for (const w of WORLD.weeds) if (w.tx >= x0 && w.tx <= x1 && w.ty >= y0 && w.ty <= y1) ART.drawWeed(ctx, w.tx, w.ty, ts);
    for (const f of WORLD.forage) if (f.tx >= x0 && f.tx <= x1 && f.ty >= y0 && f.ty <= y1) ART.drawForage(ctx, f, ts);
    // —— Y 排序精灵 ——
    const night = GAME.isNight();
    const sprites = [];
    const shopOpen = GAME.hourF() >= 9 && GAME.hourF() < 17;
    sprites.push({ y: (WORLD.house.ty + 4) * T - 4, d: () => ART.drawHouse(ctx, WORLD.house.tx, WORLD.house.ty, night, GAME.houseUp, ts) });
    sprites.push({ y: (WORLD.shop.ty + 4) * T - 4, d: () => ART.drawShopB(ctx, WORLD.shop.tx, WORLD.shop.ty, night, shopOpen, ts) });
    sprites.push({ y: (WORLD.stand.ty + 2) * T - 4, d: () => ART.drawStand(ctx, WORLD.stand.tx, WORLD.stand.ty, night, ts) });
    for (const sh of WORLD.smallHouses) sprites.push({ y: (sh.ty + 3) * T - 4, d: () => ART.drawSmallHouse(ctx, sh.tx, sh.ty, night, sh.roof, sh.wall) });
    sprites.push({ y: (WORLD.bin.ty + 1) * T - 8, d: () => ART.drawBin(ctx, WORLD.bin.tx, WORLD.bin.ty, ts, GAME.bin.length > 0) });
    sprites.push({ y: (WORLD.fountain.ty + 2) * T, d: () => ART.drawFountain(ctx, WORLD.fountain.tx, WORLD.fountain.ty, ts) });
    for (const l of WORLD.lamps) sprites.push({ y: (l.ty + 1) * T - 6, d: () => ART.drawLamp(ctx, l.tx, l.ty, night, ts) });
    sprites.push({ y: (WORLD.shrine.ty + WORLD.shrine.h) * T - 4, d: () => ART.drawShrine(ctx, WORLD.shrine, ts, night) });
    sprites.push({ y: (WORLD.starStone.ty + 1) * T - 4, d: () => ART.drawStarStone(ctx, WORLD.starStone, ts, night) });
    sprites.push({ y: (WORLD.dungeonDoor.ty + 1) * T - 2, d: () => ART.drawDungeonDoor(ctx, WORLD.dungeonDoor, ts, night) });
    sprites.push({ y: (WORLD.camp.ty + WORLD.camp.h) * T - 6, d: () => ART.drawCamp(ctx, WORLD.camp, ts, night) });
    for (const m of GAME.fieldMonsters) sprites.push({ y: m.y, d: () => ART.drawMonster(ctx, m, ts) });
    for (const a of WORLD.animals) {
      if (a.x < (x0 - 1) * T || a.x > (x1 + 1) * T || a.y < (y0 - 1) * T || a.y > (y1 + 1) * T) continue;
      sprites.push({ y: a.y, d: () => ART.drawAnimal(ctx, a, ts) });
    }
    for (const fc of WORLD.fences) sprites.push({ y: (fc.ty + 1) * T - 14, d: () => ART.drawFence(ctx, fc.tx, fc.ty) });
    for (const tr of WORLD.trees) {
      if (tr.tx < x0 - 1 || tr.tx > x1 + 1 || tr.ty < y0 - 2 || tr.ty > y1 + 2) continue;
      if (tr.shake > 0) tr.shake = Math.max(0, tr.shake - dt * 3);
      sprites.push({ y: (tr.ty + 1) * T - 6, d: tr.stump ? () => ART.drawStump(ctx, tr.tx, tr.ty) : () => ART.drawTree(ctx, tr, sea, ts) });
    }
    for (const r of WORLD.rocks) if (r.tx >= x0 && r.tx <= x1 && r.ty >= y0 && r.ty <= y1)
      sprites.push({ y: (r.ty + 1) * T - 4, d: () => ART.drawRock(ctx, r, ts) });
    for (const npc of Object.values(GAME.npcs)) {
      if (!npc.visible) continue;
      const def = D.NPCS[npc.id];
      sprites.push({ y: npc.y, d: () => ART.drawChibi(ctx, { x: npc.x, y: npc.y, dir: npc.dir, phase: npc.phase, moving: npc.moving, skin: def.chibi, blink: npc.blink, t: ts }) });
    }
    sprites.push({ y: GAME.cat.y, d: () => ART.drawCat(ctx, GAME.cat, ts) });
    // 玩家
    const act = p.acting;
    sprites.push({
      y: p.y, d: () => {
        if (p.invulnT > 0 && Math.floor(ts * 12) % 2 === 0) return;   // 受击闪烁
        ART.drawChibi(ctx, {
          x: p.x, y: p.y, dir: p.dir, phase: p.phase, moving: p.moving,
          skin: { hair: p.hair, hairStyle: 'player', dress: '#E8899E', accent: '#FDF3E6', hat: true, eye: '#5A7C9E' },
          blink: p.blink, t: ts,
          tool: act ? act.tool : (GAME.fishing ? 'tool_rod' : null),
          toolT: act ? act.t / act.dur : (GAME.fishing ? 0.8 : undefined),
        });
      }
    });
    sprites.sort((a, b) => a.y - b.y);
    for (const s of sprites) s.d();
    drawCombatFX(dt);
    drawProjectiles(ts);
    // 钓鱼浮标
    drawBobber(ts);
    // 世界粒子
    updateParticles(dt, ts, x0, y0, x1, y1);
    // —— 屏幕空间 ——
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawWeather(dt);
    drawLighting(ts);
    ctx.drawImage(vignette, 0, 0, cw, chh);
    drawMinimap();
    drawFishingUI(ts);
    drawHurtFlash(dt);
  }

  /* ================= 星陨遗迹渲染 ================= */
  function renderDungeon(ts, dt) {
    const p = GAME.player, dgn = GAME.dungeon;
    const roomW = dgn.W * T, roomH = dgn.H * T;
    cam.x = (roomW - cw / scale) / 2;
    cam.y = (roomH - chh / scale) / 2;
    const sh = applyShake();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#17131E'; ctx.fillRect(0, 0, cw, chh);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, (-cam.x + sh.x) * dpr * scale, (-cam.y + sh.y) * dpr * scale);
    // 地砖与墙
    for (let ty = 0; ty < dgn.H; ty++) for (let tx = 0; tx < dgn.W; tx++)
      ART.drawDungeonTile(ctx, tx, ty, dgn.tiles[ty * dgn.W + tx], dgn.floor, ts);
    // 入口拱门（顶部）
    const B = ART.dgnBand(dgn.floor);
    ctx.fillStyle = 'rgba(8,6,12,.9)';
    ART.rr(ctx, 7 * T + 6, 8, 2 * T - 12, T - 10, 10); ctx.fill();
    ctx.strokeStyle = B.wallHi; ctx.lineWidth = 4;
    ART.rr(ctx, 7 * T + 6, 8, 2 * T - 12, T - 10, 10); ctx.stroke();
    ctx.fillStyle = 'rgba(255,246,225,.55)';
    ctx.font = 'bold 13px "PingFang SC",sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('⬆ 出口', 8 * T, T - 22);
    // 火把 & 阶梯 & 宝箱
    for (const [tx, ty] of dgn.torches) ART.drawTorch(ctx, tx, ty, ts);
    if (dgn.ladder) ART.drawLadderDown(ctx, dgn.ladder, ts);
    if (dgn.chest) ART.drawChest(ctx, dgn.chest, ts);
    // 魔物 + 玩家（Y 排序）
    const sprites = [];
    for (const m of dgn.monsters) sprites.push({ y: m.y, d: () => ART.drawMonster(ctx, m, ts) });
    const act = p.acting;
    sprites.push({
      y: p.y, d: () => {
        if (p.invulnT > 0 && Math.floor(ts * 12) % 2 === 0) return;
        ART.drawChibi(ctx, {
          x: p.x, y: p.y, dir: p.dir, phase: p.phase, moving: p.moving,
          skin: { hair: p.hair, hairStyle: 'player', dress: '#E8899E', accent: '#FDF3E6', hat: true, eye: '#5A7C9E' },
          blink: p.blink, t: ts,
          tool: act ? act.tool : null,
          toolT: act ? act.t / act.dur : undefined,
        });
      }
    });
    sprites.sort((a, b) => a.y - b.y);
    for (const s of sprites) s.d();
    drawCombatFX(dt);
    drawProjectiles(ts);
    updateParticles(dt, ts, 0, 0, dgn.W, dgn.H);
    // —— 幽暗光照 ——
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lightCtx.clearRect(0, 0, cw, chh);
    lightCtx.fillStyle = 'rgba(10,8,20,.62)';
    lightCtx.fillRect(0, 0, cw, chh);
    lightCtx.globalCompositeOperation = 'destination-out';
    const toScreen = (wx, wy) => ({ x: (wx - cam.x) * scale, y: (wy - cam.y) * scale });
    const spots = [{ ...toScreen(p.x, p.y - 24), r: 150 * scale, k: 0.85 }];
    for (const [tx2, ty2] of dgn.torches) spots.push({ ...toScreen((tx2 + 0.5) * T, (ty2 + 0.6) * T), r: 110 * scale, k: 0.8 });
    if (dgn.ladder) spots.push({ ...toScreen((dgn.ladder.tx + 0.5) * T, (dgn.ladder.ty + 0.5) * T), r: 70 * scale, k: 0.6 });
    for (const b of GAME.projectiles) spots.push({ ...toScreen(b.x, b.y), r: 60 * scale, k: 0.8 });
    for (const s of spots) {
      const g = lightCtx.createRadialGradient(s.x, s.y, s.r * 0.15, s.x, s.y, s.r);
      g.addColorStop(0, `rgba(255,255,255,${s.k})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      lightCtx.fillStyle = g;
      lightCtx.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
    }
    lightCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightCv, 0, 0, cw, chh);
    ctx.drawImage(vignette, 0, 0, cw, chh);
    // 层数标牌
    ctx.fillStyle = 'rgba(251,243,230,.92)';
    ART.rr(ctx, cw / 2 - 110, 12, 220, 34, 12); ctx.fill();
    ctx.strokeStyle = '#8A6248'; ctx.lineWidth = 2.5;
    ART.rr(ctx, cw / 2 - 110, 12, 220, 34, 12); ctx.stroke();
    ctx.fillStyle = '#4A3323'; ctx.font = 'bold 16px "Kaiti SC","PingFang SC",serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${D.DUNGEON.name} · 第 ${dgn.floor} 层`, cw / 2, 30);
    ctx.textBaseline = 'alphabetic';
    drawHurtFlash(dt);
  }

  function drawProjectiles(ts) {
    for (const b of GAME.projectiles) {
      const rad = b.charged ? 30 : 16;
      const g = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, rad);
      if (b.charged) { g.addColorStop(0, 'rgba(230,250,255,.98)'); g.addColorStop(0.35, 'rgba(150,200,255,.8)'); g.addColorStop(1, 'rgba(120,160,255,0)'); }
      else { g.addColorStop(0, 'rgba(200,240,255,.95)'); g.addColorStop(0.4, 'rgba(120,190,255,.6)'); g.addColorStop(1, 'rgba(120,190,255,0)'); }
      ctx.fillStyle = g; ctx.fillRect(b.x - rad, b.y - rad, rad * 2, rad * 2);
      ART.ell(ctx, b.x, b.y, b.charged ? 9 : 5, b.charged ? 9 : 5, '#EAF6FF');
      if (b.charged) { ctx.fillStyle = 'rgba(255,255,255,.9)'; ART.star(ctx, b.x, b.y, 6); }
    }
  }

  /* 斩击弧 / 残影 / 冲击波，统一在这里更新+绘制 */
  function drawCombatFX(dt) {
    for (let i = afterimages.length - 1; i >= 0; i--) {
      const a = afterimages[i]; a.life -= dt;
      if (a.life <= 0) { afterimages.splice(i, 1); continue; }
      ART.drawAfterimage(ctx, a);
    }
    for (let i = slashes.length - 1; i >= 0; i--) {
      const s = slashes[i]; s.age += dt;
      if (s.age >= s.dur) { slashes.splice(i, 1); continue; }
      ART.drawSlash(ctx, s);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const s = shockwaves[i]; s.life -= dt;
      if (s.life <= 0) { shockwaves.splice(i, 1); continue; }
      ART.drawShockwave(ctx, s);
    }
    // 蓄力光环（玩家脚下）
    if (charging && chargeLevel > 0.02) {
      const p = GAME.player;
      const full = chargeLevel >= 1;
      const r = 16 + chargeLevel * 20;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(p.x, p.y - 22, 2, p.x, p.y - 22, r);
      g.addColorStop(0, full ? 'rgba(255,255,255,.9)' : 'rgba(180,225,255,.7)');
      g.addColorStop(1, 'rgba(120,180,255,0)');
      ctx.fillStyle = g; ctx.fillRect(p.x - r, p.y - 22 - r, r * 2, r * 2);
      // 汇聚环
      ctx.strokeStyle = full ? 'rgba(255,240,180,.95)' : `rgba(200,235,255,${0.4 + chargeLevel * 0.5})`;
      ctx.lineWidth = full ? 3 : 2;
      const rot = lastT / 200;
      for (let k = 0; k < 3; k++) {
        const a = rot + k * 2.094;
        const rr2 = r * (1.2 - chargeLevel * 0.5);
        ART.ell(ctx, p.x + Math.cos(a) * rr2, p.y - 22 + Math.sin(a) * rr2 * 0.7, full ? 3 : 2.2, full ? 3 : 2.2, ctx.strokeStyle);
      }
      ctx.restore();
    }
  }
  function drawHurtFlash(dt) {
    if (hurtT > 0) {
      hurtT -= dt;
      ctx.fillStyle = `rgba(220,60,70,${Math.min(0.32, hurtT * 0.8)})`;
      ctx.fillRect(0, 0, cw, chh);
    }
    if (flashT > 0) {
      ctx.fillStyle = `rgba(255,255,255,${(flashT / flashMax) * 0.34})`;
      ctx.fillRect(0, 0, cw, chh);
    }
    drawComboCounter();
  }
  function drawComboCounter() {
    const c = GAME.combo;
    if (!c || c.n < 2) return;
    const alpha = Math.min(1, c.t / 0.5);
    const pop = comboPopT > 0 ? 1 + comboPopT * 2.2 : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    const x = cw - 130, y = chh * 0.42;
    ctx.font = `italic 900 ${Math.round(46 * pop)}px "Trebuchet MS",sans-serif`;
    ctx.fillStyle = '#FFF3B8';
    ctx.strokeStyle = 'rgba(120,70,30,.85)'; ctx.lineWidth = 5;
    ctx.strokeText(c.n, x, y); ctx.fillText(c.n, x, y);
    ctx.font = '700 17px "PingFang SC",sans-serif';
    ctx.fillStyle = '#FFE0A8';
    ctx.strokeText('连击', x + 34, y - 4); ctx.fillText('连击', x + 34, y - 4);
    ctx.restore();
    if (comboPopT > 0) comboPopT -= 0.016;
  }
  let comboPopT = 0;

  /* ================= 小地图（Tab） ================= */
  function drawMinimap() {
    if (!showMap || !mini) return;
    const pad = 8, mx = 14, my = chh - mini.height - 40;
    ctx.fillStyle = 'rgba(251,243,230,.92)';
    ART.rr(ctx, mx - pad, my - pad, mini.width + pad * 2, mini.height + pad * 2 + 22, 12); ctx.fill();
    ctx.strokeStyle = '#8A6248'; ctx.lineWidth = 3;
    ART.rr(ctx, mx - pad, my - pad, mini.width + pad * 2, mini.height + pad * 2 + 22, 12); ctx.stroke();
    ctx.drawImage(mini, mx, my);
    const k = 3 / T; // world px → mini px
    const dot = (wx, wy, r, col) => { ART.ell(ctx, mx + wx * k, my + wy * k, r, r, col); };
    for (const npc of Object.values(GAME.npcs)) if (npc.visible) dot(npc.x, npc.y, 2.6, '#F09CB8');
    dot(GAME.cat.x, GAME.cat.y, 2.2, '#FFFFFF');
    ctx.fillStyle = '#9AE8E0';
    ART.star(ctx, mx + (WORLD.starStone.tx + 0.5) * 3, my + (WORLD.starStone.ty + 0.5) * 3, 3.4);
    ctx.fillStyle = '#E86A5A';
    ART.star(ctx, mx + (WORLD.shrine.tx + 1.5) * 3, my + (WORLD.shrine.ty + 1) * 3, 3.2);
    // 玩家（金色呼吸点）
    const tw = 3 + Math.sin(lastT / 300) * 0.8;
    dot(GAME.player.x, GAME.player.y, tw + 1.5, 'rgba(255,255,255,.9)');
    dot(GAME.player.x, GAME.player.y, tw, '#E9A83C');
    ctx.fillStyle = '#8A6248'; ctx.font = '600 12px "PingFang SC",sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('星语谷 · Tab 关闭', mx + mini.width / 2, my + mini.height + 15);
  }

  function drawTargetHint() {
    const s = GAME.selItem(); if (!s) return;
    const it = D.item(s.id);
    if (it.type !== 'tool' && it.type !== 'seed' && it.type !== 'placeable') return;
    const tgt = GAME.targetTile();
    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    ART.rr(ctx, tgt.tx * T + 3, tgt.ty * T + 3, T - 6, T - 6, 9);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawBobber(ts) {
    const F = GAME.fishing; if (!F || !F.spot) return;
    const bx = (F.spot.tx + 0.5) * T, by = (F.spot.ty + 0.5) * T;
    if (F.phase === 'cast') return;
    const bob = F.phase === 'bite' ? Math.sin(ts * 30) * 3 + 4 : Math.sin(ts * 2.5) * 2;
    ART.ell(ctx, bx, by + bob * 0.3 + 2, 7, 3, 'rgba(255,255,255,.3)');
    ART.ell(ctx, bx, by - 4 + bob, 5.5, 5.5, '#E8506A');
    ART.ell(ctx, bx, by - 7 + bob, 5.5, 4, '#FDF6EC');
    if (F.phase === 'bite') {
      ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#FF4A5A'; ctx.strokeStyle = '#FFF'; ctx.lineWidth = 5;
      ctx.strokeText('!', bx, by - 30 + bob); ctx.fillText('!', bx, by - 30 + bob);
    }
  }

  /* ================= 钓鱼面板 ================= */
  function drawFishingUI(ts) {
    const F = GAME.fishing; if (!F) return;
    if (F.phase === 'wait' || F.phase === 'bite') {
      ctx.font = '600 15px "PingFang SC",sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 6;
      ctx.fillText(F.phase === 'wait' ? '安静等待鱼儿上钩…（点击收竿）' : '快点击！', cw / 2, chh - 130);
      ctx.shadowBlur = 0;
      return;
    }
    if (F.phase !== 'reel') return;
    const H = Math.min(400, chh * 0.55), W = 46;
    const x = cw - 150, y = (chh - H) / 2;
    // 背板
    ctx.fillStyle = 'rgba(251,243,230,.94)';
    ART.rr(ctx, x - 26, y - 48, 108, H + 96, 18); ctx.fill();
    ctx.strokeStyle = '#8A6248'; ctx.lineWidth = 3;
    ART.rr(ctx, x - 26, y - 48, 108, H + 96, 18); ctx.stroke();
    ctx.font = 'bold 15px "PingFang SC",sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#4A3323';
    ctx.fillText('🎣', x + 28, y - 24);
    // 轨道
    ctx.fillStyle = 'rgba(127,181,214,.25)';
    ART.rr(ctx, x, y, W, H, 12); ctx.fill();
    // 浮条
    const BH = 0.30;
    const barY = y + (1 - F.barPos - BH) * H;
    ctx.fillStyle = F.inBar ? 'rgba(143,191,110,.85)' : 'rgba(237,187,98,.8)';
    ART.rr(ctx, x + 3, barY, W - 6, BH * H, 9); ctx.fill();
    // 鱼
    const fy = y + (1 - F.fishPos) * H;
    ctx.save(); ctx.translate(x + W / 2, fy);
    ctx.rotate(Math.sin(ts * 6) * 0.2);
    ctx.fillStyle = '#5E97BC';
    ctx.beginPath(); ctx.ellipse(0, 0, 12, 8, 0, 0, 6.28); ctx.fill();
    ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(17, -6); ctx.lineTo(17, 6); ctx.closePath(); ctx.fill();
    ART.ell(ctx, -5, -2, 1.6, 1.6, '#FFF');
    ctx.restore();
    // 进度
    ctx.fillStyle = 'rgba(138,98,72,.25)';
    ART.rr(ctx, x + W + 10, y, 12, H, 6); ctx.fill();
    ctx.fillStyle = F.progress > 0.6 ? '#8FBF6E' : F.progress > 0.3 ? '#EDBB62' : '#E2799E';
    const ph = H * Math.max(0, Math.min(1, F.progress));
    ART.rr(ctx, x + W + 10, y + H - ph, 12, ph, 6); ctx.fill();
    ctx.font = '600 13px "PingFang SC",sans-serif'; ctx.fillStyle = '#8A6248';
    ctx.fillText('按住左键上浮', x + 28, y + H + 30);
  }

  /* ================= 光照 ================= */
  const LIGHT_KEYS = [
    [5.5, [24, 30, 68], 0.55], [6, [255, 164, 110], 0.13], [7.2, [255, 214, 165], 0.05],
    [8.5, [255, 255, 255], 0], [16.5, [255, 255, 255], 0], [17.5, [255, 178, 120], 0.10],
    [19, [216, 122, 112], 0.24], [20.5, [47, 58, 112], 0.46], [22, [24, 30, 68], 0.58], [26.01, [18, 22, 52], 0.65],
  ];
  function ambientAt(h) {
    for (let i = 0; i < LIGHT_KEYS.length - 1; i++) {
      const a = LIGHT_KEYS[i], b = LIGHT_KEYS[i + 1];
      if (h >= a[0] && h <= b[0]) {
        const k = (h - a[0]) / (b[0] - a[0]);
        return { c: a[1].map((v, j) => v + (b[1][j] - v) * k), a: a[2] + (b[2] - a[2]) * k };
      }
    }
    return { c: [20, 26, 62], a: 0.62 };
  }
  function drawLighting(ts) {
    const h = GAME.hourF();
    const amb = ambientAt(h);
    let alpha = amb.a;
    if (GAME.weather === 'rain' || GAME.weather === 'storm') alpha = Math.min(0.72, alpha + 0.13);
    if (alpha < 0.02) return;
    lightCtx.clearRect(0, 0, cw, chh);
    lightCtx.globalCompositeOperation = 'source-over';
    lightCtx.fillStyle = `rgba(${amb.c[0] | 0},${amb.c[1] | 0},${amb.c[2] | 0},${alpha})`;
    lightCtx.fillRect(0, 0, cw, chh);
    const isDark = h >= 18.5 || h < 5.2;
    if (alpha > 0.2 && isDark) {
      lightCtx.globalCompositeOperation = 'destination-out';
      const spots = [];
      const toScreen = (wx, wy) => ({ x: (wx - cam.x) * scale, y: (wy - cam.y) * scale });
      // 玩家光环
      spots.push({ ...toScreen(GAME.player.x, GAME.player.y - 24), r: 130 * scale, k: 0.75 });
      // 路灯
      for (const l of WORLD.lamps) spots.push({ ...toScreen((l.tx + 0.5) * T, (l.ty + 0.4) * T), r: 120 * scale, k: 0.9 });
      // 窗光
      const hs = WORLD.house; spots.push({ ...toScreen((hs.tx + 0.85) * T, (hs.ty + 1.8) * T), r: 60 * scale, k: 0.65 });
      spots.push({ ...toScreen((hs.tx + 5.1) * T, (hs.ty + 1.8) * T), r: 60 * scale, k: 0.65 });
      const sp = WORLD.shop; spots.push({ ...toScreen((sp.tx + 3) * T, (sp.ty + 3.2) * T), r: 80 * scale, k: 0.6 });
      for (const sh of WORLD.smallHouses) spots.push({ ...toScreen((sh.tx + 2) * T, (sh.ty + 2.2) * T), r: 55 * scale, k: 0.55 });
      // 星之祠烛光 & 星见石辉光
      const sr = WORLD.shrine;
      spots.push({ ...toScreen((sr.tx + sr.w / 2) * T, (sr.ty + sr.h) * T - 20), r: 70 * scale, k: 0.5 });
      const st = WORLD.starStone;
      spots.push({ ...toScreen((st.tx + 0.5) * T, (st.ty + 0.4) * T), r: 90 * scale, k: 0.55 });
      for (const s of spots) {
        const g = lightCtx.createRadialGradient(s.x, s.y, s.r * 0.12, s.x, s.y, s.r);
        g.addColorStop(0, `rgba(255,255,255,${s.k})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        lightCtx.fillStyle = g;
        lightCtx.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
      }
      lightCtx.globalCompositeOperation = 'source-over';
    }
    ctx.drawImage(lightCv, 0, 0, cw, chh);
  }

  /* ================= 天气粒子（屏幕） ================= */
  function drawWeather(dt) {
    const w = GAME.weather;
    if (w === 'rain' || w === 'storm') {
      const want = w === 'storm' ? 150 : 90;
      while (rain.length < want) rain.push({ x: Math.random() * (cw + 200) - 100, y: Math.random() * chh, l: 14 + Math.random() * 14, s: 620 + Math.random() * 300 });
      ctx.strokeStyle = 'rgba(180,210,240,.42)'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (const r of rain) {
        r.x += dt * 90; r.y += dt * r.s;
        if (r.y > chh) { r.y = -20; r.x = Math.random() * (cw + 200) - 150; }
        ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + 3.4, r.y + r.l);
      }
      ctx.stroke();
    } else if (w === 'snow') {
      const want = 80;
      while (rain.length < want) rain.push({ x: Math.random() * cw, y: Math.random() * chh, l: 1.6 + Math.random() * 2.6, s: 34 + Math.random() * 40, ph: Math.random() * 6.28 });
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      for (const r of rain) {
        r.ph += dt; r.x += Math.sin(r.ph) * 24 * dt; r.y += dt * r.s;
        if (r.y > chh) { r.y = -8; r.x = Math.random() * cw; }
        ctx.beginPath(); ctx.arc(r.x, r.y, r.l, 0, 6.28); ctx.fill();
      }
    } else if (rain.length) rain.length = 0;
  }

  /* ================= 世界粒子 ================= */
  function updateParticles(dt, ts, x0, y0, x1, y1) {
    const sea = GAME.season(), night = GAME.isNight();
    // 樱花瓣 / 落叶
    if ((sea === 'spring' || sea === 'fall') && P.filter(p => p.type === 'petal').length < 24 && Math.random() < 0.12) {
      P.push({
        type: 'petal', x: cam.x + Math.random() * cw / scale, y: cam.y - 20,
        vx: 18 + Math.random() * 26, vy: 30 + Math.random() * 26, a: Math.random() * 6.28, va: (Math.random() - 0.5) * 3,
        life: 12, size: sea === 'spring' ? 3.4 + Math.random() * 2.4 : 4.5 + Math.random() * 3,
        col: sea === 'spring' ? 'rgba(255,214,228,.88)' : ['rgba(224,145,63,.85)', 'rgba(200,85,47,.8)', 'rgba(232,180,90,.85)'][Math.random() * 3 | 0],
      });
    }
    // 萤火虫
    if (night && (sea === 'summer' || sea === 'spring') && P.filter(p => p.type === 'fly').length < 26 && Math.random() < 0.15) {
      P.push({ type: 'fly', x: cam.x + Math.random() * cw / scale, y: cam.y + Math.random() * chh / scale, ph: Math.random() * 6.28, life: 10 + Math.random() * 8 });
    }
    // 蝴蝶
    if (!night && (sea === 'spring' || sea === 'summer') && GAME.weather === 'sunny' && P.filter(p => p.type === 'bfly').length < 4 && Math.random() < 0.01) {
      P.push({ type: 'bfly', x: cam.x + Math.random() * cw / scale, y: cam.y + Math.random() * chh / scale, ph: Math.random() * 6.28, life: 20, col: ['#F6C8DE', '#FBE9A8', '#C8DEF6'][Math.random() * 3 | 0] });
    }
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.life -= dt;
      if (p.life <= 0) { P.splice(i, 1); continue; }
      switch (p.type) {
        case 'petal':
          p.x += (p.vx + Math.sin(ts * 1.5 + p.a) * 18) * dt; p.y += p.vy * dt; p.a += p.va * dt;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
          ctx.fillStyle = p.col;
          ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.6, 0, 0, 6.28); ctx.fill();
          ctx.restore(); break;
        case 'fly': {
          p.ph += dt; p.x += Math.sin(p.ph * 0.9) * 26 * dt; p.y += Math.cos(p.ph * 0.7) * 20 * dt;
          const glow = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(p.ph * 3));
          const g = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, 9);
          g.addColorStop(0, `rgba(220,255,160,${glow})`); g.addColorStop(1, 'rgba(220,255,160,0)');
          ctx.fillStyle = g; ctx.fillRect(p.x - 9, p.y - 9, 18, 18);
          break;
        }
        case 'bfly': {
          p.ph += dt * 2; p.x += Math.sin(p.ph * 0.6) * 42 * dt; p.y += Math.cos(p.ph * 0.44) * 30 * dt;
          const flap = Math.abs(Math.sin(ts * 14 + p.ph));
          ctx.save(); ctx.translate(p.x, p.y);
          ctx.fillStyle = p.col;
          ctx.beginPath(); ctx.ellipse(-3 * flap - 1, 0, 4.5 * flap + 0.5, 3.4, -0.4, 0, 6.28); ctx.fill();
          ctx.beginPath(); ctx.ellipse(3 * flap + 1, 0, 4.5 * flap + 0.5, 3.4, 0.4, 0, 6.28); ctx.fill();
          ctx.restore(); break;
        }
        case 'puff':
          p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt;
          ctx.globalAlpha = Math.min(1, p.life * 2);
          ART.ell(ctx, p.x, p.y, p.size * Math.min(1, p.life + 0.5), p.size * Math.min(1, p.life + 0.5), p.col);
          ctx.globalAlpha = 1; break;
        case 'drop':
          p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt;
          ctx.globalAlpha = Math.min(1, p.life * 3);
          ART.ell(ctx, p.x, p.y, 2, 2.8, 'rgba(150,205,240,.9)');
          ctx.globalAlpha = 1; break;
        case 'spark':
          p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 200 * dt;
          ctx.globalAlpha = Math.min(1, p.life * 2.5);
          ctx.fillStyle = p.col; ART.star(ctx, p.x, p.y, 2.6);
          ctx.globalAlpha = 1; break;
        case 'sparkle': {
          const k = 1 - p.life / p.max;
          ctx.globalAlpha = Math.sin(Math.min(1, p.life / p.max) * Math.PI);
          ctx.fillStyle = p.col; ART.star(ctx, p.x, p.y - k * 26, 3.4 + k * 2);
          ctx.globalAlpha = 1; break;
        }
        case 'heart': {
          p.y -= 26 * dt; p.x += Math.sin(ts * 4 + p.ph) * 12 * dt;
          ctx.globalAlpha = Math.min(1, p.life);
          ctx.fillStyle = '#F0708E'; ART.heartShape(ctx, p.x, p.y, 5);
          ctx.globalAlpha = 1; break;
        }
        case 'ripple': {
          const k = 1 - p.life / p.max;
          ctx.globalAlpha = (1 - k) * 0.6;
          ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(p.x, p.y, 6 + k * 22 * p.size, (6 + k * 22 * p.size) * 0.5, 0, 0, 6.28); ctx.stroke();
          ctx.globalAlpha = 1; break;
        }
        case 'dmg': {
          p.y -= (p.crit ? 44 : 34) * dt;
          const pop = p.crit ? (1 + Math.max(0, (p.life - 0.7) * 3) * 0.5) : 1;
          ctx.font = `900 ${Math.round((p.big ? 21 : 15) * pop)}px "Trebuchet MS","PingFang SC",sans-serif`;
          ctx.textAlign = 'center';
          ctx.globalAlpha = Math.min(1, p.life * 2.5);
          ctx.strokeStyle = 'rgba(40,20,26,.85)'; ctx.lineWidth = p.crit ? 4 : 3;
          ctx.strokeText(p.txt, p.x, p.y);
          ctx.fillStyle = p.col; ctx.fillText(p.txt, p.x, p.y);
          if (p.crit) {
            ctx.font = `700 ${Math.round(11 * pop)}px "PingFang SC",sans-serif`;
            ctx.fillStyle = '#FFD98A';
            ctx.fillText('暴击!', p.x, p.y - 18 * pop);
          }
          ctx.globalAlpha = 1; break;
        }
        case 'poof': {
          const k = 1 - p.life / p.max;
          ctx.globalAlpha = (1 - k) * 0.8;
          ART.ell(ctx, p.x + p.vx * k * 20, p.y + p.vy * k * 20 - k * 10, 4 + k * 7, 4 + k * 7, p.col);
          ctx.globalAlpha = 1; break;
        }
        case 'leafbit':
          p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.a += p.va * dt;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
          ctx.globalAlpha = Math.min(1, p.life * 2);
          ctx.fillStyle = p.col;
          ctx.beginPath(); ctx.ellipse(0, 0, 4, 2.6, 0, 0, 6.28); ctx.fill();
          ctx.globalAlpha = 1; ctx.restore(); break;
      }
    }
  }
  /* —— 供 GAME 调用的特效 —— */
  const fx = {
    puff(tile, col) {
      for (let i = 0; i < 7; i++) P.push({ type: 'puff', x: (tile.tx + 0.5) * T + (Math.random() - 0.5) * 26, y: (tile.ty + 0.7) * T, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 40, size: 3 + Math.random() * 3, life: 0.6, col: col || '#C8A070' });
    },
    droplets(tile) {
      for (let i = 0; i < 9; i++) P.push({ type: 'drop', x: (tile.tx + 0.5) * T + (Math.random() - 0.5) * 30, y: (tile.ty + 0.3) * T, vx: (Math.random() - 0.5) * 50, vy: -20 - Math.random() * 60, life: 0.7 });
    },
    leaves(tile, type) {
      const col = type === 'cherry' && GAME.season() === 'spring' ? 'rgba(255,214,228,.9)' : 'rgba(127,190,88,.9)';
      for (let i = 0; i < 8; i++) P.push({ type: 'leafbit', x: (tile.tx + 0.5) * T + (Math.random() - 0.5) * 40, y: tile.ty * T - 20 - Math.random() * 30, vx: (Math.random() - 0.5) * 80, vy: -10 - Math.random() * 30, a: Math.random() * 6.28, va: (Math.random() - 0.5) * 8, life: 1.1, col });
    },
    sparks(tile) {
      for (let i = 0; i < 6; i++) P.push({ type: 'spark', x: (tile.tx + 0.5) * T + (Math.random() - 0.5) * 20, y: (tile.ty + 0.5) * T, vx: (Math.random() - 0.5) * 140, vy: -60 - Math.random() * 80, life: 0.5, col: ['#FFE9A8', '#FFF', '#F0C860'][i % 3] });
    },
    sparkle(tile) {
      for (let i = 0; i < 6; i++) P.push({ type: 'sparkle', x: (tile.tx + 0.2 + Math.random() * 0.6) * T, y: (tile.ty + 0.2 + Math.random() * 0.5) * T, life: 0.7 + Math.random() * 0.4, max: 1, col: ['#FFF8D8', '#FBD98A', '#FFFFFF'][i % 3] });
    },
    ripple(tile, size = 1) {
      P.push({ type: 'ripple', x: (tile.tx + 0.5) * T, y: (tile.ty + 0.5) * T, life: 0.9, max: 0.9, size });
    },
    hearts(npc) {
      for (let i = 0; i < 5; i++) P.push({ type: 'heart', x: npc.x + (Math.random() - 0.5) * 30, y: npc.y - 50 - Math.random() * 16, ph: Math.random() * 6.28, life: 1.2 + Math.random() * 0.5 });
    },
    dmgText(x, y, n, col, crit) {
      P.push({ type: 'dmg', x: x + (Math.random() - 0.5) * 14, y, txt: (crit ? '' : '') + Math.round(n), col: col || '#FFF3B8', life: crit ? 1.0 : 0.8, big: crit || n >= 12, crit: !!crit });
    },
    poof(x, y, col) {
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        P.push({ type: 'poof', x, y, vx: Math.cos(a), vy: Math.sin(a), life: 0.45, max: 0.45, col: col || '#C8C8C8' });
      }
    },
    hurt() { hurtT = 0.42; },
    shake(amp) { shakeAmp = Math.max(shakeAmp, amp); shakeT = 0.32; },
    flash(a) { flashT = a; flashMax = a; },
    slash(x, y, ang, sweep, iron) { slashes.push({ x, y, ang, age: 0, dur: sweep ? 0.26 : 0.19, sweep, iron }); },
    afterimage(p) { afterimages.push({ x: p.x, y: p.y, dir: p.dir, iron: GAME.selItem() && GAME.selItem().id === 'tool_sword_iron', life: 0.22, max: 0.22 }); },
    shockwave(x, y) { shockwaves.push({ x, y, life: 0.5, max: 0.5 }); },
    comboPop() { comboPopT = 0.2; },
    shards(x, y, col, n) {
      for (let i = 0; i < (n || 5); i++) {
        const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 140;
        P.push({ type: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.32 + Math.random() * 0.2, col });
      }
    },
    magicTrail(x, y, big) {
      P.push({ type: 'poof', x: x + (Math.random() - 0.5) * 6, y: y + (Math.random() - 0.5) * 6, vx: 0, vy: 0, life: big ? 0.4 : 0.28, max: big ? 0.4 : 0.28, col: big ? 'rgba(160,210,255,.8)' : 'rgba(140,195,255,.6)' });
    },
    magicBurst(x, y, big) {
      const n = big ? 14 : 7;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2, sp = (big ? 130 : 80) + Math.random() * 60;
        P.push({ type: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.35 + Math.random() * 0.25, col: big ? '#CFEBFF' : '#A8D8FF' });
      }
      P.push({ type: 'poof', x, y, vx: 0, vy: 0, life: 0.35, max: 0.35, col: big ? 'rgba(200,235,255,.9)' : 'rgba(160,210,255,.75)' });
    },
    deathBurst(x, y, col, big) {
      const n = big ? 18 : 9;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = (big ? 120 : 70) + Math.random() * 110;
        P.push({ type: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50, life: 0.4 + Math.random() * 0.35, col });
      }
      for (let i = 0; i < (big ? 8 : 4); i++) {
        const a = i / (big ? 8 : 4) * Math.PI * 2;
        P.push({ type: 'poof', x, y, vx: Math.cos(a) * (big ? 2 : 1.2), vy: Math.sin(a) * (big ? 2 : 1.2), life: 0.5, max: 0.5, col });
      }
    },
  };

  /* 确定性推进（供自动化测试/调试） */
  function debugStep(seconds) {
    const n = Math.ceil(seconds / 0.02);
    for (let i = 0; i < n; i++) GAME.update(0.02, keys);
    render(performance.now() / 1000, 0.016);
  }

  window.addEventListener('DOMContentLoaded', boot);
  return Object.assign({ begin, rebake, debugStep, get mouseTile() { return mouseTile(); }, get mouseWorld() { return mouseWorld(); } }, fx);
})();
