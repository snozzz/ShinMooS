/* ==========================================================
   星语谷物语 · 世界地图（84×56）
   西：采石场/农场/池塘   中：村庄/广场   东：海滩/大海/栈桥
   北：星见坡观星台       南：河流/森林深处/星之祠
   ========================================================== */
const WORLD = (() => {
  const W = 84, H = 56;
  const K = { GRASS: 0, FIELD: 1, PATH: 2, PLAZA: 3, WATER: 4, CLIFF: 5, QUARRY: 6, BRIDGE: 7, DOCK: 8, SAND: 9 };
  const tiles = new Uint8Array(W * H);

  const world = {
    W, H, K, tiles,
    trees: [], rocks: [], weeds: [], forage: [], lamps: [], fences: [], animals: [],
    farmRect: [20, 8, 15, 12],
    pondRect: [21, 22, 6, 5],
    quarryRect: [4, 3, 13, 8],
    beachRect: [62, 9, 6, 45],
    forestRect: [3, 38, 58, 15],
    hillRect: [54, 2, 28, 6],
    flowerFieldRect: [36, 3, 7, 4],
    house: { tx: 22, ty: 3, w: 6, h: 4, door: [[24, 6], [25, 6]] },
    shop: { tx: 40, ty: 7, w: 6, h: 4, door: [[42, 10], [43, 10]] },
    stand: { tx: 47, ty: 9, w: 3, h: 2 },
    smallHouses: [
      { tx: 47, ty: 24, roof: '#7FA8D0', wall: '#F0F4F8' },   // 雪乃家
      { tx: 36, ty: 24, roof: '#E8B45A', wall: '#F8EED8' },   // 真昼家
    ],
    bin: { tx: 29, ty: 5 },
    fountain: { tx: 45, ty: 16 },        // 2×2
    shrine: { tx: 16, ty: 44, w: 3, h: 2 },   // 星之祠
    starStone: { tx: 68, ty: 3 },        // 星见石（观星台）
    mushroomRing: { tx: 34, ty: 46 },    // 蘑菇圈（装饰）
    dungeonDoor: { tx: 9, ty: 2 },       // 星陨遗迹之门（采石场北崖）
    camp: { tx: 21, ty: 47, w: 3, h: 2 },     // 菈菈的森林营地（篷车+篝火）
    catHome: { tx: 28, ty: 7 },
  };

  function tile(x, y) { if (x < 0 || y < 0 || x >= W || y >= H) return K.CLIFF; return tiles[y * W + x]; }
  function setT(x, y, k) { if (x >= 0 && y >= 0 && x < W && y < H) tiles[y * W + x] = k; }
  function fill(x0, y0, w, h, k) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) setT(x, y, k); }
  world.tile = tile;

  /* ---------------- 地图生成 ---------------- */
  function gen() {
    fill(0, 0, W, H, K.GRASS);
    // 外圈悬崖
    fill(0, 0, W, 2, K.CLIFF); fill(0, H - 2, W, 2, K.CLIFF);
    fill(0, 0, 2, H, K.CLIFF);
    fill(W - 2, 0, 2, 9, K.CLIFF);           // 东侧仅高原段有崖，其余入海
    // ---- 星见坡（东北高原）----
    fill(54, 8, 28, 1, K.CLIFF);             // 高原南缘崖壁
    fill(58, 8, 2, 1, K.PATH);               // 登坡石阶
    fill(66, 2, 5, 5, K.PLAZA);              // 观星台
    // ---- 采石场 ----
    fill(4, 3, 13, 8, K.QUARRY);
    fill(3, 2, 15, 1, K.CLIFF);
    fill(17, 3, 1, 5, K.CLIFF);
    fill(3, 3, 1, 7, K.CLIFF);
    // ---- 农场 ----
    fill(20, 8, 15, 12, K.FIELD);
    fill(24, 7, 2, 14, K.PATH);              // 门前小径
    // ---- 主路（农场 → 村庄 → 海滩）----
    fill(26, 14, 36, 2, K.PATH);
    // 采石场小路
    fill(16, 11, 2, 3, K.PATH); fill(18, 12, 8, 2, K.PATH);
    // 商店门前路 / 登坡路
    fill(42, 11, 2, 3, K.PATH);
    fill(58, 9, 2, 5, K.PATH);
    // ---- 广场 ----
    fill(43, 16, 7, 4, K.PLAZA);
    // ---- 池塘 ----
    fill(21, 22, 6, 5, K.WATER);
    setT(21, 22, K.GRASS); setT(26, 22, K.GRASS); setT(21, 26, K.GRASS); setT(26, 26, K.GRASS);
    // ---- 海滩与大海 ----
    fill(62, 9, 6, 45, K.SAND);
    fill(68, 9, 16, 45, K.WATER);
    // ---- 河流（西起山脚，东入大海）----
    fill(2, 34, 66, 4, K.WATER);
    // ---- 栈桥（伸入大海）----
    fill(66, 12, 8, 2, K.DOCK);
    // ---- 池塘码头 ----
    setT(29, 33, K.DOCK); setT(30, 33, K.DOCK);
    setT(29, 34, K.DOCK); setT(30, 34, K.DOCK);
    setT(29, 35, K.DOCK); setT(30, 35, K.DOCK);
    fill(29, 21, 2, 12, K.PATH);
    // ---- 两座木桥过河 ----
    fill(24, 34, 2, 4, K.BRIDGE);
    fill(46, 34, 2, 4, K.BRIDGE);
    // ---- 森林深处的小路 ----
    fill(24, 38, 2, 6, K.PATH);              // 农场桥 → 南
    fill(16, 43, 10, 2, K.PATH);             // → 星之祠
    fill(15, 46, 5, 1, K.PLAZA);             // 祠前石坪
    fill(46, 38, 2, 4, K.PATH);              // 村庄桥 → 南
    fill(36, 41, 12, 2, K.PATH);             // → 蘑菇圈方向
    // ---- 树木 ----
    const treeDefs = [
      // 西部松林
      [5, 14, 'pine'], [8, 15, 'pine'], [4, 18, 'pine'], [7, 20, 'pine'], [11, 17, 'pine'],
      [5, 23, 'pine'], [9, 25, 'pine'], [13, 22, 'pine'], [4, 28, 'pine'], [10, 29, 'pine'], [15, 27, 'pine'],
      // 农场樱花
      [18, 6, 'cherry'], [19, 22, 'cherry'], [28, 22, 'cherry'], [18, 26, 'cherry'], [28, 27, 'cherry'], [33, 6, 'cherry'],
      // 村庄圆树
      [47, 5, 'round'], [52, 8, 'round'], [53, 18, 'round'], [37, 20, 'round'],
      [41, 22, 'round'], [52, 22, 'cherry'], [43, 28, 'round'], [33, 28, 'cherry'], [21, 30, 'round'],
      [36, 30, 'round'], [51, 29, 'round'], [17, 30, 'pine'], [24, 29, 'cherry'], [55, 26, 'round'], [58, 22, 'cherry'],
      // 星见坡
      [55, 3, 'pine'], [78, 6, 'pine'],
      // 海滩椰树
      [63, 10, 'palm'], [62, 16, 'palm'], [63, 22, 'palm'], [62, 28, 'palm'], [63, 31, 'palm'], [62, 44, 'palm'], [63, 49, 'palm'],
      // 森林深处
      [4, 40, 'pine'], [8, 39, 'pine'], [13, 41, 'round'], [6, 44, 'pine'], [10, 46, 'pine'],
      [4, 48, 'pine'], [8, 50, 'pine'], [14, 50, 'round'], [20, 39, 'cherry'], [28, 40, 'round'],
      [33, 39, 'pine'], [38, 44, 'round'], [43, 46, 'round'], [50, 39, 'round'], [52, 44, 'pine'],
      [55, 41, 'cherry'], [57, 47, 'round'], [50, 49, 'cherry'], [44, 50, 'pine'], [36, 51, 'round'],
      [28, 50, 'cherry'], [18, 51, 'pine'], [59, 51, 'pine'], [56, 38, 'round'], [30, 44, 'cherry'],
    ];
    world.trees.length = 0;
    for (const [tx, ty, type] of treeDefs) {
      const k = tile(tx, ty);
      if (k === K.GRASS || (type === 'palm' && k === K.SAND)) world.trees.push({ tx, ty, type, hp: 5, stump: false, regrowDay: 0, shake: 0 });
    }
    // ---- 路灯 ----
    world.lamps.length = 0;
    for (const [tx, ty] of [[42, 16], [50, 16], [42, 20], [50, 20], [38, 13], [48, 13], [28, 16], [31, 20], [58, 10], [63, 15], [25, 40], [14, 47]])
      if ([K.GRASS, K.PLAZA, K.SAND].includes(tile(tx, ty))) world.lamps.push({ tx, ty });
    // ---- 栅栏（农场南缘）----
    world.fences.length = 0;
    for (let x = 20; x <= 34; x++) {
      if (x === 24 || x === 25 || x === 29 || x === 30) continue;
      if (tile(x, 20) === K.GRASS || tile(x, 20) === K.FIELD) world.fences.push({ tx: x, ty: 20 });
    }
  }

  /* ---------------- 阻挡判定 ---------------- */
  function inRect(tx, ty, r) { return tx >= r[0] && ty >= r[1] && tx < r[0] + r[2] && ty < r[1] + r[3]; }
  function isBlocked(tx, ty) {
    const k = tile(tx, ty);
    if (k === K.CLIFF || k === K.WATER) return true;
    const b = world.house; if (tx >= b.tx && tx < b.tx + b.w && ty >= b.ty && ty < b.ty + b.h) return true;
    const s = world.shop; if (tx >= s.tx && tx < s.tx + s.w && ty >= s.ty && ty < s.ty + s.h) return true;
    const st = world.stand; if (tx >= st.tx && tx < st.tx + st.w && ty >= st.ty && ty < st.ty + st.h) return true;
    for (const sh of world.smallHouses) if (tx >= sh.tx && tx < sh.tx + 4 && ty >= sh.ty && ty < sh.ty + 3) return true;
    const f = world.fountain; if (tx >= f.tx && tx < f.tx + 2 && ty >= f.ty && ty < f.ty + 2) return true;
    const sr = world.shrine; if (tx >= sr.tx && tx < sr.tx + sr.w && ty >= sr.ty && ty < sr.ty + sr.h) return true;
    const cp = world.camp; if (tx >= cp.tx && tx < cp.tx + cp.w && ty >= cp.ty && ty < cp.ty + cp.h) return true;
    if (tx === world.starStone.tx && ty === world.starStone.ty) return true;
    if (tx === world.bin.tx && ty === world.bin.ty) return true;
    for (const t of world.trees) if (t.tx === tx && t.ty === ty) return true;
    for (const r of world.rocks) if (r.tx === tx && r.ty === ty) return true;
    for (const l of world.lamps) if (l.tx === tx && l.ty === ty) return true;
    for (const fc of world.fences) if (fc.tx === tx && fc.ty === ty) return true;
    return false;
  }
  world.isBlocked = isBlocked;
  world.inRect = inRect;

  /* 钓鱼区域 */
  world.fishZoneAt = (tx, ty) => (tx >= 66 ? 'ocean' : ty >= 32 ? 'river' : 'pond');
  world.isWater = (tx, ty) => tile(tx, ty) === K.WATER;

  /* ---------------- 每日刷新 ---------------- */
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ri = (a, b) => Math.floor(rnd(a, b + 1));
  function freeTile(region, kinds, tries = 40) {
    for (let i = 0; i < tries; i++) {
      const tx = ri(region[0], region[0] + region[2] - 1);
      const ty = ri(region[1], region[1] + region[3] - 1);
      if (!kinds.includes(tile(tx, ty))) continue;
      if (isBlocked(tx, ty)) continue;
      if (world.forage.some(f => f.tx === tx && f.ty === ty)) continue;
      if (world.weeds.some(w => w.tx === tx && w.ty === ty)) continue;
      return { tx, ty };
    }
    return null;
  }
  function spawnForage(region, kinds, list, n) {
    for (let i = 0; i < n; i++) {
      const spot = freeTile(region, kinds);
      if (spot) world.forage.push({ ...spot, id: list[ri(0, list.length - 1)].id });
    }
  }
  function dailyRegen(day, season, farmPlots) {
    // 采石场岩石补充至 14 块
    const q = world.quarryRect;
    let guard = 200;
    while (world.rocks.length < 14 && guard-- > 0) {
      const tx = ri(q[0], q[0] + q[2] - 1), ty = ri(q[1], q[1] + q[3] - 1);
      if (world.rocks.some(r => r.tx === tx && r.ty === ty)) continue;
      const roll = Math.random();
      const kind = roll < 0.58 ? 'stone' : roll < 0.78 ? 'copper' : roll < 0.9 ? 'silver' : roll < 0.97 ? 'gold' : 'crystal';
      world.rocks.push({ tx, ty, kind, hp: 3 });
    }
    // 采集物：清空重刷
    world.forage.length = 0;
    spawnForage([3, 3, 58, 29], [K.GRASS], D.FORAGE[season], ri(5, 7));           // 北部原野（应季）
    spawnForage(world.forestRect, [K.GRASS], D.FORAGE[season], ri(2, 3));          // 森林（应季）
    spawnForage(world.beachRect, [K.SAND], D.ZONE_FORAGE.beach, ri(2, 4));         // 海滩漂流物
    spawnForage(world.forestRect, [K.GRASS], D.ZONE_FORAGE.forest, ri(2, 3));      // 森林特产
    spawnForage(world.hillRect, [K.GRASS], D.ZONE_FORAGE.hill, ri(1, 2));          // 星见坡星尘花
    // 杂草
    if (world.weeds.length < 12) {
      for (let i = 0; i < 4; i++) {
        const tx = ri(20, 34), ty = ri(8, 19);
        if (tile(tx, ty) !== K.FIELD) continue;
        if (farmPlots && farmPlots[tx + ',' + ty]) continue;
        if (world.weeds.some(w => w.tx === tx && w.ty === ty)) continue;
        world.weeds.push({ tx, ty });
      }
    }
    // 树桩重生
    for (const t of world.trees) if (t.stump && day >= t.regrowDay) { t.stump = false; t.hp = 5; }
  }

  /* ---------------- 野生动物刷新 ---------------- */
  function mkAnimal(type, tx, ty, extra) {
    return Object.assign({
      type, x: (tx + 0.5) * 64, y: (ty + 0.7) * 64,
      dir: Math.random() < 0.5 ? 0 : 1, state: 'idle', phase: 0,
      waitT: rnd(0.5, 3), fleeT: 0, alpha: 1, vx: 0, vy: 0, observed: false,
    }, extra || {});
  }
  function spawnAnimals(season, weather) {
    world.animals.length = 0;
    const put = (type, n, region, kinds, extraFn) => {
      for (let i = 0; i < n; i++) {
        const spot = freeTile(region, kinds, 30);
        if (spot) world.animals.push(mkAnimal(type, spot.tx, spot.ty, extraFn && extraFn(spot)));
      }
    };
    put('rabbit', 3, [3, 3, 56, 46], [K.GRASS]);
    put('bird', 5, [3, 3, 76, 46], [K.GRASS, K.PATH, K.PLAZA]);
    put('deer', 2, world.forestRect, [K.GRASS]);
    put('seagull', 3, world.beachRect, [K.SAND]);
    // 青蛙：雨天最多，春夏常驻（池塘与河岸附近）
    const frogN = (weather === 'rain' || weather === 'storm') ? 4 : (season === 'spring' || season === 'summer') ? 2 : 0;
    put('frog', frogN, [18, 21, 16, 12], [K.GRASS]);
    put('frog', Math.min(frogN, 2), [4, 30, 58, 3], [K.GRASS]);
    // 松鼠：出生在树旁
    let sq = 0, guard = 60;
    while (sq < 2 && guard-- > 0) {
      const t = world.trees[ri(0, world.trees.length - 1)];
      if (!t || t.stump || t.tx > 60) continue;
      const tx = t.tx + (Math.random() < 0.5 ? -1 : 1), ty = t.ty + 1;
      if (isBlocked(tx, ty) || tile(tx, ty) !== K.GRASS) continue;
      world.animals.push(mkAnimal('squirrel', tx, ty, { homeTree: t }));
      sq++;
    }
  }
  world.dailyRegen = dailyRegen;
  world.spawnAnimals = spawnAnimals;
  world.gen = gen;
  gen();
  return world;
})();
