/* ==========================================================
   星语谷物语 · 世界地图（56×40）
   ========================================================== */
const WORLD = (() => {
  const W = 56, H = 40;
  const K = { GRASS: 0, FIELD: 1, PATH: 2, PLAZA: 3, WATER: 4, CLIFF: 5, QUARRY: 6, BRIDGE: 7, DOCK: 8 };
  const tiles = new Uint8Array(W * H);

  const world = {
    W, H, K, tiles,
    trees: [], rocks: [], weeds: [], forage: [], lamps: [], fences: [],
    farmRect: [20, 8, 15, 12],
    pondRect: [21, 22, 6, 5],
    quarryRect: [4, 3, 13, 8],
    house: { tx: 22, ty: 3, w: 6, h: 4, door: [[24, 6], [25, 6]] },
    shop: { tx: 40, ty: 7, w: 6, h: 4, door: [[42, 10], [43, 10]] },
    stand: { tx: 47, ty: 9, w: 3, h: 2 },
    smallHouses: [
      { tx: 47, ty: 24, roof: '#7FA8D0', wall: '#F0F4F8' },   // 雪乃家
      { tx: 36, ty: 24, roof: '#E8B45A', wall: '#F8EED8' },   // 真昼家
    ],
    bin: { tx: 29, ty: 5 },
    fountain: { tx: 45, ty: 16 },   // 2×2
    catHome: { tx: 28, ty: 7 },
  };

  function tile(x, y) { if (x < 0 || y < 0 || x >= W || y >= H) return K.CLIFF; return tiles[y * W + x]; }
  function setT(x, y, k) { if (x >= 0 && y >= 0 && x < W && y < H) tiles[y * W + x] = k; }
  function fill(x0, y0, w, h, k) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) setT(x, y, k); }
  world.tile = tile;

  /* ---------------- 地图生成 ---------------- */
  function gen() {
    fill(0, 0, W, H, K.GRASS);
    // 边界悬崖
    fill(0, 0, W, 2, K.CLIFF); fill(0, 0, 2, H, K.CLIFF);
    fill(W - 2, 0, 2, H, K.CLIFF); fill(0, H - 2, W, 2, K.CLIFF);
    // 南方河流
    fill(2, 34, W - 4, 4, K.WATER);
    // 采石场 + 岩壁边框
    fill(4, 3, 13, 8, K.QUARRY);
    fill(3, 2, 15, 1, K.CLIFF);
    fill(17, 3, 1, 5, K.CLIFF);   // 东侧岩壁，下方留出口
    fill(3, 3, 1, 7, K.CLIFF);
    // 农田
    fill(20, 8, 15, 12, K.FIELD);
    // 小屋门前小径（纵向穿过农田）
    fill(24, 7, 2, 14, K.PATH);
    // 主路（农场 → 村庄）
    fill(26, 14, 27, 2, K.PATH);
    // 采石场小路
    fill(16, 11, 2, 3, K.PATH); fill(18, 12, 8, 2, K.PATH);
    // 商店门前路
    fill(42, 11, 2, 3, K.PATH);
    // 广场
    fill(43, 16, 7, 4, K.PLAZA);
    // 池塘（圆角）
    fill(21, 22, 6, 5, K.WATER);
    setT(21, 22, K.GRASS); setT(26, 22, K.GRASS); setT(21, 26, K.GRASS); setT(26, 26, K.GRASS);
    // 码头（伸入河中）
    setT(29, 33, K.DOCK); setT(30, 33, K.DOCK);
    setT(29, 34, K.DOCK); setT(30, 34, K.DOCK);
    setT(29, 35, K.DOCK); setT(30, 35, K.DOCK);
    // 通往码头的小路
    fill(29, 21, 2, 12, K.PATH);
    for (let y = 21; y < 33; y++) { if (tile(29, y) === K.WATER) setT(29, y, K.PATH); if (tile(30, y) === K.WATER) setT(30, y, K.PATH); }

    // ---- 树木 ----
    const treeDefs = [
      // 西部松林
      [5, 14, 'pine'], [8, 15, 'pine'], [4, 18, 'pine'], [7, 20, 'pine'], [11, 17, 'pine'],
      [5, 23, 'pine'], [9, 25, 'pine'], [13, 22, 'pine'], [4, 28, 'pine'], [10, 29, 'pine'], [15, 27, 'pine'],
      // 农场樱花
      [18, 6, 'cherry'], [19, 22, 'cherry'], [28, 22, 'cherry'], [18, 26, 'cherry'], [28, 27, 'cherry'], [33, 6, 'cherry'],
      // 村庄圆树
      [37, 5, 'round'], [47, 5, 'round'], [52, 8, 'round'], [53, 18, 'round'], [37, 20, 'round'],
      [41, 22, 'round'], [52, 22, 'cherry'], [43, 28, 'round'], [33, 28, 'cherry'], [21, 30, 'round'],
      [36, 30, 'round'], [51, 29, 'round'], [17, 30, 'pine'], [24, 29, 'cherry'],
    ];
    for (const [tx, ty, type] of treeDefs) {
      if (tile(tx, ty) === K.GRASS) world.trees.push({ tx, ty, type, hp: 5, stump: false, regrowDay: 0, shake: 0 });
    }
    // ---- 路灯 ----
    for (const [tx, ty] of [[42, 16], [50, 16], [42, 20], [50, 20], [38, 13], [48, 13], [28, 16], [31, 20]])
      if (tile(tx, ty) === K.GRASS || tile(tx, ty) === K.PLAZA) world.lamps.push({ tx, ty });
    // ---- 栅栏（农场南缘，留出小径口）----
    for (let x = 20; x <= 34; x++) {
      if (x === 24 || x === 25 || x === 29 || x === 30) continue;
      if (tile(x, 20) === K.GRASS || tile(x, 20) === K.FIELD) world.fences.push({ tx: x, ty: 20 });
    }
  }

  /* ---------------- 阻挡判定 ---------------- */
  function inRect(tx, ty, r) { return tx >= r[0] && ty >= r[1] && tx < r[0] + r[2] && ty < r[1] + r[3]; }
  function isBlocked(tx, ty, farm) {
    const k = tile(tx, ty);
    if (k === K.CLIFF) return true;
    if (k === K.WATER) return true;
    // 建筑
    const b = world.house; if (tx >= b.tx && tx < b.tx + b.w && ty >= b.ty && ty < b.ty + b.h) return true;
    const s = world.shop; if (tx >= s.tx && tx < s.tx + s.w && ty >= s.ty && ty < s.ty + s.h) return true;
    const st = world.stand; if (tx >= st.tx && tx < st.tx + st.w && ty >= st.ty && ty < st.ty + st.h) return true;
    for (const sh of world.smallHouses) if (tx >= sh.tx && tx < sh.tx + 4 && ty >= sh.ty && ty < sh.ty + 3) return true;
    const f = world.fountain; if (tx >= f.tx && tx < f.tx + 2 && ty >= f.ty && ty < f.ty + 2) return true;
    if (tx === world.bin.tx && ty === world.bin.ty) return true;
    for (const t of world.trees) if (!t.stump && t.tx === tx && t.ty === ty) return true;
    for (const t of world.trees) if (t.stump && t.tx === tx && t.ty === ty) return true;
    for (const r of world.rocks) if (r.tx === tx && r.ty === ty) return true;
    for (const l of world.lamps) if (l.tx === tx && l.ty === ty) return true;
    for (const fc of world.fences) if (fc.tx === tx && fc.ty === ty) return true;
    return false;
  }
  world.isBlocked = isBlocked;
  world.inRect = inRect;

  /* 钓鱼区域 */
  world.fishZoneAt = (tx, ty) => (ty >= 32 ? 'river' : 'pond');
  /* 目标 tile 是否是水（钓鱼/打水均用） */
  world.isWater = (tx, ty) => tile(tx, ty) === K.WATER;

  /* ---------------- 每日刷新 ---------------- */
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ri = (a, b) => Math.floor(rnd(a, b + 1));
  function freeGrassTile(tries, region) {
    for (let i = 0; i < tries; i++) {
      const tx = ri(3, W - 4), ty = ri(3, 31);
      if (region && !inRect(tx, ty, region)) continue;
      if (tile(tx, ty) !== K.GRASS) continue;
      if (isBlocked(tx, ty)) continue;
      if (world.forage.some(f => f.tx === tx && f.ty === ty)) continue;
      if (world.weeds.some(w => w.tx === tx && w.ty === ty)) continue;
      return { tx, ty };
    }
    return null;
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
    // 采集物：清空重刷 5~7 个
    world.forage.length = 0;
    const list = D.FORAGE[season];
    const n = ri(5, 7);
    for (let i = 0; i < n; i++) {
      const spot = freeGrassTile(40);
      if (spot) world.forage.push({ ...spot, id: list[ri(0, list.length - 1)].id });
    }
    // 杂草（农田区内未开垦格 + 附近草地）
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
    for (const t of world.trees) {
      if (t.stump && day >= t.regrowDay) { t.stump = false; t.hp = 5; }
    }
  }
  world.dailyRegen = dailyRegen;
  world.gen = gen;
  gen();
  return world;
})();
