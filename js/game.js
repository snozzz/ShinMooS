/* ==========================================================
   星语谷物语 · 核心玩法逻辑
   ========================================================== */
const GAME = (() => {
  const T = D.TILE;
  const SAVE_KEY = 'starwhisper_valley_save_v1';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ri = (a, b) => Math.floor(rnd(a, b + 1));

  const G = {
    state: 'title',
    player: null, time: null, weather: 'sunny', weatherTomorrow: 'sunny',
    plots: {}, bin: [], npcs: {}, cat: null,
    stats: null, ach: new Set(), collected: new Set(), soldCrops: new Set(),
    options: { music: true, sfx: true },
    canUp: false, houseUp: false, hasRod: false,
    fishing: null,
    dungeon: null, fieldMonsters: [], projectiles: [],
    lore: new Set(), purchased: new Set(), knowsFirebolt: false,
    invasionTonight: false, invasionSpawned: false, tonightKills: 0,
    returnPos: null,
    combo: { n: 0, t: 0 }, hitstopT: 0,
  };

  /* ================= 初始化 ================= */
  function newGame(name, hairColor) {
    G.state = 'play';
    G.player = {
      x: 24.9 * T, y: 8.4 * T, dir: 0, phase: 0, moving: false,
      name: name || '小星', hair: hairColor,
      energy: 100, maxEnergy: 100, money: 500,
      hp: 50, maxHp: 50, invulnT: 0,
      dashT: 0, dashCd: 0, dashVx: 0, dashVy: 0, lastMoveX: 0, lastMoveY: 1,
      inv: new Array(24).fill(null), sel: 0,
      waterLeft: 40, waterCap: 40,
      acting: null, blinkT: 3, blink: false,
    };
    G.combo = { n: 0, t: 0 }; G.hitstopT = 0;
    const inv = G.player.inv;
    inv[0] = { id: 'tool_hoe', n: 1 }; inv[1] = { id: 'tool_can', n: 1 };
    inv[2] = { id: 'tool_axe', n: 1 }; inv[3] = { id: 'tool_pick', n: 1 };
    inv[4] = { id: 'tool_scythe', n: 1 };
    inv[5] = { id: 'seed_turnip', n: 15 }; inv[6] = { id: 'riceball', n: 2 };
    G.time = { day: 1, seasonI: 0, year: 1, minutes: 360, abs: 1 };
    G.weather = 'sunny'; G.weatherTomorrow = rollWeather('spring');
    G.plots = {}; G.bin = [];
    G.stats = { earned: 0, cropsHarvested: 0, fishCaught: 0, rocksBroken: 0, petCount: 0, caughtStar: false, wishes: 0, visitedStarHill: false, kills: 0, maxFloor: 0, nightKills: 0 };
    G.ach = new Set(); G.collected = new Set(); G.soldCrops = new Set();
    G.canUp = false; G.houseUp = false; G.hasRod = false; G.fishing = null;
    G.wishedToday = false; G.buffToday = null;
    G.dungeon = null; G.fieldMonsters = []; G.projectiles = [];
    G.lore = new Set(); G.purchased = new Set(); G.knowsFirebolt = false;
    G.invasionTonight = false; G.invasionSpawned = false; G.tonightKills = 0;
    setTimeout(() => unlockLore('estella'), 4000);
    for (const id of Object.keys(D.NPCS)) G.npcs[id] = mkNpc(id);
    G.cat = { x: (WORLD.catHome.tx + 0.5) * T, y: (WORLD.catHome.ty + 0.8) * T, dir: 0, state: 'sit', phase: 0, waitT: 2, heartT: 0, petToday: false, tx: 0, ty: 0 };
    WORLD.rocks.length = 0; WORLD.weeds.length = 0;
    WORLD.dailyRegen(G.time.abs, season(), G.plots);
    WORLD.spawnAnimals(season(), G.weather);
    AUDIO.setSeason('spring'); AUDIO.setWeather('sunny');
  }
  function mkNpc(id) {
    const home = D.NPCS[id].home;
    return { id, x: (home.x + 0.5) * T, y: (home.y + 0.9) * T, dir: 0, phase: 0, moving: false, target: null, waitT: rnd(1, 3), hearts: 0, talked: false, gifted: false, visible: false, blink: false, blinkT: rnd(2, 5), talkCount: 0 };
  }

  /* ================= 世界之书 ================= */
  function unlockLore(id) {
    if (G.lore.has(id)) return;
    const entry = D.LORE.find(l => l.id === id);
    if (!entry) return;
    G.lore.add(id);
    UI.toast(`世界之书新增：「${entry.title}」`, '📖', null, 'ach');
    AUDIO.sfx('ding');
  }

  const season = () => D.SEASONS[G.time.seasonI];
  const hourF = () => G.time.minutes / 60;
  const isNight = () => hourF() >= 19.5 || hourF() < 5.5;
  function rollWeather(sea) {
    const r = Math.random();
    if (sea === 'winter') return r < 0.35 ? 'snow' : 'sunny';
    if (sea === 'summer') return r < 0.18 ? 'rain' : r < 0.26 ? 'storm' : 'sunny';
    return r < 0.22 ? 'rain' : r < 0.27 ? 'storm' : 'sunny';
  }

  /* ================= 时间 ================= */
  function timeLabel() {
    const m = Math.floor(G.time.minutes), h = Math.floor(m / 60), mm = ('0' + Math.floor(m % 60 / 10) * 10).slice(-2);
    return h >= 24 ? `凌晨 ${h - 24}:${mm}` : `${h}:${mm}`;
  }
  function dateLabel() {
    return `${D.SEASON_CN[season()]} · 第 ${G.time.day} 天`;
  }

  /* ================= 背包 ================= */
  function addItem(id, n = 1, quiet) {
    const it = D.item(id); if (!it) return false;
    const inv = G.player.inv;
    let left = n;
    if (it.type !== 'tool') {
      for (const s of inv) { if (s && s.id === id && s.n < 99) { const take = Math.min(99 - s.n, left); s.n += take; left -= take; if (!left) break; } }
    }
    while (left > 0) {
      const i = inv.findIndex(s => !s);
      if (i < 0) { UI.toast(`背包满了，${it.name} 放不下…`, '🎒'); UI.refreshHotbar(); return false; }
      const take = it.type === 'tool' ? 1 : Math.min(99, left);
      inv[i] = { id, n: take }; left -= take;
    }
    G.collected.add(id);
    if (!quiet) UI.toast(`${it.name} ×${n}`, null, id);
    UI.refreshHotbar();
    return true;
  }
  function selItem() { return G.player.inv[G.player.sel]; }
  function consumeSel(n = 1) {
    const s = selItem(); if (!s) return;
    s.n -= n; if (s.n <= 0) G.player.inv[G.player.sel] = null;
    UI.refreshHotbar();
  }
  function eatSelected() {
    const s = selItem(); if (!s) return;
    const it = D.item(s.id);
    if (it.type === 'potion') {
      const p = G.player;
      if (p.hp >= p.maxHp) { UI.toast('生命值是满的，先留着吧', '🧪'); return; }
      p.hp = Math.min(p.maxHp, p.hp + it.heal);
      consumeSel(1); AUDIO.sfx('potion');
      UI.toast(`饮下${it.name}，生命 +${it.heal}`, '🧪');
      UI.refreshHUD(); return;
    }
    if (!it.energy) { UI.toast('这个不能吃呀', '🙅‍♀️'); return; }
    if (G.player.energy >= G.player.maxEnergy) { UI.toast('现在精神满满，不饿～', '✨'); return; }
    G.player.energy = Math.min(G.player.maxEnergy, G.player.energy + it.energy);
    consumeSel(1); AUDIO.sfx('eat');
    UI.toast(`吃掉了 ${it.name}，体力 +${it.energy}`, '🍽');
    UI.refreshHUD();
  }
  function spendEnergy(v) {
    if (G.player.energy < v) { UI.toast('太累了……吃点东西或者去睡觉吧。', '😪'); AUDIO.sfx('error'); return false; }
    G.player.energy -= v; UI.refreshHUD(); return true;
  }
  function gainMoney(v, record = true) {
    G.player.money += v;
    if (record && v > 0) G.stats.earned += v;
    UI.refreshHUD(); checkAch();
  }

  /* ================= 工具 ================= */
  function targetTile() {
    const p = G.player;
    const ft = { tx: Math.floor(p.x / T), ty: Math.floor(p.y / T) };
    // 鼠标近处优先
    const m = MAIN.mouseTile;
    if (m) {
      const dx = (m.tx + 0.5) * T - p.x, dy = (m.ty + 0.5) * T - (p.y - 16);
      if (Math.hypot(dx, dy) < T * 1.8) return { ...m };
    }
    const off = [[0, 1], [-1, 0], [1, 0], [0, -1]][p.dir];
    return { tx: ft.tx + off[0], ty: ft.ty + off[1] };
  }
  function plotAt(tx, ty) { return G.plots[tx + ',' + ty]; }

  function useTool() {
    const p = G.player;
    if (p.acting || G.fishing) return;
    const s = selItem();
    if (!s) return;
    const it = D.item(s.id);
    const tgt = targetTile();
    if (it.type === 'seed') { plantSeed(s, it, tgt); return; }
    if (s.id === 'sprinkler') { placeSprinkler(tgt); return; }
    if (it.type !== 'tool') { AUDIO.sfx('swing'); return; }
    if (s.id === 'tool_rod') { tryFish(tgt); return; }
    // 面向目标
    const ftx = Math.floor(p.x / T), fty = Math.floor(p.y / T);
    if (tgt.tx > ftx) p.dir = 2; else if (tgt.tx < ftx) p.dir = 1; else if (tgt.ty < fty) p.dir = 3; else p.dir = 0;
    p.acting = { tool: s.id, t: 0, dur: 0.38, target: tgt, applied: false };
  }
  function applyTool(a) {
    const { tool, target: tgt } = a;
    if (tool.startsWith('tool_sword')) { swordApply(tool); return; }
    if (G.dungeon) { AUDIO.sfx('swing'); UI.toast('遗迹里用不上这个工具', '🏛️'); return; }
    const k = WORLD.tile(tgt.tx, tgt.ty), K = WORLD.K;
    const plot = plotAt(tgt.tx, tgt.ty);
    if (tool === 'tool_hoe') {
      if (k !== K.FIELD) { AUDIO.sfx('swing'); return; }
      if (WORLD.weeds.some(w => w.tx === tgt.tx && w.ty === tgt.ty)) { AUDIO.sfx('swing'); UI.toast('先用镰刀清掉杂草吧', '🌿'); return; }
      if (plot) { AUDIO.sfx('dig'); return; }
      if (!spendEnergy(3)) return;
      G.plots[tgt.tx + ',' + tgt.ty] = { tilled: true, watered: false, crop: null, sprinkler: false };
      AUDIO.sfx('dig'); MAIN.puff(tgt, '#C8A070');
    } else if (tool === 'tool_can') {
      if (WORLD.isWater(tgt.tx, tgt.ty) || k === K.DOCK) {
        G.player.waterLeft = G.player.waterCap; AUDIO.sfx('refill');
        UI.toast('洒水壶装满啦', '💧'); UI.refreshHotbar(); return;
      }
      if (!plot || !plot.tilled) { AUDIO.sfx('swing'); return; }
      if (G.player.waterLeft <= 0) { UI.toast('洒水壶空了，去水边装水吧', '🫗'); AUDIO.sfx('error'); return; }
      if (!spendEnergy(1)) return;
      plot.watered = true; G.player.waterLeft--;
      AUDIO.sfx('water'); MAIN.droplets(tgt); UI.refreshHotbar();
    } else if (tool === 'tool_axe') {
      const tree = WORLD.trees.find(t => t.tx === tgt.tx && t.ty === tgt.ty);
      if (!tree) { AUDIO.sfx('swing'); return; }
      if (tree.stump) { UI.toast('树桩会慢慢长回来的', '🌱'); AUDIO.sfx('swing'); return; }
      if (!spendEnergy(3)) return;
      tree.hp--; tree.shake = 1; AUDIO.sfx('chop'); MAIN.leaves(tgt, tree.type);
      if (tree.hp <= 0) {
        tree.stump = true; tree.regrowDay = G.time.abs + 4;
        addItem('wood', ri(3, 5)); AUDIO.sfx('crack');
      }
    } else if (tool === 'tool_pick') {
      if (plot && plot.sprinkler) {
        plot.sprinkler = false; if (!plot.crop) delete G.plots[tgt.tx + ',' + tgt.ty];
        addItem('sprinkler', 1); AUDIO.sfx('rock'); return;
      }
      const rI = WORLD.rocks.findIndex(r => r.tx === tgt.tx && r.ty === tgt.ty);
      if (rI < 0) { AUDIO.sfx('swing'); return; }
      if (!spendEnergy(3)) return;
      const rock = WORLD.rocks[rI];
      rock.hp--; AUDIO.sfx('rock'); MAIN.sparks(tgt);
      if (rock.hp <= 0) {
        WORLD.rocks.splice(rI, 1); AUDIO.sfx('crack');
        if (rock.kind === 'stone') addItem('stone', ri(2, 3));
        else { addItem(rock.kind, 1); addItem('stone', 1); }
        G.stats.rocksBroken++; checkAch();
      }
    } else if (tool === 'tool_scythe') {
      const wI = WORLD.weeds.findIndex(w => w.tx === tgt.tx && w.ty === tgt.ty);
      if (wI >= 0) {
        if (!spendEnergy(1.5)) return;
        WORLD.weeds.splice(wI, 1); AUDIO.sfx('cut'); MAIN.puff(tgt, '#8FBF6E');
        if (Math.random() < 0.5) addItem('fiber', 1);
        return;
      }
      if (plot && plot.crop && plot.crop.withered) {
        if (!spendEnergy(1.5)) return;
        plot.crop = null; AUDIO.sfx('cut'); MAIN.puff(tgt, '#A08A6A');
        UI.toast('清理了枯萎的作物', '🍂'); return;
      }
      AUDIO.sfx('swing');
    }
  }
  function plantSeed(s, it, tgt) {
    const plot = plotAt(tgt.tx, tgt.ty);
    const crop = D.CROPS[it.crop];
    if (!plot || !plot.tilled || plot.crop || plot.sprinkler) { AUDIO.sfx('swing'); return; }
    if (!crop.seasons.includes(season())) { UI.toast(`${crop.name}不适合在${D.SEASON_CN[season()]}天种植`, '🗓'); AUDIO.sfx('error'); return; }
    if (!spendEnergy(0.5)) return;
    plot.crop = { id: it.crop, vis: 0, counter: 0, regrowing: false, withered: false };
    consumeSel(1); AUDIO.sfx('plant'); MAIN.puff(tgt, '#9CBF6E');
  }
  function placeSprinkler(tgt) {
    const plot = plotAt(tgt.tx, tgt.ty);
    if (!plot || !plot.tilled || plot.crop || plot.sprinkler) { UI.toast('要放在空的耕地上哦', '💠'); AUDIO.sfx('error'); return; }
    plot.sprinkler = true; consumeSel(1); AUDIO.sfx('plant');
    UI.toast('洒水器安好了，明早开始工作', '💠');
  }

  /* ================= 互动 ================= */
  function interact() {
    const p = G.player;
    if (p.acting || G.fishing) return;
    // —— 遗迹内 ——
    if (G.dungeon) {
      const dgn = G.dungeon;
      const tgt = targetTile();
      const ptx = Math.floor(p.x / T), pty = Math.floor(p.y / T);
      if (dgn.chest && !dgn.chest.opened && Math.abs(dgn.chest.tx - ptx) <= 1 && Math.abs(dgn.chest.ty - pty) <= 1) { openChest(); return; }
      if (dgn.ladder && Math.abs(dgn.ladder.tx - ptx) <= 1 && Math.abs(dgn.ladder.ty - pty) <= 1) {
        UI.confirm(`继续深入第 ${dgn.floor + 1} 层吗？`, '下行 🕳️', () => descend());
        return;
      }
      if (pty <= 2 && tgt.tx >= 6 && tgt.tx <= 9 && tgt.ty <= 1) {
        UI.confirm('离开遗迹，回到地面吗？<br><span style="font-size:13px;color:var(--ink-soft)">当前层数进度会保留</span>', '离开 🌤', () => exitDungeon(false));
        return;
      }
      return;
    }
    // 1) NPC
    const npc = nearestNpc(T * 1.5);
    if (npc) { talkTo(npc); return; }
    // 2) 猫
    const c = G.cat;
    if (Math.hypot(c.x - p.x, c.y - p.y) < T * 1.2) { petCat(); return; }
    const tgt = targetTile();
    // 3) 采集物
    const fI = WORLD.forage.findIndex(f => f.tx === tgt.tx && f.ty === tgt.ty);
    if (fI >= 0) { const f = WORLD.forage[fI]; WORLD.forage.splice(fI, 1); addItem(f.id, 1); AUDIO.sfx('pop'); return; }
    // 4) 收获
    const plot = plotAt(tgt.tx, tgt.ty);
    if (plot && plot.crop && !plot.crop.withered) {
      const c2 = plot.crop, def = D.CROPS[c2.id];
      if (c2.vis >= def.stages.length) { harvest(plot, c2, def, tgt); return; }
    }
    // 5) 出货箱
    if (tgt.tx === WORLD.bin.tx && tgt.ty === WORLD.bin.ty) { UI.openBin(); return; }
    // 6) 商店门
    if (WORLD.shop.door.some(d => d[0] === tgt.tx && d[1] === tgt.ty)) {
      if (hourF() >= 9 && hourF() < 17) { AUDIO.sfx('door'); UI.openShop(); }
      else UI.toast('铃兰杂货店 · 营业时间 9:00 - 17:00', '🏪');
      return;
    }
    // 7) 家门
    if (WORLD.house.door.some(d => d[0] === tgt.tx && d[1] === tgt.ty)) {
      UI.confirm(`要睡觉了吗？<br><span style="font-size:13px;color:var(--ink-soft)">睡觉会保存游戏，第二天清晨 6:00 醒来</span>`, '睡觉 💤', () => endDay(false));
      return;
    }
    // 7.5) 星之祠 · 星见石
    const sr = WORLD.shrine;
    if (tgt.tx >= sr.tx && tgt.tx < sr.tx + sr.w && tgt.ty >= sr.ty && tgt.ty < sr.ty + sr.h) { wishAtShrine(); return; }
    const ss = WORLD.starStone;
    if (Math.abs(tgt.tx - ss.tx) <= 1 && Math.abs(tgt.ty - ss.ty) <= 1) { gazeStars(); return; }
    // 7.6) 星陨遗迹之门
    const dd = WORLD.dungeonDoor;
    if (Math.abs(tgt.tx - dd.tx) <= 1 && Math.abs(tgt.ty - dd.ty) <= 1) { dungeonPrompt(); return; }
    // 7.7) 菈菈的营地（篷车交易）
    const cp = WORLD.camp;
    if (tgt.tx >= cp.tx && tgt.tx < cp.tx + cp.w && tgt.ty >= cp.ty && tgt.ty < cp.ty + cp.h) {
      if (hourF() >= 9 && hourF() < 20) { AUDIO.sfx('door'); UI.openLalaShop(); }
      else UI.toast('篷车关着帘子——菈菈休息了（营业 9:00-20:00）', '🏕');
      return;
    }
    // 8) 脚下采集物（站在上面）
    const ftx = Math.floor(p.x / T), fty = Math.floor(p.y / T);
    const fI2 = WORLD.forage.findIndex(f => f.tx === ftx && f.ty === fty);
    if (fI2 >= 0) { const f = WORLD.forage[fI2]; WORLD.forage.splice(fI2, 1); addItem(f.id, 1); AUDIO.sfx('pop'); }
  }
  function harvest(plot, c, def, tgt) {
    let qty = def.qty || 1;
    if (G.buffToday === 'harvest' && Math.random() < 0.3) { qty += 1; MAIN.sparkle(tgt); }
    if (!addItem('crop_' + c.id, qty)) return;
    G.stats.cropsHarvested += qty;
    AUDIO.sfx('harvest'); MAIN.sparkle(tgt);
    if (def.regrow > 0) { c.vis = def.stages.length - 1; c.counter = 0; c.regrowing = true; }
    else plot.crop = null;
    checkAch();
  }
  function nearestNpc(maxDist) {
    const p = G.player;
    let best = null, bd = maxDist;
    for (const npc of Object.values(G.npcs)) {
      if (!npc.visible) continue;
      const d = Math.hypot(npc.x - p.x, npc.y - p.y);
      if (d < bd) { bd = d; best = npc; }
    }
    return best;
  }
  function heartsLv(npc) { return Math.min(D.MAX_HEARTS, Math.floor(npc.hearts / D.HEART_PTS)); }
  function talkTo(npc) {
    const def = D.NPCS[npc.id];
    // 面对玩家
    npc.dir = G.player.x < npc.x ? 1 : 2;
    if (!npc.talked) { npc.talked = true; npc.hearts = Math.min(D.HEART_PTS * D.MAX_HEARTS, npc.hearts + D.PTS.talk); }
    npc.talkCount = (npc.talkCount || 0) + 1;
    const lv = heartsLv(npc);
    if (npc.id === 'lala') {
      if (npc.talkCount >= 3) unlockLore('elves');
      if (lv >= 2) unlockLore('races');
    }
    let pool = [...def.dialog.daily];
    if ((G.weather === 'rain' || G.weather === 'storm') && def.dialog.rain) pool = pool.concat(def.dialog.rain, def.dialog.rain);
    if (season() === 'winter' && def.dialog.winter) pool = pool.concat(def.dialog.winter, def.dialog.winter);
    if (lv >= 4 && def.dialog.heart4) pool = pool.concat(def.dialog.heart4, def.dialog.heart4);
    if (lv >= 8 && def.dialog.heart8) pool = pool.concat(def.dialog.heart8, def.dialog.heart8, def.dialog.heart8);
    const line = pool[ri(0, pool.length - 1)];
    AUDIO.sfx('talk');
    UI.say(npc.id, def.name, lv, [line]);
    checkAch();
  }
  function giftToNearby() {
    const npc = nearestNpc(T * 1.5);
    if (!npc) { UI.toast('附近没有可以送礼物的人', '🎁'); return; }
    const s = selItem();
    if (!s) { UI.toast('先选中想送出的物品（数字键切换）', '🎁'); return; }
    const it = D.item(s.id);
    if (it.type === 'tool') { UI.toast('工具是自己的宝贝，不能送人啦', '🔧'); return; }
    if (npc.gifted) { UI.toast(`今天已经送过 ${D.NPCS[npc.id].name} 礼物了`, '🎁'); return; }
    const def = D.NPCS[npc.id];
    UI.confirm(`把 <b>${it.name}</b> 送给 <b>${def.name}</b> 吗？`, '送出 🎁', () => {
      npc.gifted = true;
      let kind = 'neutral';
      if (def.loved.includes(s.id)) kind = 'loved';
      else if (def.disliked.includes(s.id)) kind = 'disliked';
      else if (def.liked && def.liked(it)) kind = 'liked';
      npc.hearts = Math.max(0, Math.min(D.HEART_PTS * D.MAX_HEARTS, npc.hearts + D.PTS['gift_' + kind]));
      consumeSel(1);
      AUDIO.sfx(kind === 'loved' ? 'heart' : 'gift');
      if (kind === 'loved') MAIN.hearts(npc);
      UI.say(npc.id, def.name, heartsLv(npc), [def.dialog['gift_' + kind]]);
      checkAch();
    });
  }
  /* ================= 星之祠 & 星见石 ================= */
  function wishAtShrine() {
    if (G.wishedToday) { UI.toast('今天已经许过愿了，星星在听着呢', '⛩️'); AUDIO.sfx('ui'); return; }
    G.wishedToday = true;
    G.stats.wishes = (G.stats.wishes || 0) + 1;
    AUDIO.sfx('heart');
    MAIN.sparkle({ tx: WORLD.shrine.tx + 1, ty: WORLD.shrine.ty });
    MAIN.sparkle({ tx: WORLD.shrine.tx, ty: WORLD.shrine.ty + 1 });
    UI.toast('你许下了一个心愿……', '🌠');
    setTimeout(() => UI.toast('风铃轻轻响了一声，似乎被听见了。', '⛩️'), 1200);
    unlockLore('barrier');
    checkAch();
  }
  const STAR_LINES = [
    '风把云吹开了……今晚的星星，好像伸手就能摘到。',
    '据说对着星见石许愿的人，会被星星记住名字。',
    '海的尽头和天的尽头，在这里连成了一条线。',
    '星见石微微发烫，像是攒了一整天的阳光。',
    '爷爷的信里写过：把心事交给星星。',
  ];
  function gazeStars() {
    AUDIO.sfx('ding');
    if (isNight()) {
      MAIN.sparkle({ tx: WORLD.starStone.tx, ty: WORLD.starStone.ty - 1 });
      if (!G.stats.visitedStarHill) { G.stats.visitedStarHill = true; checkAch(); }
    }
    UI.toast(STAR_LINES[ri(0, STAR_LINES.length - 1)], '🌌');
  }

  /* ================= 野生动物 ================= */
  const ANI_SPEED = { rabbit: 70, bird: 40, deer: 42, seagull: 36, frog: 80, squirrel: 130 };
  const FLEE_SPEED = { rabbit: 175, bird: 34, deer: 125, seagull: 30, frog: 155, squirrel: 210 };
  const FLEE_DUR = { rabbit: 2.6, bird: 1.7, deer: 3.4, seagull: 1.9, frog: 1.2, squirrel: 1.4 };
  function updateAnimals(dt) {
    const p = G.player;
    for (let i = WORLD.animals.length - 1; i >= 0; i--) {
      const a = WORLD.animals[i];
      a.phase += dt * 6;
      if (a.seedC === undefined) a.seedC = (a.x / 13 | 0) % 3;
      const d = Math.hypot(p.x - a.x, p.y - a.y);
      // 悄悄观察 → 图鉴
      if (!a.observed && d < T * 3.2) {
        a.observed = true;
        const key = 'ani_' + a.type;
        if (!G.collected.has(key)) {
          G.collected.add(key);
          const meta = D.ANIMALS.find(x => x.id === a.type);
          UI.toast(`图鉴收录：${meta.name}`, meta.ico);
          AUDIO.sfx('ding');
          checkAch();
        }
      }
      // 受惊逃跑
      if (a.state !== 'flee' && d < (a.type === 'deer' ? T * 2.6 : T * 1.9)) {
        a.state = 'flee'; a.fleeT = 0;
        const ang = Math.atan2(a.y - p.y, a.x - p.x);
        a.vx = Math.cos(ang); a.vy = Math.sin(ang);
        if (a.type === 'bird' || a.type === 'seagull') { a.vx *= 0.35; a.vy *= 0.25; }
        a.dir = a.vx < 0 ? 1 : 0;
      }
      if (a.state === 'flee') {
        a.fleeT += dt; a.phase += dt * 10;
        a.x += a.vx * FLEE_SPEED[a.type] * dt;
        a.y += a.vy * FLEE_SPEED[a.type] * dt;
        const canPass = a.type === 'bird' || a.type === 'seagull' || a.type === 'frog';
        if (!canPass && WORLD.isBlocked(a.x / T | 0, a.y / T | 0)) { a.vx = -a.vx; a.vy = -a.vy; a.dir = a.vx < 0 ? 1 : 0; }
        const dur = FLEE_DUR[a.type];
        if (a.fleeT > dur * 0.55) a.alpha = Math.max(0, 1 - (a.fleeT - dur * 0.55) / (dur * 0.45));
        if (a.fleeT >= dur) {
          if (a.type === 'frog' && WORLD.isWater(a.x / T | 0, a.y / T | 0)) { MAIN.ripple({ tx: a.x / T | 0, ty: a.y / T | 0 }, 0.6); AUDIO.sfx('splash'); }
          WORLD.animals.splice(i, 1);
        }
        continue;
      }
      // 闲逛
      if (a.waitT > 0) { a.waitT -= dt; a.state = 'idle'; continue; }
      if (a.state === 'idle') {
        a.state = 'hop';
        const ang = Math.random() * Math.PI * 2;
        a.vx = Math.cos(ang); a.vy = Math.sin(ang) * 0.6;
        a.dir = a.vx < 0 ? 1 : 0;
        a.moveT = 0.4 + Math.random() * 0.9;
      } else {
        const sp = ANI_SPEED[a.type];
        const nx = a.x + a.vx * sp * dt, ny = a.y + a.vy * sp * dt;
        if (!WORLD.isBlocked(nx / T | 0, ny / T | 0)) { a.x = nx; a.y = ny; }
        else { a.vx = -a.vx; a.vy = -a.vy; a.dir = a.vx < 0 ? 1 : 0; }
        a.moveT -= dt;
        if (a.moveT <= 0) { a.state = 'idle'; a.waitT = 1.5 + Math.random() * 3.5; }
      }
    }
  }

  /* ==========================================================
     战斗 · 星陨遗迹 · 瘴气之夜
     ========================================================== */
  function hasSword() { return G.player.inv.some(s => s && s.id.startsWith('tool_sword')); }

  function hurtPlayer(dmg, sx, sy) {
    const p = G.player;
    if (p.invulnT > 0 || p.hp <= 0) return;
    p.hp -= dmg; p.invulnT = 1.0;
    const ang = Math.atan2(p.y - sy, p.x - sx);
    p.x += Math.cos(ang) * 26; p.y += Math.sin(ang) * 26;
    AUDIO.sfx('hurt'); MAIN.hurt(); MAIN.dmgText(p.x, p.y - 60, dmg, '#F06A6A');
    UI.refreshHUD();
    if (p.hp <= 0) die();
  }
  function die() {
    const p = G.player;
    const loss = Math.min(300, Math.floor(p.money * 0.1));
    if (G.dungeon) exitDungeon(true);
    G.fieldMonsters = []; G.projectiles = [];
    p.x = 24.9 * T; p.y = 7.6 * T; p.dir = 0;
    p.hp = Math.ceil(p.maxHp * 0.4); p.invulnT = 2.5;
    if (loss > 0) { p.money -= loss; UI.toast(`遗失了 ${loss} 金币……`, '💸'); }
    UI.toast('眼前一黑——星之结界把你送回了小屋前。', '🌠');
    UI.refreshHUD();
  }

  function mkMonster(type, tx, ty, floor, hpScale) {
    const def = D.MONSTERS[type];
    const hp = Math.floor((def.hp + Math.floor((floor || 1) * 1.2)) * (hpScale || 1));
    return {
      type, x: (tx + 0.5) * T, y: (ty + 0.6) * T,
      hp, maxHp: hp,
      dmg: def.dmg + Math.floor((floor || 1) / 4), speed: def.speed,
      dir: 0, phase: Math.random() * 6, state: 'wander', vx: 0, vy: 0,
      waitT: rnd(0.5, 2), moveT: 0, hitT: 0, atkCd: 0, kbx: 0, kby: 0, boss: !!def.boss,
      floor: floor || 1, telegraphT: 0, slamCd: rnd(3, 5), jumpT: 0, jumpFromY: 0,
    };
  }
  function killMonster(m, list, i) {
    const def = D.MONSTERS[m.type];
    for (const [id, a, b, prob] of def.drops) if (Math.random() < prob) addItem(id, ri(a, b));
    G.stats.kills++;
    if (!G.dungeon && G.invasionSpawned) G.tonightKills++;
    G.collected.add('mon_' + m.type);
    const col = m.type === 'imp' ? '#B48AE8' : m.type === 'bat' ? '#8A7A9E' : '#8FD87A';
    MAIN.deathBurst(m.x, m.y - 12, col, m.boss);
    MAIN.shake(m.boss ? 6 : 1.6);
    if (m.boss) { G.hitstopT = Math.max(G.hitstopT, 0.14); MAIN.flash(0.28); }
    AUDIO.sfx(m.boss ? 'bossdie' : 'mondie');
    list.splice(i, 1);
    // BOSS 死亡分裂两只小史莱姆
    if (m.type === 'bigslime') {
      for (const ox of [-0.6, 0.6]) {
        const s = mkMonster('slime', (m.x / T + ox) | 0, m.y / T | 0, m.floor, 1);
        s.x = m.x + ox * 40; s.y = m.y; list.push(s);
      }
    }
    if (G.dungeon && G.dungeon.monsters.length === 0) onFloorCleared();
    checkAch();
  }
  function monsterList() { return G.dungeon ? G.dungeon.monsters : G.fieldMonsters; }

  function updateMonsters(dt) {
    const p = G.player, list = monsterList();
    for (let i = list.length - 1; i >= 0; i--) {
      const m = list[i];
      m.phase += dt * 6; m.hitT -= dt; m.atkCd -= dt;
      if (Math.abs(m.kbx) > 4 || Math.abs(m.kby) > 4) {
        moveMonster(m, m.kbx * dt, m.kby * dt);
        m.kbx *= 0.82; m.kby *= 0.82;
      }
      const dx = p.x - m.x, dy = (p.y - 14) - m.y, d = Math.hypot(dx, dy);

      /* —— BOSS 跳劈 —— */
      if (m.boss) {
        m.slamCd -= dt;
        if (m.jumpT > 0) {                       // 腾空中
          m.jumpT -= dt;
          const prog = 1 - m.jumpT / 0.7;
          const tdx = m.slamTX - m.x, tdy = m.slamTY - m.y;
          m.x += tdx * dt / Math.max(0.05, m.jumpT);
          m.y += tdy * dt / Math.max(0.05, m.jumpT);
          m.airH = Math.sin(prog * Math.PI) * 70;
          if (m.jumpT <= 0) {                    // 落地
            m.airH = 0; MAIN.shake(7); G.hitstopT = Math.max(G.hitstopT, 0.06);
            MAIN.shockwave(m.x, m.y - 6);
            AUDIO.sfx('slam');
            if (Math.hypot(p.x - m.x, (p.y - 14) - m.y) < 82) hurtPlayer(m.dmg + 6, m.x, m.y);
            m.slamCd = rnd(3.5, 5.5);
          }
          continue;
        }
        if (m.telegraphT > 0) {                  // 预警蓄力（不动）
          m.telegraphT -= dt;
          if (m.telegraphT <= 0) {
            m.jumpT = 0.7; m.slamTX = p.x; m.slamTY = p.y - 14; m.jumpFromY = m.y;
          }
          continue;
        }
        if (m.slamCd <= 0 && d < T * 6 && d > 40) {
          m.telegraphT = 0.7; AUDIO.sfx('charge'); continue;
        }
      }

      if (d < T * 6.2) {           // 追击
        const sp = m.speed * (m.type === 'imp' ? (0.75 + 0.5 * Math.abs(Math.sin(m.phase))) : 1);
        let vx = dx / d, vy = dy / d;
        if (m.type === 'bat') { const s = Math.sin(m.phase * 2.4) * 0.7; const px2 = -vy, py2 = vx; vx += px2 * s; vy += py2 * s; }
        moveMonster(m, vx * sp * dt, vy * sp * dt);
        m.dir = vx < 0 ? 1 : 0;
      } else {                      // 游荡
        if (m.waitT > 0) m.waitT -= dt;
        else if (m.moveT <= 0) {
          const a = Math.random() * Math.PI * 2;
          m.vx = Math.cos(a); m.vy = Math.sin(a); m.moveT = rnd(0.5, 1.4);
          m.dir = m.vx < 0 ? 1 : 0;
        } else {
          m.moveT -= dt;
          moveMonster(m, m.vx * m.speed * 0.5 * dt, m.vy * m.speed * 0.5 * dt);
          if (m.moveT <= 0) m.waitT = rnd(0.8, 2.4);
        }
      }
      if (d < 27 && m.atkCd <= 0) { hurtPlayer(m.dmg, m.x, m.y); m.atkCd = 1.0; }
    }
  }
  function moveMonster(m, dx, dy) {
    const fly = m.type === 'bat';
    const nx = m.x + dx, ny = m.y + dy;
    if (G.dungeon) {
      const dgn = G.dungeon;
      const okX = fly ? nx > T && nx < (dgn.W - 1) * T : !dgnBlockedTile(nx / T | 0, m.y / T | 0);
      const okY = fly ? ny > T && ny < (dgn.H - 1) * T : !dgnBlockedTile(m.x / T | 0, ny / T | 0);
      if (okX) m.x = nx; if (okY) m.y = ny;
    } else {
      if (fly || !WORLD.isBlocked(nx / T | 0, m.y / T | 0)) m.x = nx;
      if (fly || !WORLD.isBlocked(m.x / T | 0, ny / T | 0)) m.y = ny;
      m.x = Math.max(2.2 * T, Math.min((WORLD.W - 2.2) * T, m.x));
      m.y = Math.max(2.6 * T, Math.min((WORLD.H - 2.2) * T, m.y));
    }
  }

  /* —— 剑击（applyTool 调用）：三连击横扫 · 暴击 · 打击停顿 —— */
  function swordApply(tool) {
    const p = G.player;
    const base = D.SWORD_DMG[tool] || 5;
    const fv = [[0, 1], [-1, 0], [1, 0], [0, -1]][p.dir];
    const list = monsterList();
    const willSweep = G.combo.n > 0 && (G.combo.n + 1) % 3 === 0;   // 每第 3 击横扫
    MAIN.slash(p.x, p.y - 18, Math.atan2(fv[1], fv[0]), willSweep, tool === 'tool_sword_iron');
    let hitAny = false, anyCrit = false;
    for (let i = list.length - 1; i >= 0; i--) {
      const m = list[i];
      const dx = m.x - p.x, dy = m.y - (p.y - 14), d = Math.hypot(dx, dy);
      if (d > (willSweep ? 102 : 78)) continue;
      if (!willSweep) {
        const dot = (dx * fv[0] + dy * fv[1]) / (d || 1);
        if (dot < 0.3 && d > 30) continue;
      }
      const crit = Math.random() < 0.12 + Math.min(0.1, G.combo.n * 0.012);
      const dmg = Math.round((base + ri(0, 2)) * (willSweep ? 1.6 : 1) * (crit ? 1.8 : 1));
      m.hp -= dmg; m.hitT = 0.18; hitAny = true; anyCrit = anyCrit || crit;
      const kb = willSweep ? 330 : 260;
      m.kbx = (dx / (d || 1)) * kb; m.kby = (dy / (d || 1)) * kb;
      MAIN.dmgText(m.x, m.y - 34, dmg, crit ? '#FFB35A' : '#FFF3B8', crit);
      MAIN.shards(m.x, m.y - 16, crit ? '#FFD98A' : '#FFF6E0', crit ? 7 : 4);
      if (m.hp <= 0) killMonster(m, list, i);
    }
    if (hitAny) {
      G.combo.n++; G.combo.t = 2.4;
      MAIN.comboPop(G.combo.n);
      G.hitstopT = Math.max(G.hitstopT, anyCrit ? 0.09 : willSweep ? 0.1 : 0.045);
      MAIN.shake(anyCrit ? 4.5 : willSweep ? 5 : 2.2);
      AUDIO.sfx(anyCrit ? 'crit' : willSweep ? 'spin' : 'hit');
    } else AUDIO.sfx(willSweep ? 'spin' : 'swing');
  }
  /* —— 冲刺（Shift）—— */
  function dash() {
    const p = G.player;
    if (G.state !== 'play' || p.dashCd > 0 || p.dashT > 0 || G.fishing || p.hp <= 0) return;
    let dx = p.lastMoveX, dy = p.lastMoveY;
    if (!dx && !dy) { const fv = [[0, 1], [-1, 0], [1, 0], [0, -1]][p.dir]; dx = fv[0]; dy = fv[1]; }
    const d = Math.hypot(dx, dy) || 1;
    p.dashT = 0.17; p.dashCd = 1.05;
    p.dashVx = dx / d * 800; p.dashVy = dy / d * 800;
    p.invulnT = Math.max(p.invulnT, 0.32);
    p.acting = null;
    AUDIO.sfx('dash');
  }

  /* —— 星火术：点按速射 / 长按蓄力 —— */
  function castFirebolt(charged) {
    const p = G.player;
    if (!G.knowsFirebolt) { UI.toast('还没有学会魔法……听说菈菈那里有一本书', '📕'); return; }
    if (p.acting || G.fishing || p.hp <= 0) return;
    const cost = charged ? D.FIREBOLT.cost * 2 : D.FIREBOLT.cost;
    if (!spendEnergy(cost)) return;
    let vx, vy;
    const mw = MAIN.mouseWorld;
    if (mw) {
      const dx = mw.x - p.x, dy = mw.y - (p.y - 24), d = Math.hypot(dx, dy) || 1;
      vx = dx / d; vy = dy / d;
      p.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 0);
    } else {
      const fv = [[0, 1], [-1, 0], [1, 0], [0, -1]][p.dir];
      vx = fv[0]; vy = fv[1];
    }
    const spd = D.FIREBOLT.speed * (charged ? 0.85 : 1);
    G.projectiles.push({ x: p.x + vx * 20, y: p.y - 24 + vy * 20, vx: vx * spd, vy: vy * spd, life: charged ? 2 : 1.5, charged: !!charged });
    if (charged) { MAIN.shake(2.5); MAIN.magicBurst(p.x + vx * 20, p.y - 24 + vy * 20, true); }
    AUDIO.sfx(charged ? 'firebolt_big' : 'firebolt');
  }
  /* 蓄力状态（main.js 按住 V 时驱动） */
  function fireboltCharge(dt) {
    const p = G.player;
    if (!G.knowsFirebolt || p.hp <= 0) return 0;
    G.chargeT = (G.chargeT || 0) + dt;
    return Math.min(1, G.chargeT / 0.7);
  }
  function fireboltRelease() {
    const full = (G.chargeT || 0) >= 0.7;
    G.chargeT = 0;
    castFirebolt(full);
  }
  function updateProjectiles(dt) {
    const list = monsterList();
    for (let i = G.projectiles.length - 1; i >= 0; i--) {
      const b = G.projectiles[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      b.trailT = (b.trailT || 0) - dt;
      if (b.trailT <= 0) { MAIN.magicTrail(b.x, b.y, b.charged); b.trailT = 0.02; }
      const tx = b.x / T | 0, ty = b.y / T | 0;
      const blocked = G.dungeon ? dgnBlockedTile(tx, ty) : WORLD.isBlocked(tx, ty);
      let dead = b.life <= 0 || blocked;
      const r = b.charged ? 40 : 27;
      for (let j = list.length - 1; j >= 0 && !dead; j--) {
        const m = list[j];
        if (Math.hypot(m.x - b.x, m.y - 14 - b.y) < r) {
          const dmg = Math.round((D.FIREBOLT.dmg + ri(0, 3)) * (b.charged ? 2.4 : 1));
          m.hp -= dmg; m.hitT = 0.2;
          m.kbx = b.vx * (b.charged ? 0.6 : 0.4); m.kby = b.vy * (b.charged ? 0.6 : 0.4);
          MAIN.dmgText(m.x, m.y - 34, dmg, '#A8E8FF', b.charged);
          MAIN.shards(m.x, m.y - 16, '#BFE8FF', b.charged ? 8 : 4);
          if (m.hp <= 0) killMonster(m, list, j);
          if (!b.charged) dead = true;   // 蓄力弹穿透
          else b.pierced = (b.pierced || 0) + 1;
        }
      }
      if (b.charged) {
        MAIN.shake(0.6);
        if (b.pierced >= 4) dead = true;
      }
      if (dead) {
        MAIN.magicBurst(b.x, b.y, b.charged);
        if (b.charged) { MAIN.shake(3); G.hitstopT = Math.max(G.hitstopT, 0.05); }
        G.projectiles.splice(i, 1);
      }
    }
  }

  /* —— 地下城 —— */
  function dgnBlockedTile(tx, ty) {
    const dgn = G.dungeon; if (!dgn) return false;
    if (tx < 0 || ty < 0 || tx >= dgn.W || ty >= dgn.H) return true;
    return dgn.tiles[ty * dgn.W + tx] !== 0;
  }
  function genFloor(floor) {
    const W = D.DUNGEON.W, H = D.DUNGEON.H;
    const tiles = new Uint8Array(W * H);
    for (let x = 0; x < W; x++) { tiles[x] = 1; tiles[(H - 1) * W + x] = 1; }
    for (let y = 0; y < H; y++) { tiles[y * W] = 1; tiles[y * W + W - 1] = 1; }
    const free = (tx, ty) => tiles[ty * W + tx] === 0;
    // 石柱
    const nP = ri(3, 6);
    for (let i = 0; i < nP; i++) {
      const tx = ri(2, W - 3), ty = ri(3, H - 3);
      if (Math.abs(tx - 8) < 2 && ty < 4) continue;   // 入口留空
      tiles[ty * W + tx] = 2;
    }
    // 魔物
    const monsters = [];
    const isBoss = floor % D.DUNGEON.bossEvery === 0;
    let n = D.DUNGEON.monstersOn(floor);
    if (isBoss) { monsters.push(mkMonster('bigslime', 8, 6, floor)); n = Math.max(2, n - 2); }
    const pool = floor >= 4 ? ['slime', 'slime', 'bat', 'imp', 'imp'] : ['slime', 'slime', 'bat'];
    let guard = 120;
    while (monsters.length < n + (isBoss ? 1 : 0) && guard-- > 0) {
      const tx = ri(1, W - 2), ty = ri(1, H - 2);
      if (!free(tx, ty)) continue;
      if (Math.hypot(tx - 8, ty - 2) < 3.5) continue;
      if (monsters.some(m => Math.hypot(m.x / T - tx, m.y / T - ty) < 1.2)) continue;
      monsters.push(mkMonster(pool[ri(0, pool.length - 1)], tx, ty, floor));
    }
    G.dungeon = {
      floor, W, H, tiles, monsters, ladder: null, chest: null,
      torches: [[3, 0], [12, 0], [0, 4], [15, 4], [5, 9], [10, 9]],
    };
  }
  function onFloorCleared() {
    const dgn = G.dungeon;
    let guard = 80;
    while (guard-- > 0) {
      const tx = ri(2, dgn.W - 3), ty = ri(2, dgn.H - 3);
      if (dgn.tiles[ty * dgn.W + tx] !== 0) continue;
      if (Math.hypot(G.player.x / T - tx, G.player.y / T - ty) < 1.5) continue;
      dgn.ladder = { tx, ty };
      if (dgn.floor % D.DUNGEON.bossEvery === 0) {
        for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (dgn.tiles[(ty + oy) * dgn.W + tx + ox] === 0) { dgn.chest = { tx: tx + ox, ty: ty + oy, opened: false }; break; }
        }
      }
      break;
    }
    AUDIO.sfx('ding');
    UI.toast('魔物扫清了——下行的阶梯浮现出来。', '🕳️');
    MAIN.sparkle(dgn.ladder);
  }
  function enterDungeon(floor) {
    const p = G.player;
    G.returnPos = { x: p.x, y: p.y };
    genFloor(floor);
    p.x = 8 * T; p.y = 2.4 * T; p.dir = 0;
    G.projectiles = [];
    G.stats.maxFloor = Math.max(G.stats.maxFloor, floor);
    unlockLore('ruins');
    if (floor >= 10) unlockLore('demonlord');
    AUDIO.sfx('door');
    UI.toast(`${D.DUNGEON.name} · 第 ${floor} 层`, '🏛️');
    checkAch();
  }
  function exitDungeon(dead) {
    const p = G.player;
    G.dungeon = null; G.projectiles = [];
    if (G.returnPos && !dead) { p.x = G.returnPos.x; p.y = G.returnPos.y; }
    if (!dead) { AUDIO.sfx('door'); UI.toast('回到了地面。阳光真好。', '🌤'); }
  }
  function descend() {
    const f = G.dungeon.floor + 1;
    genFloor(f);
    const p = G.player;
    p.x = 8 * T; p.y = 2.4 * T;
    G.stats.maxFloor = Math.max(G.stats.maxFloor, f);
    if (f >= 10) unlockLore('demonlord');
    AUDIO.sfx('door');
    UI.toast(`${D.DUNGEON.name} · 第 ${f} 层`, '🏛️');
    checkAch();
    save();
  }
  function openChest() {
    const dgn = G.dungeon, c = dgn.chest;
    c.opened = true;
    const gold = 40 + dgn.floor * 15 + ri(0, 30);
    gainMoney(gold, false);
    addItem('magicgem', ri(1, 2));
    if (Math.random() < 0.6) addItem('potion', 1);
    AUDIO.sfx('chest'); MAIN.sparkle(c);
    UI.toast(`宝箱里有 ${gold} 金币和一些收获！`, '🎁');
  }
  /* —— 遗迹入口 —— */
  function dungeonPrompt() {
    const go = f => () => enterDungeon(f);
    const warn = hasSword() ? '' : '<br><span style="font-size:13px;color:#B0645A">⚠ 你还没有武器——菈菈的营地里有卖木剑</span>';
    if (G.stats.maxFloor > 1) {
      UI.choice(`石门上的符文微微发亮。<br>要进入${D.DUNGEON.name}吗？${warn}`, [
        { label: `继续 · 第 ${G.stats.maxFloor} 层`, cb: go(G.stats.maxFloor) },
        { label: '从第 1 层开始', cb: go(1) },
      ]);
    } else {
      UI.confirm(`石门上的符文微微发亮，门缝里透出凉气。<br>要进入${D.DUNGEON.name}吗？${warn}`, '进入 🏛️', go(1));
    }
  }
  /* —— 菈菈的交易 —— */
  function lalaBuy(entry) {
    const price = entry.price !== undefined ? entry.price : D.item(entry.id).price;
    if (G.player.money < price) { UI.toast('金币不够呢……', '💰'); AUDIO.sfx('error'); return false; }
    if (entry.special === 'firebolt') {
      G.knowsFirebolt = true; G.purchased.add('firebolt');
      UI.toast('学会了星火术！按 V 释放魔法', '✨'); AUDIO.sfx('achieve');
    } else {
      if (!addItem(entry.id, 1, true)) return false;
      if (entry.once) G.purchased.add(entry.id);
      if (entry.id === 'tool_sword_iron') unlockLore('sword');
      UI.toast(`购入 ${D.item(entry.id).name}`, '🛍');
      AUDIO.sfx('buy');
    }
    G.player.money -= price;
    UI.refreshHUD();
    return true;
  }

  /* —— 瘴气之夜 —— */
  function spawnFieldMonsters() {
    G.invasionSpawned = true;
    const p = G.player;
    let placed = 0, guard = 120;
    const want = [['slime', 3], ['bat', 2]];
    for (const [type, n] of want) {
      for (let i = 0; i < n && guard > 0; i++) {
        while (guard-- > 0) {
          const a = Math.random() * Math.PI * 2, r = rnd(4, 7) * T;
          const tx = (p.x + Math.cos(a) * r) / T | 0, ty = (p.y + Math.sin(a) * r) / T | 0;
          if (WORLD.isBlocked(tx, ty)) continue;
          G.fieldMonsters.push(mkMonster(type, tx, ty, Math.max(1, G.stats.maxFloor / 2 | 0)));
          placed++; break;
        }
      }
    }
    if (placed) {
      UI.toast('瘴气涌动……魔物越过了结界！', '🌫️');
      AUDIO.sfx('crack');
      unlockLore('miasma');
    }
  }

  function petCat() {
    const c = G.cat;
    AUDIO.sfx('meow'); c.heartT = 1;
    if (!c.petToday) {
      c.petToday = true; G.stats.petCount++;
      UI.toast(`${D.CAT_NAME}发出了满足的呼噜声`, '🐱');
      checkAch();
    }
    if (c.state === 'sleep') c.state = 'sit';
  }

  /* ================= 钓鱼 ================= */
  function tryFish(tgt) {
    if (G.dungeon) { UI.toast('遗迹深处没有鱼……大概。', '🎣'); return; }
    if (!spendEnergy(0)) return;
    // 找面前的水
    let wt = null;
    if (WORLD.isWater(tgt.tx, tgt.ty)) wt = tgt;
    else {
      const p = G.player, off = [[0, 1], [-1, 0], [1, 0], [0, -1]][p.dir];
      const ftx = Math.floor(p.x / T), fty = Math.floor(p.y / T);
      for (let i = 1; i <= 2; i++) if (WORLD.isWater(ftx + off[0] * i, fty + off[1] * i)) { wt = { tx: ftx + off[0] * i, ty: fty + off[1] * i }; break; }
    }
    if (!wt) { UI.toast('要面向水面才能抛竿哦', '🎣'); return; }
    if (!spendEnergy(4)) return;
    const p = G.player;
    const ftx = Math.floor(p.x / T), fty = Math.floor(p.y / T);
    if (wt.tx > ftx) p.dir = 2; else if (wt.tx < ftx) p.dir = 1; else if (wt.ty < fty) p.dir = 3; else p.dir = 0;
    G.fishing = { phase: 'cast', t: 0, zone: WORLD.fishZoneAt(wt.tx, wt.ty), spot: wt, fish: null, fishPos: 0.5, fishVel: 0, fishTimer: 0, barPos: 0.1, barVel: 0, progress: 0.32, holding: false };
    AUDIO.sfx('swing');
  }
  function pickFish(zone) {
    const sea = season(), night = isNight();
    const cands = D.FISH.filter(f =>
      (f.seasons[0] === '*' || f.seasons.includes(sea)) &&
      (f.zone === '*' || f.zone === zone) &&
      (f.time === '*' || (f.time === 'night') === night));
    let tot = 0; for (const f of cands) tot += f.w;
    let r = Math.random() * tot;
    for (const f of cands) { r -= f.w; if (r <= 0) return f; }
    return cands[0];
  }
  function updateFishing(dt) {
    const F = G.fishing; if (!F) return;
    F.t += dt;
    if (F.phase === 'cast') {
      if (F.t > 0.7) { F.phase = 'wait'; F.t = 0; F.waitDur = rnd(1.2, 4) * (G.buffToday === 'fishing' ? 0.5 : 1); AUDIO.sfx('splash'); MAIN.ripple(F.spot); }
    } else if (F.phase === 'wait') {
      if (Math.random() < dt * 0.7) MAIN.ripple(F.spot, 0.3);
      if (F.t > F.waitDur) { F.phase = 'bite'; F.t = 0; AUDIO.sfx('bite'); MAIN.ripple(F.spot, 1); }
    } else if (F.phase === 'bite') {
      if (F.t > 0.9) { G.fishing = null; UI.toast('鱼跑掉了……再试一次吧', '💨'); AUDIO.sfx('fail'); }
    } else if (F.phase === 'reel') {
      const f = F.fish;
      // 鱼的游动
      F.fishTimer -= dt;
      if (F.fishTimer <= 0) {
        F.fishTimer = rnd(0.35, 1.1) / f.diff;
        F.fishTarget = Math.random();
      }
      F.fishVel += (F.fishTarget - F.fishPos) * dt * 2.2 * f.diff;
      F.fishVel *= 0.94;
      F.fishPos = Math.max(0.02, Math.min(0.98, F.fishPos + F.fishVel * dt * 2.4 * f.diff));
      // 浮条物理
      F.barVel += (F.holding ? 3.4 : -3.0) * dt;
      F.barVel *= 0.96;
      F.barPos += F.barVel * dt;
      const BH = 0.30;
      if (F.barPos < 0) { F.barPos = 0; F.barVel *= -0.3; }
      if (F.barPos > 1 - BH) { F.barPos = 1 - BH; F.barVel *= -0.2; }
      const inBar = F.fishPos > F.barPos - 0.02 && F.fishPos < F.barPos + BH + 0.02;
      F.progress += (inBar ? 0.5 : -0.42 * Math.sqrt(f.diff)) * dt * (f.rare ? 0.8 : 1);
      F.inBar = inBar;
      if (F.progress >= 1) {
        G.fishing = null;
        addItem(f.id, 1);
        G.stats.fishCaught++;
        if (f.id === 'fish_star') G.stats.caughtStar = true;
        AUDIO.sfx('catch'); MAIN.sparkle(F.spot);
        UI.toast(`钓到了 ${f.name}！`, '🎣', f.id);
        checkAch();
      } else if (F.progress <= 0) {
        G.fishing = null;
        UI.toast('鱼挣脱了……', '💧'); AUDIO.sfx('fail');
      }
    }
  }
  function fishInput(down) {
    const F = G.fishing; if (!F) return false;
    if (down && F.phase === 'bite') {
      F.phase = 'reel'; F.t = 0;
      F.fish = pickFish(F.zone);
      if (G.buffToday === 'fishing') F.fish = { ...F.fish, diff: F.fish.diff * 0.85 };
      F.fishPos = 0.6; F.fishTarget = 0.5; F.barPos = 0.1; F.barVel = 0; F.progress = 0.32;
      AUDIO.sfx('splash');
      return true;
    }
    if (F.phase === 'reel') { F.holding = down; return true; }
    if (down && (F.phase === 'wait' || F.phase === 'cast')) { G.fishing = null; return true; } // 收竿
    return true;
  }

  /* ================= NPC 日程 ================= */
  function npcSpot(id) {
    const def = D.NPCS[id], h = hourF();
    for (const s of def.schedule) if (h >= s.from && h < s.to) return s;
    return null;
  }
  function updateNpc(npc, dt) {
    const spot = npcSpot(npc.id);
    if (!spot) { npc.visible = false; return; }
    if (!npc.visible) {
      npc.visible = true;
      const r = spot.rect;
      npc.x = (r[0] + 0.5 + Math.random() * (r[2] - 1)) * T;
      npc.y = (r[1] + 0.8 + Math.random() * (r[3] - 1)) * T;
      npc.target = null; npc.waitT = rnd(0.5, 2);
    }
    npc.blinkT -= dt;
    if (npc.blinkT < 0) npc.blinkT = rnd(2, 5.5);
    npc.blink = npc.blinkT < 0.12;
    if (npc.waitT > 0) { npc.waitT -= dt; npc.moving = false; return; }
    if (!npc.target) {
      const r = spot.rect;
      for (let i = 0; i < 8; i++) {
        const tx = r[0] + Math.floor(Math.random() * r[2]), ty = r[1] + Math.floor(Math.random() * r[3]);
        if (!WORLD.isBlocked(tx, ty)) { npc.target = { x: (tx + 0.5) * T, y: (ty + 0.8) * T }; break; }
      }
      if (!npc.target) { npc.waitT = 2; return; }
    }
    const dx = npc.target.x - npc.x, dy = npc.target.y - npc.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) { npc.target = null; npc.waitT = rnd(1.5, 4.5); npc.moving = false; return; }
    const sp = 58 * dt;
    npc.x += dx / dist * sp; npc.y += dy / dist * sp;
    npc.moving = true; npc.phase += dt * 9;
    npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 0);
  }

  /* ================= 猫 ================= */
  function updateCat(dt) {
    const c = G.cat, h = hourF();
    c.heartT = Math.max(0, c.heartT - dt);
    if (h >= 12 && h < 14 && c.state !== 'sleep') { c.state = 'sleep'; }
    if ((h < 12 || h >= 14) && c.state === 'sleep') c.state = 'sit';
    if (c.state === 'sleep') return;
    if (c.waitT > 0) { c.waitT -= dt; return; }
    if (c.state === 'sit') {
      // 一定概率走向玩家或闲逛
      const home = WORLD.catHome;
      if (Math.random() < 0.6) {
        const px = G.player.x, py = G.player.y;
        const d = Math.hypot(px - c.x, py - c.y);
        c.tgt = (d < T * 5 && Math.random() < 0.5)
          ? { x: px + rnd(-40, 40), y: py + rnd(-30, 30) }
          : { x: (home.tx + rnd(-3, 3)) * T, y: (home.ty + rnd(-1, 4)) * T };
        c.state = 'walk';
      } else c.waitT = rnd(1, 4);
      return;
    }
    if (c.state === 'walk') {
      const dx = c.tgt.x - c.x, dy = c.tgt.y - c.y, dist = Math.hypot(dx, dy);
      if (dist < 6) { c.state = 'sit'; c.waitT = rnd(2, 6); return; }
      const tx = Math.floor((c.x + dx / dist * 40 * dt) / T), ty = Math.floor((c.y + dy / dist * 40 * dt) / T);
      if (WORLD.isBlocked(tx, ty)) { c.state = 'sit'; c.waitT = rnd(1, 3); return; }
      c.x += dx / dist * 40 * dt; c.y += dy / dist * 40 * dt;
      c.dir = dx < 0 ? 1 : 0;
      c.phase += dt * 8;
    }
  }

  /* ================= 主更新 ================= */
  function update(dt, input) {
    if (G.state !== 'play') return;
    // 打击停顿：定住世界一瞬，放大冲击感
    if (G.hitstopT > 0) {
      G.hitstopT -= dt;
      G.player.invulnT = Math.max(0, G.player.invulnT - dt);
      return;
    }
    const p = G.player;
    // 时间流动
    G.time.minutes += dt * (10 / 7);
    AUDIO.setHour(hourF());
    if (G.time.minutes >= 1560) { passOut(); return; }
    // 挥舞工具
    if (p.acting) {
      p.acting.t += dt;
      if (!p.acting.applied && p.acting.t >= p.acting.dur * 0.55) { p.acting.applied = true; applyTool(p.acting); }
      if (p.acting.t >= p.acting.dur) p.acting = null;
    }
    // 冲刺
    p.dashCd = Math.max(0, p.dashCd - dt);
    if (p.dashT > 0) {
      p.dashT -= dt;
      moveWithCollision(p, p.dashVx * dt, p.dashVy * dt);
      p.moving = true; p.phase += dt * 16;
      MAIN.afterimage(p);
    } else if (!p.acting && !G.fishing) {
      // 移动
      let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      if (mx || my) {
        const len = Math.hypot(mx, my); mx /= len; my /= len;
        p.lastMoveX = mx; p.lastMoveY = my;
        const sp = 225 * dt;
        moveWithCollision(p, mx * sp, my * sp);
        p.moving = true; p.phase += dt * 10.5;
        p.dir = Math.abs(mx) > Math.abs(my) ? (mx < 0 ? 1 : 2) : (my < 0 ? 3 : 0);
      } else p.moving = false;
    } else p.moving = false;
    // 连击窗口
    if (G.combo.t > 0) { G.combo.t -= dt; if (G.combo.t <= 0) G.combo.n = 0; }
    // 眨眼 & 无敌帧
    p.blinkT -= dt; if (p.blinkT < 0) p.blinkT = rnd(2.2, 5);
    p.blink = p.blinkT < 0.12;
    p.invulnT = Math.max(0, p.invulnT - dt);
    // 战斗
    updateMonsters(dt);
    updateProjectiles(dt);
    if (G.dungeon) { UI.updateClock(); return; }
    // 钓鱼
    updateFishing(dt);
    // NPC & 猫 & 野生动物
    for (const npc of Object.values(G.npcs)) updateNpc(npc, dt);
    updateCat(dt);
    updateAnimals(dt);
    AUDIO.setBeach(p.x > 60 * T);
    // 瘴气之夜
    if (G.invasionTonight && !G.invasionSpawned && hourF() >= 20) spawnFieldMonsters();
    UI.updateClock();
  }
  function blockedAt(px, py) {
    if (G.dungeon) return dgnBlockedTile(Math.floor(px / T), Math.floor(py / T));
    return WORLD.isBlocked(Math.floor(px / T), Math.floor(py / T));
  }
  function moveWithCollision(p, dx, dy) {
    const rw = 11;   // 碰撞半宽
    if (dx) {
      const nx = p.x + dx;
      if (!blockedAt(nx + Math.sign(dx) * rw, p.y - 4) && !blockedAt(nx + Math.sign(dx) * rw, p.y - 20)) p.x = nx;
    }
    if (dy) {
      const ny = p.y + dy;
      const edge = dy > 0 ? 0 : -24;
      if (!blockedAt(p.x - rw, ny + edge) && !blockedAt(p.x + rw, ny + edge)) p.y = ny;
    }
    if (G.dungeon) {
      p.x = Math.max(1.2 * T, Math.min((G.dungeon.W - 1.2) * T, p.x));
      p.y = Math.max(1.5 * T, Math.min((G.dungeon.H - 1.1) * T, p.y));
    } else {
      p.x = Math.max(2.2 * T, Math.min((WORLD.W - 2.2) * T, p.x));
      p.y = Math.max(2.6 * T, Math.min((WORLD.H - 2.2) * T, p.y));
    }
  }

  /* ================= 昼夜结算 ================= */
  function passOut() {
    UI.toast('太晚了，你昏昏睡去……', '🌙');
    endDay(true);
  }
  let ending = false;
  function endDay(passedOut) {
    if (ending) return; ending = true;
    if (G.dungeon) exitDungeon(false);
    G.fishing = null; G.player.acting = null;
    AUDIO.sfx('sleep');
    UI.fadeOut(() => {
      const report = { rows: [], total: 0 };
      // 出货结算
      for (const b of G.bin) {
        const it = D.item(b.id);
        const v = (it.sell || 0) * b.n;
        report.rows.push({ id: b.id, name: it.name, n: b.n, v });
        report.total += v;
        recordSale(b.id);
      }
      gainMoney(report.total);
      G.bin = [];
      // 日期推进
      const t = G.time;
      t.day++; t.abs++;
      let seasonChanged = false;
      if (t.day > D.SEASON_DAYS) {
        t.day = 1; t.seasonI = (t.seasonI + 1) % 4; seasonChanged = true;
        if (t.seasonI === 0) t.year++;
      }
      const sea = season();
      // 天气
      G.weather = seasonChanged ? rollWeather(sea) : G.weatherTomorrow;
      G.weatherTomorrow = rollWeather(sea);
      // 作物生长
      for (const key of Object.keys(G.plots)) {
        const plot = G.plots[key];
        const c = plot.crop;
        if (c && !c.withered) {
          const def = D.CROPS[c.id];
          if (!def.seasons.includes(sea)) { c.withered = true; }
          else if (plot.watered && c.vis < def.stages.length) {
            c.counter++;
            const need = c.regrowing ? def.regrow : def.stages[c.vis];
            if (c.counter >= need) { c.vis++; c.counter = 0; }
          }
        }
        plot.watered = false;
      }
      // 清晨浇水：雨天 & 洒水器
      const rainy = G.weather === 'rain' || G.weather === 'storm';
      for (const key of Object.keys(G.plots)) {
        const plot = G.plots[key];
        if (rainy) { plot.watered = true; continue; }
        if (plot.sprinkler) {
          const [x, y] = key.split(',').map(Number);
          for (const [ox, oy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
            const nb = G.plots[(x + ox) + ',' + (y + oy)];
            if (nb) nb.watered = true;
          }
        }
      }
      // 昨夜心愿 → 今日祝福
      G.buffToday = G.wishedToday ? ['fishing', 'harvest', 'energy'][ri(0, 2)] : null;
      G.wishedToday = false;
      report.blessing = G.buffToday;
      // 瘴气之夜结算与预报
      if (G.invasionTonight) {
        report.invasionResult = G.tonightKills;
        G.stats.nightKills = Math.max(G.stats.nightKills || 0, G.tonightKills);
      }
      G.fieldMonsters = []; G.projectiles = [];
      G.invasionSpawned = false; G.tonightKills = 0;
      G.invasionTonight = G.stats.maxFloor >= 1 && Math.random() < 0.18;
      report.invasionWarn = G.invasionTonight;
      // 生命恢复
      G.player.hp = G.player.maxHp;
      // 世界刷新
      WORLD.dailyRegen(t.abs, sea, G.plots);
      WORLD.spawnAnimals(sea, G.weather);
      // 体力
      const h = hourF();
      G.player.energy = passedOut ? Math.floor(G.player.maxEnergy * 0.6)
        : h >= 24 ? Math.floor(G.player.maxEnergy * 0.85) : G.player.maxEnergy;
      if (G.buffToday === 'energy') G.player.energy = Math.floor(G.player.maxEnergy * 1.2);
      t.minutes = 360;
      // NPC / 猫 重置
      for (const npc of Object.values(G.npcs)) { npc.talked = false; npc.gifted = false; npc.visible = false; }
      G.cat.petToday = false;
      // 环境
      AUDIO.setSeason(sea); AUDIO.setWeather(G.weather);
      if (seasonChanged) MAIN.rebake();
      checkAch();
      save();
      UI.refreshHUD(); UI.refreshHotbar();
      report.seasonChanged = seasonChanged;
      UI.morning(report);
      ending = false;
    });
  }
  function recordSale(id) {
    if (id.startsWith('crop_')) G.soldCrops.add(id);
  }

  /* ================= 商店 ================= */
  function buy(entry, qty = 1) {
    const price = entry.special ? entry.price : D.item(entry.id).price;
    if (entry.special) qty = 1;
    const cost = price * qty;
    if (G.player.money < cost) { UI.toast('金币不够呢……', '💰'); AUDIO.sfx('error'); return false; }
    if (entry.special === 'rod') {
      if (!addItem('tool_rod', 1)) return false;
      G.hasRod = true;
    } else if (entry.special === 'canUp') {
      G.canUp = true; G.player.waterCap = 80; G.player.waterLeft = 80;
      UI.toast('洒水壶焕然一新！容量 80', '🫖');
    } else if (entry.special === 'houseUp') {
      G.houseUp = true; G.player.maxEnergy += 20;
      UI.toast('小屋焕然一新！体力上限 +20', '🏡');
    } else {
      if (!addItem(entry.id, qty, true)) return false;
      UI.toast(`购入 ${D.item(entry.id).name} ×${qty}`, '🛍');
    }
    G.player.money -= cost;
    AUDIO.sfx('buy'); UI.refreshHUD();
    return true;
  }
  function sellFromInv(idx, qty = 1) {
    const s = G.player.inv[idx]; if (!s) return;
    const it = D.item(s.id);
    if (!it.sell || it.type === 'tool') { UI.toast('这个不能卖哦', '🙅‍♀️'); return; }
    qty = Math.min(qty, s.n);
    gainMoney(it.sell * qty);
    recordSale(s.id);
    s.n -= qty; if (s.n <= 0) G.player.inv[idx] = null;
    AUDIO.sfx('coin');
    UI.refreshHotbar();
  }
  function shipFromInv(idx, qty = 1) {
    const s = G.player.inv[idx]; if (!s) return;
    const it = D.item(s.id);
    if (!it.sell || it.type === 'tool') { UI.toast('这个不能放进出货箱', '🙅‍♀️'); return; }
    qty = Math.min(qty, s.n);
    const b = G.bin.find(x => x.id === s.id);
    if (b) b.n += qty; else G.bin.push({ id: s.id, n: qty });
    s.n -= qty; if (s.n <= 0) G.player.inv[idx] = null;
    AUDIO.sfx('pop');
    UI.refreshHotbar();
  }
  function unship(id, qty = 1) {
    const b = G.bin.find(x => x.id === id); if (!b) return;
    qty = Math.min(qty, b.n);
    if (!addItem(id, qty, true)) return;
    b.n -= qty; if (b.n <= 0) G.bin.splice(G.bin.indexOf(b), 1);
    AUDIO.sfx('pop');
  }

  /* ================= 成就 ================= */
  function achStats() {
    let best = 0, all5 = true;
    for (const npc of Object.values(G.npcs)) {
      const lv = heartsLv(npc);
      if (lv > best) best = lv;
      if (lv < 5) all5 = false;
    }
    const observedAnimals = D.ANIMALS.filter(a => G.collected.has('ani_' + a.id)).length;
    const beachSet = ['sakurashell', 'starfishy', 'seaglass'].every(id => G.collected.has(id));
    return {
      ...G.stats, bestHearts: best, allHearts5: all5, shippedCrops: G.soldCrops.size, year: G.time.year,
      observedAnimals, beachSet, wishes: G.stats.wishes || 0, visitedStarHill: !!G.stats.visitedStarHill,
    };
  }
  function checkAch() {
    const s = achStats();
    for (const a of D.ACHIEVEMENTS) {
      if (G.ach.has(a.id)) continue;
      if (a.check(s)) {
        G.ach.add(a.id);
        AUDIO.sfx('achieve');
        UI.toast(`达成成就「${a.name}」`, a.ico, null, 'ach');
      }
    }
  }

  /* ================= 存档 ================= */
  function save() {
    const d = {
      v: 1, name: G.player.name, hair: G.player.hair,
      time: G.time, weather: G.weather, weatherTomorrow: G.weatherTomorrow,
      money: G.player.money, energy: G.player.energy, maxEnergy: G.player.maxEnergy,
      hp: G.player.hp, maxHp: G.player.maxHp,
      x: G.player.x, y: G.player.y,
      inv: G.player.inv, sel: G.player.sel,
      waterLeft: G.player.waterLeft, waterCap: G.player.waterCap,
      canUp: G.canUp, houseUp: G.houseUp, hasRod: G.hasRod,
      plots: G.plots, bin: G.bin,
      npcs: Object.fromEntries(Object.entries(G.npcs).map(([k, n]) => [k, { hearts: n.hearts, talked: n.talked, gifted: n.gifted, talkCount: n.talkCount || 0 }])),
      lore: [...G.lore], purchased: [...G.purchased], knowsFirebolt: G.knowsFirebolt,
      invasionTonight: G.invasionTonight,
      stats: G.stats, ach: [...G.ach], collected: [...G.collected], soldCrops: [...G.soldCrops],
      trees: WORLD.trees.map(t => ({ tx: t.tx, ty: t.ty, type: t.type, hp: t.hp, stump: t.stump, regrowDay: t.regrowDay })),
      rocks: WORLD.rocks, weeds: WORLD.weeds, forage: WORLD.forage,
      petToday: G.cat.petToday,
      wishedToday: G.wishedToday, buffToday: G.buffToday,
      options: G.options,
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(d)); } catch (e) { console.warn('save failed', e); }
  }
  function hasSave() { return !!localStorage.getItem(SAVE_KEY); }
  function load() {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    let d; try { d = JSON.parse(raw); } catch (e) { return false; }
    newGame(d.name, d.hair);
    const p = G.player;
    G.time = d.time; G.weather = d.weather; G.weatherTomorrow = d.weatherTomorrow;
    p.money = d.money; p.energy = d.energy; p.maxEnergy = d.maxEnergy;
    p.maxHp = d.maxHp || 50; p.hp = d.hp !== undefined ? d.hp : p.maxHp;
    p.x = d.x; p.y = d.y; p.inv = d.inv; p.sel = d.sel || 0;
    p.waterLeft = d.waterLeft; p.waterCap = d.waterCap;
    G.canUp = d.canUp; G.houseUp = d.houseUp; G.hasRod = d.hasRod;
    G.plots = d.plots || {}; G.bin = d.bin || [];
    for (const [k, n] of Object.entries(d.npcs || {})) Object.assign(G.npcs[k], n);
    G.stats = d.stats; G.ach = new Set(d.ach); G.collected = new Set(d.collected); G.soldCrops = new Set(d.soldCrops);
    WORLD.trees.length = 0; for (const t of d.trees) WORLD.trees.push({ ...t, shake: 0 });
    WORLD.rocks.length = 0; for (const r of d.rocks) WORLD.rocks.push(r);
    WORLD.weeds.length = 0; for (const w of d.weeds) WORLD.weeds.push(w);
    WORLD.forage.length = 0; for (const f of d.forage) WORLD.forage.push(f);
    G.cat.petToday = !!d.petToday;
    G.wishedToday = !!d.wishedToday; G.buffToday = d.buffToday || null;
    G.lore = new Set(d.lore || []); G.purchased = new Set(d.purchased || []);
    G.knowsFirebolt = !!d.knowsFirebolt;
    G.invasionTonight = !!d.invasionTonight;
    G.dungeon = null; G.fieldMonsters = []; G.projectiles = [];
    G.invasionSpawned = false; G.tonightKills = 0;
    if (G.stats.wishes === undefined) G.stats.wishes = 0;
    if (G.stats.visitedStarHill === undefined) G.stats.visitedStarHill = false;
    if (G.stats.kills === undefined) G.stats.kills = 0;
    if (G.stats.maxFloor === undefined) G.stats.maxFloor = 0;
    if (G.stats.nightKills === undefined) G.stats.nightKills = 0;
    if (G.lore.size === 0) G.lore.add('estella');
    G.options = d.options || { music: true, sfx: true };
    WORLD.spawnAnimals(season(), G.weather);
    AUDIO.setSeason(season()); AUDIO.setWeather(G.weather);
    AUDIO.setMusicOn(G.options.music); AUDIO.setSfxOn(G.options.sfx);
    return true;
  }

  /* ================= 对外 ================= */
  return Object.assign(G, {
    newGame, load, save, hasSave,
    update, useTool, interact, giftToNearby, eatSelected, endDay,
    addItem, buy, sellFromInv, shipFromInv, unship,
    fishInput, heartsLv, achStats,
    castFirebolt, fireboltCharge, fireboltRelease, dash, lalaBuy, unlockLore, hasSword,
    season, hourF, isNight, timeLabel, dateLabel, targetTile, selItem,
  });
})();
