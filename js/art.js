/* ==========================================================
   星语谷物语 · 美术引擎（全程序化 Canvas 绘制）
   ========================================================== */
const ART = (() => {
  const T = 64; // tile px

  /* ---------------- 四季调色板 ---------------- */
  const PALS = {
    spring: { grassA: '#8CC463', grassB: '#93C96B', speck: ['#FBE3EE', '#FFF7D6', '#E8F5D8'], flower: ['#F6A8C8', '#FFF3B8', '#FFFFFF'], path: '#DDBE8F', pathEdge: '#C6A473', plaza: '#CFC2AB', cliff: '#9A8570', cliffHi: '#B7A28C', cliffLo: '#7C6A58', water: '#6FB3DE', waterLo: '#5C9FCB', soil: '#B98A5E', soilWet: '#8A6244', canopy: ['#7FBE58', '#F5B8CF'], sky: '#BFE3F2' },
    summer: { grassA: '#6FB44E', grassB: '#76B955', speck: ['#FFF7D6', '#D8EEC0', '#F8D8E8'], flower: ['#FFD966', '#FF9BB0', '#FFFFFF'], path: '#D9B279', pathEdge: '#BE9760', plaza: '#C9BBA4', cliff: '#96826E', cliffHi: '#B29D87', cliffLo: '#786654', water: '#57ABDD', waterLo: '#4295C8', soil: '#B4855A', soilWet: '#845E42', canopy: ['#4E9E45', '#5FAF52'], sky: '#A8DCF0' },
    fall:   { grassA: '#C0A85C', grassB: '#C6AF63', speck: ['#E8C088', '#D8A868', '#F0D8A0'], flower: ['#F0A868', '#E88A78', '#F8D890'], path: '#D3AC77', pathEdge: '#B8905C', plaza: '#C6B69C', cliff: '#93806D', cliffHi: '#AF9A84', cliffLo: '#756351', water: '#6FA8C8', waterLo: '#5C93B4', soil: '#AA7E54', soilWet: '#7C583E', canopy: ['#E0913F', '#C8552F'], sky: '#F2D8B8' },
    winter: { grassA: '#E7EDF3', grassB: '#EBF0F6', speck: ['#FFFFFF', '#D8E4F0', '#C8D8EC'], flower: ['#FFFFFF', '#D8E8F8', '#EFF4FF'], path: '#D8CDBC', pathEdge: '#BCAE98', plaza: '#CFC8BC', cliff: '#8E8278', cliffHi: '#B0A698', cliffLo: '#6F645A', water: '#7FA8C8', waterLo: '#6C94B4', soil: '#A8825E', soilWet: '#7C5E44', canopy: ['#5E7E6E', '#FFFFFF'], sky: '#D8E4F0' },
  };
  const PAL = s => PALS[s] || PALS.spring;

  /* ---------------- 小工具 ---------------- */
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function ell(ctx, x, y, rx, ry, col) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }
  function shadow(ctx, x, y, rx, ry = rx * 0.4, a = 0.18) {
    ctx.fillStyle = `rgba(40,60,30,${a})`;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }
  function flowerShape(ctx, cx, cy, r, petals, col, center) {
    ctx.fillStyle = col;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.42, r * 0.3, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ell(ctx, cx, cy, r * 0.3, r * 0.3, center);
  }
  // 简易伪随机（稳定装饰）
  function hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967295; }

  /* ==========================================================
     地面烘焙：把整张地图的静态地表画到一张离屏画布
     ========================================================== */
  function bakeGround(world, season) {
    const P = PAL(season);
    const cv = document.createElement('canvas');
    cv.width = world.W * T; cv.height = world.H * T;
    const ctx = cv.getContext('2d');
    const K = world.K;
    // 基底草地
    ctx.fillStyle = P.grassA; ctx.fillRect(0, 0, cv.width, cv.height);
    for (let ty = 0; ty < world.H; ty++) for (let tx = 0; tx < world.W; tx++) {
      const k = world.tile(tx, ty), x = tx * T, y = ty * T;
      if (k === K.GRASS || k === K.FIELD) {
        // 大尺度低对比色块（每 3×3 格评估一次，营造起伏）
        if (tx % 3 === 1 && ty % 3 === 1) {
          const gv = hash(tx * 31, ty * 17);
          if (gv < 0.6) {
            ctx.fillStyle = gv < 0.3 ? 'rgba(255,255,238,.05)' : 'rgba(48,88,34,.05)';
            ctx.beginPath();
            ctx.ellipse(x + T / 2 + (hash(tx, ty) - 0.5) * T * 1.4, y + T / 2 + (hash(ty, tx) - 0.5) * T * 1.4,
              T * (1 + gv * 0.9), T * (0.7 + gv * 0.6), gv * 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // 草叶速写
        const n = 2 + (hash(tx, ty) * 3 | 0);
        for (let i = 0; i < n; i++) {
          const fx = x + hash(tx * 7 + i, ty) * T, fy = y + hash(tx, ty * 5 + i) * T;
          ctx.strokeStyle = `rgba(255,255,255,${season === 'winter' ? 0.5 : 0.13})`;
          ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(fx, fy + 4); ctx.quadraticCurveTo(fx + 1, fy, fx + 3, fy - 3); ctx.stroke();
        }
        // 小花点缀（非耕地区更多）
        if (hash(tx * 3, ty * 11) < (k === K.GRASS ? 0.085 : 0.02)) {
          const c = P.flower[(hash(tx, ty * 3) * 3) | 0];
          flowerShape(ctx, x + T * (0.25 + hash(tx, ty * 7) * 0.5), y + T * (0.25 + hash(tx * 5, ty) * 0.5), 4.5, 5, c, '#F4C430');
        } else if (hash(tx * 9, ty * 5) < 0.05) {
          const c = P.speck[(hash(tx * 2, ty) * 3) | 0];
          ell(ctx, x + hash(tx, ty) * T, y + hash(ty, tx) * T, 2, 2, c);
        }
        // 星见坡：草间散落星尘
        if (world.hillRect && world.inRect(tx, ty, world.hillRect) && hash(tx * 23, ty * 29) < 0.2) {
          ctx.fillStyle = 'rgba(255,255,255,.8)';
          star(ctx, x + 8 + hash(tx, ty * 9) * (T - 16), y + 8 + hash(ty * 7, tx) * (T - 16), 1.6 + hash(tx, ty) * 1.4);
        }
      } else if (k === K.PATH) {
        ctx.fillStyle = P.path; ctx.fillRect(x, y, T, T);
        // 与草地衔接的圆润边缘
        const nUp = world.tile(tx, ty - 1), nDn = world.tile(tx, ty + 1), nL = world.tile(tx - 1, ty), nR = world.tile(tx + 1, ty);
        ctx.fillStyle = 'rgba(120,88,50,.16)';
        if (nUp !== K.PATH && nUp !== K.PLAZA) ctx.fillRect(x, y, T, 3);
        if (nDn !== K.PATH && nDn !== K.PLAZA) ctx.fillRect(x, y + T - 3, T, 3);
        if (nL !== K.PATH && nL !== K.PLAZA) ctx.fillRect(x, y, 3, T);
        if (nR !== K.PATH && nR !== K.PLAZA) ctx.fillRect(x + T - 3, y, 3, T);
        // 石子点缀
        for (let i = 0; i < 3; i++) {
          const px2 = x + hash(tx * 5 + i, ty * 3) * (T - 10) + 5, py2 = y + hash(ty * 7 + i, tx) * (T - 10) + 5;
          ell(ctx, px2, py2, 2.6, 1.9, `rgba(255,246,225,${0.28 + hash(tx + i, ty) * 0.2})`);
          ell(ctx, px2 + 1.5, py2 + 1.2, 2, 1.4, 'rgba(140,105,60,.18)');
        }
      } else if (k === K.PLAZA) {
        const pv = hash(tx * 7, ty * 9);
        ctx.fillStyle = pv < 0.33 ? '#D6C8AE' : pv < 0.66 ? '#CFC1A6' : '#DBCEB6';
        ctx.fillRect(x, y, T, T);
        ctx.fillStyle = 'rgba(255,250,238,.14)';
        rr(ctx, x + 3, y + 3, T - 6, T - 8, 9); ctx.fill();
        ctx.strokeStyle = 'rgba(120,104,80,.20)'; ctx.lineWidth = 2;
        rr(ctx, x + 2, y + 2, T - 4, T - 4, 9); ctx.stroke();
        ctx.fillStyle = 'rgba(96,80,60,.12)'; ctx.fillRect(x + 4, y + T - 6, T - 8, 3);
        if (pv > 0.82) ell(ctx, x + 12 + hash(tx, ty) * (T - 24), y + 12 + hash(ty, tx) * (T - 24), 2.4, 1.8, 'rgba(120,104,80,.2)');
      } else if (k === K.WATER) {
        const g = ctx.createLinearGradient(x, y, x, y + T);
        g.addColorStop(0, P.water); g.addColorStop(1, P.waterLo);
        ctx.fillStyle = g; ctx.fillRect(x, y, T, T);
      } else if (k === K.CLIFF) {
        ctx.fillStyle = P.cliff; ctx.fillRect(x, y, T, T);
        const vc = hash(tx * 9, ty * 11);
        if (vc < 0.4) {
          ctx.fillStyle = 'rgba(255,240,220,.06)';
          ctx.beginPath(); ctx.ellipse(x + T / 2, y + T / 2, T * 0.45, T * 0.35, vc * 3, 0, Math.PI * 2); ctx.fill();
        }
        const up = world.tile(tx, ty - 1), dn = world.tile(tx, ty + 1);
        if (up !== K.CLIFF) { // 顶缘受光
          ctx.fillStyle = 'rgba(255,238,210,.32)'; ctx.fillRect(x, y, T, 7);
          ctx.fillStyle = 'rgba(255,238,210,.12)'; ctx.fillRect(x, y + 7, T, 5);
        }
        if (dn !== K.CLIFF) { ctx.fillStyle = 'rgba(48,36,28,.28)'; ctx.fillRect(x, y + T - 6, T, 6); }
        // 岩壁竖纹与碎点
        for (let i = 0; i < 2; i++) {
          const lx = x + 10 + hash(tx * 7 + i, ty * 3) * (T - 20);
          ctx.strokeStyle = 'rgba(56,44,36,.16)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(lx, y + 6 + hash(tx + i, ty) * 8);
          ctx.lineTo(lx + (hash(ty, tx + i) - 0.5) * 10, y + T - 6 - hash(tx, ty + i) * 8); ctx.stroke();
        }
        if (hash(tx * 5, ty * 9) < 0.3) ell(ctx, x + hash(tx, ty * 2) * T, y + 10 + hash(ty * 3, tx) * (T - 16), 2.4, 1.8, 'rgba(255,240,215,.22)');
      } else if (k === K.QUARRY) {
        ctx.fillStyle = season === 'winter' ? '#D5CCBE' : '#C9B69C'; ctx.fillRect(x, y, T, T);
        // 低对比色斑
        const qv = hash(tx * 11, ty * 5);
        if (qv < 0.3) {
          ctx.fillStyle = 'rgba(255,240,215,.08)';
          ctx.beginPath(); ctx.ellipse(x + T / 2 + (qv - 0.15) * 30, y + T / 2, T * 0.34, T * 0.26, qv * 3, 0, Math.PI * 2); ctx.fill();
        } else if (qv > 0.78) {
          ctx.fillStyle = 'rgba(120,95,70,.07)';
          ctx.beginPath(); ctx.ellipse(x + T / 2, y + T / 2 + (qv - 0.88) * 30, T * 0.36, T * 0.28, qv * 2, 0, Math.PI * 2); ctx.fill();
        }
        // 碎石与裂纹
        for (let i = 0; i < 3; i++) {
          const px2 = x + hash(tx * 3 + i, ty * 9) * T, py2 = y + hash(ty * 5 + i, tx * 2) * T;
          ell(ctx, px2, py2, 2.6 + hash(tx + i, ty * 2) * 2, 2, 'rgba(120,100,80,.22)');
          ell(ctx, px2 - 1, py2 - 1, 1.4, 1, 'rgba(255,244,222,.4)');
        }
        if (hash(tx * 17, ty * 13) < 0.18) {
          ctx.strokeStyle = 'rgba(110,88,64,.28)'; ctx.lineWidth = 1.6;
          ctx.beginPath();
          const cx2 = x + hash(tx, ty * 4) * T, cy2 = y + hash(ty, tx * 6) * T;
          ctx.moveTo(cx2, cy2); ctx.lineTo(cx2 + 12, cy2 + 7); ctx.lineTo(cx2 + 19, cy2 + 18);
          ctx.stroke();
        }
      } else if (k === K.BRIDGE || k === K.DOCK) {
        ctx.fillStyle = '#B4885C'; ctx.fillRect(x, y - 4, T, T + 4);
        ctx.strokeStyle = 'rgba(90,60,35,.5)'; ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x, y + i * (T / 4) + 6); ctx.lineTo(x + T, y + i * (T / 4) + 6); ctx.stroke(); }
        // 板缝
        ctx.strokeStyle = 'rgba(90,60,35,.35)';
        ctx.beginPath(); ctx.moveTo(x + (hash(tx, ty) < 0.5 ? T / 2 : T / 3), y - 2); ctx.lineTo(x + (hash(tx, ty) < 0.5 ? T / 2 : T / 3), y + T - 2); ctx.stroke();
        ctx.fillStyle = 'rgba(255,235,190,.25)'; ctx.fillRect(x, y - 4, T, 5);
        // 邻水边缘：投影 + 桥墩
        const dnW = world.tile(tx, ty + 1) === K.WATER;
        if (dnW) {
          ctx.fillStyle = 'rgba(40,60,90,.22)'; ctx.fillRect(x, y + T, T, 7);
          if ((tx + ty) % 2 === 0) {
            ctx.fillStyle = '#96693F'; rr(ctx, x + T / 2 - 5, y + T - 4, 10, 16, 3); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x + T / 2 - 4, y + T - 3, 3, 13);
          }
        }
        if (world.tile(tx, ty - 1) === K.WATER) { ctx.fillStyle = 'rgba(255,246,225,.3)'; ctx.fillRect(x, y - 6, T, 3); }
        if (k === K.BRIDGE) { // 桥栏杆
          ctx.strokeStyle = '#8A5E38'; ctx.lineWidth = 4; ctx.lineCap = 'round';
          if (world.tile(tx - 1, ty) === K.WATER) { ctx.beginPath(); ctx.moveTo(x + 3, y - 8); ctx.lineTo(x + 3, y + T - 4); ctx.stroke(); ell(ctx, x + 3, y - 9, 3.4, 3, '#A87B4F'); }
          if (world.tile(tx + 1, ty) === K.WATER) { ctx.beginPath(); ctx.moveTo(x + T - 3, y - 8); ctx.lineTo(x + T - 3, y + T - 4); ctx.stroke(); ell(ctx, x + T - 3, y - 9, 3.4, 3, '#A87B4F'); }
        }
      } else if (k === K.SAND) {
        ctx.fillStyle = season === 'winter' ? '#EFE8D6' : '#F1E0B6';
        ctx.fillRect(x, y, T, T);
        const sv = hash(tx * 19, ty * 7);
        if (sv < 0.3) {
          ctx.fillStyle = 'rgba(255,250,230,.16)';
          ctx.beginPath(); ctx.ellipse(x + T / 2 + (sv - 0.15) * 30, y + T / 2, T * 0.36, T * 0.27, sv * 3, 0, Math.PI * 2); ctx.fill();
        } else if (sv > 0.8) {
          ctx.fillStyle = 'rgba(180,140,90,.08)';
          ctx.beginPath(); ctx.ellipse(x + T / 2, y + T / 2, T * 0.34, T * 0.26, sv * 2, 0, Math.PI * 2); ctx.fill();
        }
        // 贝壳砂砾
        for (let i = 0; i < 2; i++) {
          const px2 = x + hash(tx * 5 + i, ty * 3) * (T - 8) + 4, py2 = y + hash(ty * 9 + i, tx) * (T - 8) + 4;
          ell(ctx, px2, py2, 1.8, 1.4, i % 2 ? 'rgba(232,190,150,.5)' : 'rgba(255,255,255,.55)');
        }
        // 近水湿沙
        if (world.tile(tx + 1, ty) === K.WATER) { ctx.fillStyle = 'rgba(190,150,100,.30)'; ctx.fillRect(x + T - 12, y, 12, T); }
        if (world.tile(tx, ty + 1) === K.WATER) { ctx.fillStyle = 'rgba(190,150,100,.30)'; ctx.fillRect(x, y + T - 10, T, 10); }
        if (world.tile(tx, ty - 1) === K.WATER) { ctx.fillStyle = 'rgba(190,150,100,.30)'; ctx.fillRect(x, y, T, 10); }
      }
    }
    // 采石场/沙滩 ↔ 草地 柔和过渡
    for (let ty = 0; ty < world.H; ty++) for (let tx = 0; tx < world.W; tx++) {
      const tk = world.tile(tx, ty);
      if (tk !== K.QUARRY && tk !== K.SAND) continue;
      const x = tx * T, y = ty * T;
      ctx.fillStyle = P.grassA;
      const edges = [[0, -1, x, y, T, 0], [0, 1, x, y + T, T, 0], [-1, 0, x, y, 0, T], [1, 0, x + T, y, 0, T]];
      for (const [dx, dy, ex, ey, ew, eh] of edges) {
        const nk = world.tile(tx + dx, ty + dy);
        if (nk !== K.GRASS && nk !== K.FIELD) continue;
        for (let i = 0; i < 4; i++) {
          const px2 = ew ? ex + (i + 0.5) * ew / 4 : ex;
          const py2 = eh ? ey + (i + 0.5) * eh / 4 : ey;
          ctx.beginPath();
          ctx.ellipse(px2, py2, 7 + hash(tx * 3 + i, ty) * 5, 5.5 + hash(ty + i, tx) * 4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // 水岸过渡（沙边 + 泡沫线）
    for (let ty = 0; ty < world.H; ty++) for (let tx = 0; tx < world.W; tx++) {
      if (world.tile(tx, ty) !== K.WATER) continue;
      const x = tx * T, y = ty * T;
      const dirs = [[0, -1, x, y, T, 6], [0, 1, x, y + T - 6, T, 6], [-1, 0, x, y, 6, T], [1, 0, x + T - 6, y, 6, T]];
      for (const [dx, dy, fx, fy, fw, fh] of dirs) {
        const nk = world.tile(tx + dx, ty + dy);
        if (nk !== K.WATER && nk !== K.BRIDGE && nk !== K.DOCK && nk !== undefined) {
          ctx.fillStyle = 'rgba(244,228,188,.85)'; ctx.fillRect(fx, fy, fw, fh);
          ctx.fillStyle = 'rgba(255,255,255,.5)';
          ctx.fillRect(fx + (dx === 0 ? 0 : dx < 0 ? fw - 2 : 0), fy + (dy === 0 ? 0 : dy < 0 ? fh - 2 : 0), dx === 0 ? fw : 2, dy === 0 ? fh : 2);
        }
      }
    }
    // 田块边框（柔和木篱视觉提示）
    if (world.farmRect) {
      const [fx, fy, fw, fh] = world.farmRect;
      ctx.strokeStyle = 'rgba(140,100,60,.28)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
      ctx.strokeRect(fx * T + 3, fy * T + 3, fw * T - 6, fh * T - 6); ctx.setLineDash([]);
    }
    // 花梨的花田（村北）
    if (world.flowerFieldRect) {
      const [fx, fy, fw, fh] = world.flowerFieldRect;
      for (let ty = fy; ty < fy + fh; ty++) for (let tx = fx; tx < fx + fw; tx++) {
        if (world.tile(tx, ty) !== K.GRASS) continue;
        const x = tx * T, y = ty * T;
        // 垄沟
        ctx.fillStyle = 'rgba(140,100,60,.10)';
        ctx.fillRect(x, y + T - 8, T, 5);
        for (let i = 0; i < 2; i++) {
          const cN = season === 'winter' ? ['#EFF4FF', '#D8E4F0', '#FFFFFF'] : P.flower;
          const c = cN[(hash(tx * 3 + i, ty * 5) * 3) | 0];
          const fx2 = x + 12 + i * (T / 2) + hash(tx + i, ty) * 10, fy2 = y + 16 + hash(ty, tx + i) * 22;
          ctx.strokeStyle = 'rgba(110,150,80,.8)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(fx2, fy2 + 9); ctx.lineTo(fx2, fy2 + 2); ctx.stroke();
          flowerShape(ctx, fx2, fy2, 5.5, 5, c, '#F4C430');
        }
      }
    }
    // 森林蘑菇圈
    if (world.mushroomRing) {
      const cx = (world.mushroomRing.tx + 0.5) * T, cy = (world.mushroomRing.ty + 0.5) * T;
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * Math.PI * 2;
        const mx = cx + Math.cos(a) * T * 1.5, my = cy + Math.sin(a) * T * 0.95;
        shadow(ctx, mx, my + 5, 7, 2.6, 0.12);
        ctx.fillStyle = '#F3E3C8'; rr(ctx, mx - 2.6, my - 3, 5.2, 8, 2.4); ctx.fill();
        ell(ctx, mx, my - 4, 7, 4.6, i % 3 ? '#D2543E' : '#E8A05A');
        ell(ctx, mx - 2.4, my - 5.4, 1.7, 1.3, '#FBEAE2'); ell(ctx, mx + 2.6, my - 3.6, 1.3, 1, '#FBEAE2');
      }
      ctx.fillStyle = 'rgba(255,255,255,.10)';
      ctx.beginPath(); ctx.ellipse(cx, cy, T * 1.5, T * 0.95, 0, 0, Math.PI * 2); ctx.fill();
    }
    return cv;
  }

  /* ---------------- 动态水面高光 ---------------- */
  function drawWater(ctx, world, x0, y0, x1, y1, t) {
    const K = world.K;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.30)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let ty = Math.max(0, y0); ty <= Math.min(world.H - 1, y1); ty++)
      for (let tx = Math.max(0, x0); tx <= Math.min(world.W - 1, x1); tx++) {
        if (world.tile(tx, ty) !== K.WATER) continue;
        const ph = hash(tx, ty) * 6.28;
        const a = 0.5 + 0.5 * Math.sin(t * 1.4 + ph * 2);
        if (a < 0.35) continue;
        const x = tx * T, y = ty * T;
        ctx.globalAlpha = a * 0.5;
        const off = Math.sin(t * 0.9 + ph) * 7;
        ctx.beginPath(); ctx.moveTo(x + 9 + off, y + 18 + hash(ty, tx) * 26);
        ctx.quadraticCurveTo(x + 26 + off, y + 14 + hash(ty, tx) * 26, x + 44 + off, y + 19 + hash(ty, tx) * 26);
        ctx.stroke();
      }
    ctx.restore();
  }

  /* ---------------- 耕地 / 浇水 ---------------- */
  function drawTilled(ctx, tx, ty, watered, season) {
    const P = PAL(season), x = tx * T, y = ty * T;
    ctx.fillStyle = watered ? P.soilWet : P.soil;
    rr(ctx, x + 4, y + 4, T - 8, T - 8, 9); ctx.fill();
    ctx.strokeStyle = watered ? 'rgba(60,38,20,.4)' : 'rgba(120,80,45,.4)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 9, y + 4 + i * (T - 8) / 4); ctx.lineTo(x + T - 9, y + 4 + i * (T - 8) / 4); ctx.stroke(); }
    if (watered) { ctx.fillStyle = 'rgba(255,255,255,.14)'; ell(ctx, x + T * 0.32, y + T * 0.3, 7, 3.5, 'rgba(255,255,255,.14)'); }
  }

  /* ---------------- 作物 ---------------- */
  function drawCrop(ctx, tx, ty, crop, vis, maxV, withered, t) {
    const x = tx * T + T / 2, yb = ty * T + T - 12;
    const f = vis / maxV;                       // 成长比例
    const ready = vis >= maxV;
    const sway = Math.sin(t * 1.8 + tx * 1.7 + ty) * (2 + f * 2);
    const C = withered ? { fruit: '#A89070', accent: '#8A7458', leaf: '#9A8A64' } : crop.colors;
    ctx.save(); ctx.translate(x, yb);
    if (withered) ctx.filter = 'saturate(0.35) brightness(0.9)';
    if (vis === 0) { // 播种
      ctx.fillStyle = 'rgba(90,60,35,.8)';
      for (let i = -1; i <= 1; i++) ell(ctx, i * 7, -2, 2.2, 1.6, 'rgba(80,52,30,.9)');
      ctx.restore(); return;
    }
    const h = 8 + f * 30;                        // 植株高度
    // 茎叶
    const drawLeafPair = (yy, s) => {
      ctx.fillStyle = C.leaf;
      ctx.beginPath(); ctx.ellipse(-5 * s + sway * 0.2, yy, 6 * s, 3.2 * s, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(5 * s + sway * 0.2, yy, 6 * s, 3.2 * s, 0.5, 0, Math.PI * 2); ctx.fill();
    };
    const arche = crop.archetype;
    if (arche === 'root') {
      drawLeafPair(-h * 0.4, 0.8 + f * 0.6); drawLeafPair(-h * 0.75, 0.6 + f * 0.5);
      ctx.strokeStyle = C.leaf; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sway * 0.4, -h * 0.6, sway, -h); ctx.stroke();
      if (ready) { ell(ctx, 0, -1, 8, 6, C.fruit); ell(ctx, -2.5, -3, 2.5, 1.8, 'rgba(255,255,255,.5)'); ctx.fillStyle = C.accent; ctx.fillRect(-1.2, -8, 2.4, 4); }
    } else if (arche === 'bush') {
      ell(ctx, sway * 0.3, -h * 0.5, 10 + f * 8, 7 + f * 6, C.leaf);
      ell(ctx, sway * 0.3 - 6, -h * 0.62, 7 + f * 4, 5 + f * 4, shade(C.leaf, 1.12));
      if (ready) for (let i = 0; i < 4; i++) {
        const a = i * 1.7 + tx; ell(ctx, Math.cos(a) * (7 + f * 5) + sway * 0.3, -h * 0.5 + Math.sin(a) * 5, 3.6, 3.6, C.fruit);
        ell(ctx, Math.cos(a) * (7 + f * 5) + sway * 0.3 - 1, -h * 0.5 + Math.sin(a) * 5 - 1, 1.1, 1.1, 'rgba(255,255,255,.7)');
      }
    } else if (arche === 'vine') {
      // 木架
      ctx.strokeStyle = '#9A7048'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -h - 4); ctx.stroke();
      ctx.strokeStyle = C.leaf; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-8 + sway, -h * 0.35, 8 + sway, -h * 0.6, sway, -h); ctx.stroke();
      drawLeafPair(-h * 0.45, 0.7 + f * 0.4); if (f > 0.5) drawLeafPair(-h * 0.8, 0.6);
      if (ready) { ell(ctx, -6 + sway * 0.5, -h * 0.55, 5, 5.5, C.fruit); ell(ctx, 5 + sway * 0.5, -h * 0.8, 4.5, 5, C.fruit); ell(ctx, -7 + sway * 0.5, -h * 0.6, 1.5, 1.5, 'rgba(255,255,255,.6)'); }
    } else if (arche === 'gourd') {
      ctx.strokeStyle = C.leaf; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.quadraticCurveTo(sway * 0.4, -8 - f * 8, 10, -2); ctx.stroke();
      drawLeafPair(-6 - f * 6, 0.8 + f * 0.5);
      if (ready) {
        ell(ctx, 6, -6, 12, 10, C.fruit);
        ctx.strokeStyle = C.accent; ctx.lineWidth = 2;
        for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(6 + i * 6, -14); ctx.quadraticCurveTo(6 + i * 7, -6, 6 + i * 6, 2); ctx.stroke(); }
        ell(ctx, 2, -10, 3, 2, 'rgba(255,255,255,.4)');
      } else if (f > 0.6) ell(ctx, 6, -4, 6, 5, shade(C.fruit, 1.2));
    } else if (arche === 'flower') {
      ctx.strokeStyle = C.leaf; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sway * 0.5, -h * 0.6, sway, -h); ctx.stroke();
      drawLeafPair(-h * 0.4, 0.7);
      if (ready) { flowerShape(ctx, sway, -h - 4, 8, 6, C.fruit, C.accent); }
      else if (f > 0.6) ell(ctx, sway, -h, 4, 5, shade(C.fruit, 0.9));
    } else if (arche === 'tall') {
      ctx.strokeStyle = C.leaf; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sway * 0.5, -h * 0.7, sway, -h - 8); ctx.stroke();
      drawLeafPair(-h * 0.4, 0.9); if (f > 0.4) drawLeafPair(-h * 0.7, 0.7);
      if (ready) {
        flowerShape(ctx, sway, -h - 12, 11, 10, C.fruit, C.accent);
        ell(ctx, sway - 3, -h - 15, 2, 2, 'rgba(255,255,255,.5)');
      } else if (f > 0.6) ell(ctx, sway, -h - 8, 5, 5, shade(C.leaf, 1.2));
    }
    // 成熟星光
    if (ready && !withered) {
      const tw = 0.5 + 0.5 * Math.sin(t * 3 + tx * 2 + ty);
      ctx.globalAlpha = tw * 0.85; ctx.fillStyle = '#FFF8D8';
      star(ctx, 14, -h - 8 + Math.sin(t * 2 + tx) * 2, 3.2);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  function shade(col, k) {
    let r, g, b;
    if (col[0] === '#') {
      const n = parseInt(col.slice(1), 16);
      r = (n >> 16) & 255; g = (n >> 8) & 255; b = n & 255;
    } else {
      const m = col.match(/(\d+)[^\d]+(\d+)[^\d]+(\d+)/);
      if (!m) return col;
      r = +m[1]; g = +m[2]; b = +m[3];
    }
    return `rgb(${Math.min(255, r * k) | 0},${Math.min(255, g * k) | 0},${Math.min(255, b * k) | 0})`;
  }
  function star(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, rr2 = i % 2 === 0 ? r : r * 0.4;
      ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2);
    }
    ctx.closePath(); ctx.fill();
  }

  /* ---------------- 洒水器 ---------------- */
  function drawSprinkler(ctx, tx, ty, t) {
    const x = tx * T + T / 2, y = ty * T + T / 2 + 8;
    shadow(ctx, x, y + 8, 10, 4);
    ctx.fillStyle = '#8FA8B8'; rr(ctx, x - 4, y - 14, 8, 18, 3); ctx.fill();
    ctx.fillStyle = '#C8D8E0'; ell(ctx, x, y - 16, 7, 5, '#C8D8E0');
    ell(ctx, x - 2, y - 18, 2, 1.5, 'rgba(255,255,255,.8)');
    const a = t * 3;
    ctx.strokeStyle = 'rgba(160,210,240,.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const aa = a + i * 2.09;
      ctx.beginPath(); ctx.moveTo(x + Math.cos(aa) * 8, y - 16 + Math.sin(aa) * 4);
      ctx.lineTo(x + Math.cos(aa) * 15, y - 16 + Math.sin(aa) * 7); ctx.stroke();
    }
  }

  /* ---------------- 树 ---------------- */
  function drawTree(ctx, tree, season, t) {
    const x = tree.tx * T + T / 2, y = tree.ty * T + T - 6;
    const P = PAL(season);
    const sway = Math.sin(t * 1.1 + tree.tx * 2.3) * 2.5 + (tree.shake ? Math.sin(t * 40) * tree.shake * 4 : 0);
    shadow(ctx, x, y + 2, 26, 9, 0.2);
    if (tree.type === 'palm') {
      // 弯曲椰树
      ctx.strokeStyle = '#B08A58'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 4, y);
      ctx.quadraticCurveTo(x - 2, y - 34, x + 8 + sway * 0.6, y - 62); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,210,.35)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - 6, y - 4); ctx.quadraticCurveTo(x - 4, y - 32, x + 5 + sway * 0.6, y - 58); ctx.stroke();
      const px2 = x + 8 + sway * 0.6, py2 = y - 62;
      const frond = season === 'winter' ? '#6F9E7A' : '#55A860';
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI + i * (Math.PI / 5) + sway * 0.02;
        ctx.fillStyle = i % 2 ? frond : shade(frond, 0.85);
        ctx.beginPath();
        ctx.moveTo(px2, py2);
        ctx.quadraticCurveTo(px2 + Math.cos(a) * 22, py2 + Math.sin(a) * 14 - 8, px2 + Math.cos(a) * 40 + sway, py2 + Math.sin(a) * 22 + 6);
        ctx.quadraticCurveTo(px2 + Math.cos(a) * 22, py2 + Math.sin(a) * 18 + 2, px2, py2 + 3);
        ctx.closePath(); ctx.fill();
      }
      ell(ctx, px2 - 5, py2 + 5, 4, 3.6, '#8A5A34');
      ell(ctx, px2 + 3, py2 + 6, 3.6, 3.2, '#A0693E');
      return;
    }
    // 树干
    ctx.fillStyle = '#8A6244';
    ctx.beginPath();
    ctx.moveTo(x - 7, y); ctx.quadraticCurveTo(x - 5, y - 26, x - 3 + sway * 0.4, y - 40);
    ctx.lineTo(x + 3 + sway * 0.4, y - 40); ctx.quadraticCurveTo(x + 5, y - 26, x + 7, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x - 5, y - 30, 2.5, 22);
    if (season === 'winter' && tree.type !== 'pine') {
      // 冬季裸枝 + 积雪
      ctx.strokeStyle = '#8A6244'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.42;
        ctx.beginPath(); ctx.moveTo(x + sway * 0.4, y - 38);
        ctx.quadraticCurveTo(x + Math.cos(a) * 18, y - 40 + Math.sin(a) * 18, x + Math.cos(a) * 34 + sway, y - 40 + Math.sin(a) * 32);
        ctx.stroke();
      }
      ctx.fillStyle = '#FFFFFF';
      ell(ctx, x + sway * 0.5, y - 66, 20, 7, 'rgba(255,255,255,.9)');
      ell(ctx, x - 14 + sway * 0.5, y - 56, 10, 4, 'rgba(255,255,255,.85)');
      return;
    }
    let c1, c2;
    if (tree.type === 'cherry') { c1 = season === 'spring' ? '#F5B8CF' : P.canopy[0]; c2 = season === 'spring' ? '#EE9DBE' : shade(P.canopy[0], 0.85); }
    else if (tree.type === 'pine') { c1 = '#4E8E68'; c2 = '#3E7455'; }
    else { c1 = P.canopy[0]; c2 = shade(P.canopy[0], 0.82); }
    if (season === 'fall' && tree.type !== 'pine') { c1 = tree.type === 'cherry' ? '#E8A05A' : P.canopy[0]; c2 = shade(c1, 0.82); }
    if (tree.type === 'pine') {
      for (let i = 0; i < 3; i++) {
        const w = 46 - i * 11, yy = y - 34 - i * 20;
        ctx.fillStyle = i % 2 ? c1 : c2;
        ctx.beginPath(); ctx.moveTo(x - w / 2 + sway * (i * 0.3), yy);
        ctx.quadraticCurveTo(x + sway * (0.4 + i * 0.3), yy - 30, x + w / 2 + sway * (i * 0.3), yy);
        ctx.closePath(); ctx.fill();
      }
      if (season === 'winter') { ctx.fillStyle = 'rgba(255,255,255,.9)'; ell(ctx, x + sway * 0.8, y - 88, 12, 5, 'rgba(255,255,255,.9)'); ell(ctx, x - 12 + sway * 0.4, y - 52, 12, 4.5, 'rgba(255,255,255,.85)'); ell(ctx, x + 13 + sway * 0.4, y - 36, 13, 5, 'rgba(255,255,255,.85)'); }
    } else {
      // 圆冠：暗底 + 受光面 + 底部内阴影
      const c3 = shade(c2, 0.82);
      ell(ctx, x + sway, y - 56, 27, 23, c2);
      ell(ctx, x - 16 + sway, y - 50, 14, 11, c2);
      ell(ctx, x + 17 + sway, y - 50, 13, 10.5, c2);
      ell(ctx, x + sway, y - 44, 22, 9, c3);                    // 底部内阴影
      ell(ctx, x - 4 + sway, y - 63, 19, 15, c1);                // 受光面
      ell(ctx, x + 11 + sway, y - 55, 12, 9, c1);
      // 高光点
      ctx.fillStyle = 'rgba(255,255,255,.38)';
      ell(ctx, x - 10 + sway, y - 70, 7, 4.6, 'rgba(255,255,255,.38)');
      ell(ctx, x + 3 + sway, y - 64, 3.6, 2.6, 'rgba(255,255,255,.28)');
      if (tree.type === 'cherry' && season === 'spring') {
        for (let i = 0; i < 7; i++)
          ell(ctx, x + sway + Math.cos(i * 2.4) * 17, y - 58 + Math.sin(i * 1.9) * 13, 2.6, 2.6, i % 2 ? 'rgba(255,240,248,.95)' : 'rgba(244,180,205,.9)');
      }
    }
  }
  function drawStump(ctx, tx, ty) {
    const x = tx * T + T / 2, y = ty * T + T - 10;
    shadow(ctx, x, y + 4, 15, 5);
    ctx.fillStyle = '#96693F'; rr(ctx, x - 11, y - 10, 22, 14, 5); ctx.fill();
    ell(ctx, x, y - 10, 11, 5, '#C89A66');
    ell(ctx, x, y - 10, 6, 2.6, '#B4885C');
  }

  /* ---------------- 石头 ---------------- */
  const ORE_COL = { stone: null, copper: '#D2804E', silver: '#C8D4DC', gold: '#F0C048', crystal: '#B08FE8' };
  function drawRock(ctx, rock, t) {
    const x = rock.tx * T + T / 2, y = rock.ty * T + T / 2 + 10;
    const sc = 1 - (3 - rock.hp) * 0.12;
    shadow(ctx, x, y + 8, 16 * sc, 6 * sc);
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    ctx.fillStyle = '#A39A8E';
    ctx.beginPath();
    ctx.moveTo(-16, 8); ctx.quadraticCurveTo(-17, -6, -7, -12);
    ctx.quadraticCurveTo(0, -16, 9, -11); ctx.quadraticCurveTo(17, -5, 15, 8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(88,78,66,.55)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(72,62,52,.28)';
    ctx.beginPath(); ctx.moveTo(-10, 8); ctx.quadraticCurveTo(-4, 2, 8, 4); ctx.quadraticCurveTo(14, 6, 15, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.34)';
    ell(ctx, -5, -7, 6.5, 4.2, 'rgba(255,255,255,.34)');
    ell(ctx, 3, -10, 3, 2, 'rgba(255,255,255,.25)');
    const oc = ORE_COL[rock.kind];
    if (oc) {
      ctx.fillStyle = oc;
      ell(ctx, 4, -2, 4, 3.4, oc); ell(ctx, -6, 2, 3, 2.6, oc); ell(ctx, 1, 5, 2.4, 2, oc);
      if (rock.kind === 'crystal') {
        const tw = 0.5 + 0.5 * Math.sin(t * 4 + rock.tx * 3);
        ctx.globalAlpha = tw; ctx.fillStyle = '#F0E8FF'; star(ctx, 5, -4, 4); ctx.globalAlpha = 1;
      } else { ell(ctx, 3, -3, 1.3, 1, 'rgba(255,255,255,.8)'); }
    }
    ctx.restore();
  }
  function drawWeed(ctx, tx, ty, t) {
    const x = tx * T + T / 2, y = ty * T + T - 10;
    const sw = Math.sin(t * 2 + tx * 3) * 2;
    ctx.strokeStyle = '#7DA45A'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * 4, y);
      ctx.quadraticCurveTo(x + i * 5 + sw, y - 8, x + i * 6 + sw * 1.6, y - 15 - Math.abs(i)); ctx.stroke();
    }
  }

  /* ---------------- 采集物 ---------------- */
  function drawForage(ctx, f, t) {
    const x = f.tx * T + T / 2, y = f.ty * T + T / 2 + 8;
    const bob = Math.sin(t * 2 + f.tx * 2) * 1.5;
    shadow(ctx, x, y + 8, 9, 3.4, 0.13);
    ctx.save(); ctx.translate(x, y + bob * 0.3);
    switch (f.id) {
      case 'dandelion':
        ctx.strokeStyle = '#7DA45A'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -4); ctx.stroke();
        ell(ctx, 0, -7, 7, 7, 'rgba(255,255,255,.92)');
        ell(ctx, -2, -9, 2, 2, 'rgba(255,255,255,1)'); break;
      case 'wildberry': case 'sweetberry': {
        const c = f.id === 'wildberry' ? '#E85A6F' : '#8F5CC8';
        ell(ctx, 0, 0, 8, 6, '#5FA348');
        ell(ctx, -4, -2, 3.4, 3.4, c); ell(ctx, 3, -1, 3.4, 3.4, c); ell(ctx, 0, 3, 3.4, 3.4, c);
        ell(ctx, -5, -3, 1.2, 1.2, 'rgba(255,255,255,.75)'); break;
      }
      case 'mint':
        for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(-0.6 + i * 0.6); ell(ctx, 0, -7, 4, 7, '#6FBF8A'); ctx.restore(); }
        ell(ctx, 0, -5, 2, 3, '#8FDFA8'); break;
      case 'mushroom':
        ctx.fillStyle = '#F3E3C8'; rr(ctx, -3.5, -4, 7, 10, 3); ctx.fill();
        ell(ctx, 0, -6, 9, 6, '#D2543E');
        ell(ctx, -3, -8, 2, 1.6, '#FBEAE2'); ell(ctx, 3.5, -5.5, 1.7, 1.4, '#FBEAE2'); break;
      case 'chestnut':
        ell(ctx, 0, 0, 7, 6.4, '#8A5A34'); ctx.fillStyle = '#5E3A20';
        ctx.beginPath(); ctx.arc(0, -1.5, 6.2, Math.PI, 0); ctx.fill();
        ell(ctx, -2, 1.5, 1.4, 1.2, 'rgba(255,255,255,.5)'); break;
      case 'edelweiss':
        ctx.strokeStyle = '#8BA88E'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -2); ctx.stroke();
        flowerShape(ctx, 0, -6, 7.5, 6, '#FFFFFF', '#F4C430'); break;
      case 'winterroot':
        ell(ctx, 0, 2, 6.4, 7.4, '#C89A66');
        ctx.strokeStyle = '#8BA88E'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(-3, -10); ctx.moveTo(0, -4); ctx.lineTo(3, -9); ctx.stroke(); break;
      case 'sakurashell':
        ctx.save(); ctx.rotate(0.3);
        ctx.fillStyle = '#F5B8C8';
        ctx.beginPath(); ctx.moveTo(0, 4); ctx.quadraticCurveTo(-9, -2, -6, -7); ctx.quadraticCurveTo(0, -11, 6, -7); ctx.quadraticCurveTo(9, -2, 0, 4); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 1.3;
        for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(0, 3); ctx.quadraticCurveTo(i * 4, -3, i * 5, -8); ctx.stroke(); }
        ctx.restore(); break;
      case 'starfishy':
        ctx.fillStyle = '#F0985A'; star(ctx, 0, -3, 9);
        ell(ctx, -2, -5, 1, 1, 'rgba(255,255,255,.7)'); ell(ctx, 2, -3, 1, 1, 'rgba(255,255,255,.7)'); break;
      case 'seaglass':
        ell(ctx, 0, -3, 6.4, 5.5, 'rgba(120,214,200,.9)');
        ell(ctx, -2, -5, 2.2, 1.6, 'rgba(255,255,255,.75)'); break;
      case 'pinecone':
        ell(ctx, 0, -3, 5.5, 7.5, '#8A5A34');
        ctx.strokeStyle = 'rgba(60,38,20,.5)'; ctx.lineWidth = 1.3;
        for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-4, -6 + i * 3.4); ctx.quadraticCurveTo(0, -4 + i * 3.4, 4, -6 + i * 3.4); ctx.stroke(); }
        break;
      case 'moonshroom': {
        ctx.fillStyle = '#E8ECF8'; rr(ctx, -3, -4, 6, 10, 3); ctx.fill();
        ell(ctx, 0, -6, 8.5, 5.5, '#AFC8F0');
        ell(ctx, -3, -7.5, 1.8, 1.4, '#E8F0FF');
        const g2 = ctx.createRadialGradient(0, -6, 1, 0, -6, 13);
        g2.addColorStop(0, 'rgba(175,200,240,.4)'); g2.addColorStop(1, 'rgba(175,200,240,0)');
        ctx.fillStyle = g2; ctx.fillRect(-13, -19, 26, 26);
        break;
      }
      case 'stardust':
        ctx.strokeStyle = '#8BA8C4'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -2); ctx.stroke();
        flowerShape(ctx, 0, -6, 7.5, 6, '#D8E8FF', '#FFE9A8');
        ctx.fillStyle = '#FFF'; star(ctx, 0, -6, 3);
        break;
    }
    ctx.restore();
    // 微光提示
    const tw = 0.4 + 0.4 * Math.sin(t * 2.5 + f.tx);
    ctx.globalAlpha = tw; ctx.fillStyle = '#FFFDE8'; star(ctx, x + 10, y - 12 + bob, 2.6); ctx.globalAlpha = 1;
  }

  /* ==========================================================
     建筑
     ========================================================== */
  function windowGlow(ctx, x, y, w, h, night) {
    ctx.fillStyle = night ? '#FFD98A' : '#BFE3F2';
    rr(ctx, x, y, w, h, 3); ctx.fill();
    if (night) { ctx.fillStyle = 'rgba(255,220,140,.35)'; rr(ctx, x - 3, y - 3, w + 6, h + 6, 5); ctx.fill(); ctx.fillStyle = '#FFD98A'; rr(ctx, x, y, w, h, 3); ctx.fill(); }
    ctx.strokeStyle = '#6B4A34'; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  }
  /* 玩家小屋（6×4 tile 区域，锚点=左上tile） */
  function drawHouse(ctx, tx, ty, night, upgraded, t) {
    const x = tx * T, y = ty * T, w = 6 * T, h = 4 * T;
    const wall = upgraded ? '#FBEFE0' : '#F0E0C8', roof = upgraded ? '#E27A9E' : '#C4674E';
    shadow(ctx, x + w / 2, y + h - 6, w * 0.46, 12, 0.22);
    // 墙体
    ctx.fillStyle = wall; rr(ctx, x + 14, y + 66, w - 28, h - 78, 8); ctx.fill();
    // 木板横纹
    ctx.strokeStyle = 'rgba(150,110,70,.13)'; ctx.lineWidth = 1.5;
    for (let ly = y + 96; ly < y + h - 30; ly += 15) { ctx.beginPath(); ctx.moveTo(x + 17, ly); ctx.lineTo(x + w - 17, ly); ctx.stroke(); }
    // 屋檐落影
    ctx.fillStyle = 'rgba(96,56,44,.18)'; ctx.fillRect(x + 14, y + 78, w - 28, 9);
    ctx.fillStyle = 'rgba(120,80,50,.14)'; ctx.fillRect(x + 14, y + h - 26, w - 28, 14);
    // 墙基石
    ctx.fillStyle = 'rgba(148,132,112,.5)';
    for (let i = 0; i < 8; i++) rr(ctx, x + 16 + i * (w - 34) / 8, y + h - 22, (w - 34) / 8 - 4, 10, 3), ctx.fill();
    // 屋顶
    ctx.fillStyle = roof;
    ctx.beginPath(); ctx.moveTo(x + 2, y + 78); ctx.lineTo(x + w / 2, y + 4); ctx.lineTo(x + w - 2, y + 78); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.2)';
    ctx.beginPath(); ctx.moveTo(x + 14, y + 72); ctx.lineTo(x + w / 2, y + 10); ctx.lineTo(x + w / 2 + 14, y + 16); ctx.lineTo(x + 30, y + 72); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = shade(roof, 0.7); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 2, y + 78); ctx.lineTo(x + w / 2, y + 4); ctx.lineTo(x + w - 2, y + 78); ctx.stroke();
    // 烟囱 + 炊烟
    ctx.fillStyle = '#9A8570'; ctx.fillRect(x + w - 76, y + 18, 20, 34);
    ctx.fillStyle = '#B7A28C'; ctx.fillRect(x + w - 78, y + 14, 24, 8);
    if (night || true) {
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      for (let i = 0; i < 3; i++) {
        const p = ((t * 0.3 + i * 0.33) % 1);
        ctx.globalAlpha = (1 - p) * 0.4;
        ell(ctx, x + w - 66 + Math.sin(p * 5 + i) * 6, y + 10 - p * 30, 6 + p * 8, 5 + p * 6, 'rgba(255,255,255,.5)');
      }
      ctx.globalAlpha = 1;
    }
    // 门
    ctx.fillStyle = '#96693F'; rr(ctx, x + w / 2 - 20, y + h - 58, 40, 46, 8); ctx.fill();
    ctx.strokeStyle = '#6B4A34'; ctx.lineWidth = 2.5; rr(ctx, x + w / 2 - 20, y + h - 58, 40, 46, 8); ctx.stroke();
    ell(ctx, x + w / 2 + 10, y + h - 34, 3, 3, '#F4C430');
    ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(ctx, x + w / 2 - 15, y + h - 53, 12, 18, 4); ctx.fill();
    // 窗 + 窗台花箱
    windowGlow(ctx, x + 34, y + 92, 34, 30, night);
    windowGlow(ctx, x + w - 68, y + 92, 34, 30, night);
    for (const wx of [x + 34, x + w - 68]) {
      ctx.fillStyle = '#96693F'; rr(ctx, wx - 4, y + 124, 42, 10, 3); ctx.fill();
      ctx.strokeStyle = '#6B4A34'; ctx.lineWidth = 1.6; rr(ctx, wx - 4, y + 124, 42, 10, 3); ctx.stroke();
      for (let i = 0; i < 3; i++) flowerShape(ctx, wx + 4 + i * 13, y + 122, 4.6, 5, ['#F6A8C8', '#FFF3B8', '#F09CB8'][i], '#F4C430');
    }
    // 门牌花环
    flowerShape(ctx, x + w / 2 - 32, y + h - 52, 6, 6, upgraded ? '#F6A8C8' : '#FFF3B8', '#F4C430');
  }
  /* 杂货店（6×4） */
  function drawShopB(ctx, tx, ty, night, open, t) {
    const x = tx * T, y = ty * T, w = 6 * T, h = 4 * T;
    shadow(ctx, x + w / 2, y + h - 6, w * 0.46, 12, 0.22);
    ctx.fillStyle = '#F6E7CE'; rr(ctx, x + 10, y + 56, w - 20, h - 68, 8); ctx.fill();
    // 平顶 + 招牌
    ctx.fillStyle = '#8FCBB4'; rr(ctx, x + 2, y + 20, w - 4, 44, 10); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(ctx, x + 8, y + 24, w - 16, 12, 6); ctx.fill();
    ctx.fillStyle = '#FFFDF6'; rr(ctx, x + w / 2 - 66, y + 30, 132, 30, 8); ctx.fill();
    ctx.strokeStyle = '#6B4A34'; ctx.lineWidth = 2.5; rr(ctx, x + w / 2 - 66, y + 30, 132, 30, 8); ctx.stroke();
    ctx.fillStyle = '#8A6248'; ctx.font = 'bold 20px "Kaiti SC","KaiTi",serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('铃兰杂货店', x + w / 2, y + 46);
    // 条纹遮阳篷
    ctx.save(); ctx.beginPath(); ctx.rect(x + 16, y + 64, w - 32, 26); ctx.clip();
    for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#F09CB8' : '#FFFDF6'; ctx.fillRect(x + 16 + i * (w - 32) / 12, y + 64, (w - 32) / 12 + 1, 26); }
    ctx.restore();
    ctx.beginPath();
    for (let i = 0; i < 6; i++) ctx.arc(x + 16 + (i + 0.5) * (w - 32) / 6, y + 90, (w - 32) / 12, 0, Math.PI);
    ctx.fillStyle = '#E27A9E'; ctx.fill();
    // 门 & 橱窗
    ctx.fillStyle = '#96693F'; rr(ctx, x + w / 2 - 22, y + h - 58, 44, 46, 8); ctx.fill();
    ctx.strokeStyle = '#6B4A34'; ctx.lineWidth = 2.5; rr(ctx, x + w / 2 - 22, y + h - 58, 44, 46, 8); ctx.stroke();
    windowGlow(ctx, x + 28, y + h - 56, 52, 36, night || open);
    windowGlow(ctx, x + w - 80, y + h - 56, 52, 36, night || open);
    // 营业木牌
    ctx.fillStyle = '#FBEFD8'; rr(ctx, x + w / 2 + 30, y + h - 42, 46, 26, 6); ctx.fill();
    ctx.strokeStyle = '#8A6248'; ctx.lineWidth = 2; rr(ctx, x + w / 2 + 30, y + h - 42, 46, 26, 6); ctx.stroke();
    ctx.fillStyle = open ? '#679B45' : '#B06A5A'; ctx.font = 'bold 14px "PingFang SC",sans-serif';
    ctx.fillText(open ? '营业中' : '休息中', x + w / 2 + 53, y + h - 29);
  }
  /* 花摊（3×2） */
  function drawStand(ctx, tx, ty, night, t) {
    const x = tx * T, y = ty * T, w = 3 * T, h = 2 * T;
    shadow(ctx, x + w / 2, y + h - 4, w * 0.4, 9, 0.2);
    ctx.fillStyle = '#B4885C'; rr(ctx, x + 8, y + h - 46, w - 16, 38, 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x + 8, y + h - 46, w - 16, 7);
    // 篷
    ctx.save(); ctx.beginPath(); ctx.rect(x, y + 8, w, 26); ctx.clip();
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#F5B8CF' : '#FFFDF6'; ctx.fillRect(x + i * w / 8, y + 8, w / 8 + 1, 26); }
    ctx.restore();
    ctx.strokeStyle = '#8A6248'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 10, y + 34); ctx.lineTo(x + 10, y + h - 10); ctx.moveTo(x + w - 10, y + 34); ctx.lineTo(x + w - 10, y + h - 10); ctx.stroke();
    // 花盆
    const cols = ['#F6A8C8', '#FFD966', '#A8C8F0', '#F09CB8', '#FFFFFF'];
    for (let i = 0; i < 5; i++) {
      const fx = x + 24 + i * (w - 48) / 4, fy = y + h - 52;
      ctx.fillStyle = '#C4674E'; rr(ctx, fx - 7, fy, 14, 10, 3); ctx.fill();
      flowerShape(ctx, fx, fy - 6 + Math.sin(t * 2 + i) * 1.2, 6.5, 5, cols[i], '#F4C430');
    }
  }
  /* 小屋（4×3, 色调可变） */
  function drawSmallHouse(ctx, tx, ty, night, roofCol, wallCol) {
    const x = tx * T, y = ty * T, w = 4 * T, h = 3 * T;
    shadow(ctx, x + w / 2, y + h - 6, w * 0.44, 10, 0.2);
    ctx.fillStyle = wallCol || '#F0E4D0'; rr(ctx, x + 10, y + 48, w - 20, h - 58, 7); ctx.fill();
    ctx.fillStyle = roofCol;
    ctx.beginPath(); ctx.moveTo(x + 2, y + 56); ctx.lineTo(x + w / 2, y + 2); ctx.lineTo(x + w - 2, y + 56); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = shade(roofCol, 0.72); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 2, y + 56); ctx.lineTo(x + w / 2, y + 2); ctx.lineTo(x + w - 2, y + 56); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.beginPath(); ctx.moveTo(x + 12, y + 52); ctx.lineTo(x + w / 2, y + 8); ctx.lineTo(x + w / 2 + 10, y + 13); ctx.lineTo(x + 24, y + 52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#96693F'; rr(ctx, x + w / 2 - 16, y + h - 48, 32, 38, 7); ctx.fill();
    ctx.strokeStyle = '#6B4A34'; ctx.lineWidth = 2; rr(ctx, x + w / 2 - 16, y + h - 48, 32, 38, 7); ctx.stroke();
    windowGlow(ctx, x + 22, y + h - 46, 26, 24, night);
    windowGlow(ctx, x + w - 48, y + h - 46, 26, 24, night);
  }
  /* 出货箱 */
  function drawBin(ctx, tx, ty, t, hasItems) {
    const x = tx * T + T / 2, y = ty * T + T - 8;
    shadow(ctx, x, y + 4, 22, 7);
    ctx.fillStyle = '#96693F'; rr(ctx, x - 22, y - 30, 44, 32, 6); ctx.fill();
    ctx.fillStyle = '#B4885C'; rr(ctx, x - 24, y - 36, 48, 12, 5); ctx.fill();
    ctx.strokeStyle = '#6B4A34'; ctx.lineWidth = 2.5;
    rr(ctx, x - 22, y - 30, 44, 32, 6); ctx.stroke(); rr(ctx, x - 24, y - 36, 48, 12, 5); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(x - 20, y - 26, 8, 24);
    ctx.fillStyle = '#FBEFD8'; ctx.font = 'bold 13px "PingFang SC",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('出货', x, y - 31);
    if (hasItems) { const tw = 0.5 + 0.5 * Math.sin(t * 3); ctx.globalAlpha = tw; ctx.fillStyle = '#FFE9A8'; star(ctx, x + 18, y - 40, 4); ctx.globalAlpha = 1; }
  }
  /* 路灯 */
  function drawLamp(ctx, tx, ty, night, t) {
    const x = tx * T + T / 2, y = ty * T + T - 6;
    shadow(ctx, x, y + 2, 9, 3.4);
    ctx.strokeStyle = '#6B5548'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 52); ctx.stroke();
    ctx.fillStyle = '#6B5548'; rr(ctx, x - 9, y - 66, 18, 18, 5); ctx.fill();
    ctx.fillStyle = night ? '#FFE9A8' : '#D8E4EC'; rr(ctx, x - 6, y - 63, 12, 12, 3); ctx.fill();
    if (night) {
      const g = ctx.createRadialGradient(x, y - 57, 2, x, y - 57, 26);
      g.addColorStop(0, 'rgba(255,230,150,.5)'); g.addColorStop(1, 'rgba(255,230,150,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 26, y - 83, 52, 52);
    }
    ctx.fillStyle = '#8A9868'; // 底部草
    ell(ctx, x - 6, y, 5, 2.5, 'rgba(110,140,80,.6)'); ell(ctx, x + 6, y, 5, 2.5, 'rgba(110,140,80,.6)');
  }
  /* 喷泉（2×2） */
  function drawFountain(ctx, tx, ty, t) {
    const x = tx * T + T, y = ty * T + T;
    shadow(ctx, x, y + T * 0.8, T * 0.95, 12, 0.15);
    ctx.fillStyle = '#C9BBA4'; ell(ctx, x, y + 10, T * 0.95, T * 0.6, '#C9BBA4');
    ctx.fillStyle = '#8FC3E0'; ell(ctx, x, y + 8, T * 0.78, T * 0.46, '#8FC3E0');
    ctx.fillStyle = '#B5A890'; ell(ctx, x, y - 8, 14, 8, '#B5A890');
    ctx.fillStyle = '#A89878'; ctx.fillRect(x - 7, y - 30, 14, 24);
    ell(ctx, x, y - 32, 11, 6, '#C0B296');
    // 水柱与涟漪
    ctx.strokeStyle = 'rgba(220,242,255,.85)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const p = (t * 0.9 + i / 5) % 1, a = -Math.PI / 2 + (i - 2) * 0.3;
      ctx.globalAlpha = 1 - p;
      ctx.beginPath(); ctx.moveTo(x, y - 34);
      ctx.quadraticCurveTo(x + Math.cos(a) * 18, y - 40 - p * 8, x + Math.cos(a) * 26 * (0.5 + p), y - 34 + p * 34);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const rp = (t * 0.8) % 1;
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - rp)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y + 8, T * 0.3 + rp * T * 0.4, (T * 0.3 + rp * T * 0.4) * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
  }
  /* 栅栏 */
  function drawFence(ctx, tx, ty) {
    const x = tx * T, y = ty * T + T - 14;
    ctx.strokeStyle = '#A87B4F'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 4, y - 8); ctx.lineTo(x + T - 4, y - 8); ctx.stroke();
    ctx.fillStyle = '#96693F';
    rr(ctx, x + 8, y - 22, 8, 26, 3); ctx.fill();
    rr(ctx, x + T - 16, y - 22, 8, 26, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(x + 9, y - 21, 2.5, 22);
  }

  /* ==========================================================
     Q 版角色（64 基准，脚底锚点）
     dir: 0下 1左 2右 3上
     ========================================================== */
  function drawChibi(ctx, o) {
    const { x, y } = o;
    const dir = o.dir | 0, ph = o.phase || 0, moving = o.moving;
    const sk = o.skin;
    const bob = moving ? Math.abs(Math.sin(ph)) * 2.4 : Math.sin((o.t || 0) * 2) * 0.8;
    const legSw = moving ? Math.sin(ph) * 6 : 0;
    shadow(ctx, x, y + 2, 15, 5.4, 0.22);
    ctx.save(); ctx.translate(x, y - bob);
    const side = dir === 1 || dir === 2;
    if (dir === 1) { ctx.scale(-1, 1); }
    /* —— 腿 —— */
    ctx.fillStyle = '#FBE8D8';
    rr(ctx, -8 + (side ? 2 : 0), -12 + Math.max(0, legSw * 0.5), 6.5, 13 - Math.max(0, legSw * 0.5), 3); ctx.fill();
    rr(ctx, 1.5 + (side ? 2 : 0), -12 + Math.max(0, -legSw * 0.5), 6.5, 13 - Math.max(0, -legSw * 0.5), 3); ctx.fill();
    ctx.fillStyle = '#8A5A3C';
    rr(ctx, -8.5 + (side ? 2 : 0), -4 + Math.max(0, legSw * 0.5), 7.5, 5, 2); ctx.fill();
    rr(ctx, 1 + (side ? 2 : 0), -4 + Math.max(0, -legSw * 0.5), 7.5, 5, 2); ctx.fill();
    /* —— 裙子 —— */
    ctx.fillStyle = sk.dress;
    ctx.beginPath();
    ctx.moveTo(-8, -30); ctx.quadraticCurveTo(-14, -14, -12, -9);
    ctx.quadraticCurveTo(0, -5, 12, -9); ctx.quadraticCurveTo(14, -14, 8, -30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    ctx.beginPath(); ctx.moveTo(-7, -28); ctx.quadraticCurveTo(-11, -14, -10, -10); ctx.lineTo(-6, -10); ctx.quadraticCurveTo(-8, -18, -5, -28); ctx.closePath(); ctx.fill();
    // 围裙/装饰
    ctx.fillStyle = sk.accent;
    ctx.beginPath(); ctx.moveTo(-5, -26); ctx.quadraticCurveTo(-7, -12, -6, -10); ctx.quadraticCurveTo(0, -7.5, 6, -10); ctx.quadraticCurveTo(7, -12, 5, -26); ctx.closePath(); ctx.fill();
    /* —— 手臂 —— */
    ctx.fillStyle = '#FBE8D8';
    const armSw = moving ? Math.sin(ph + Math.PI) * 4 : 0;
    if (!o.tool) {
      rr(ctx, -13, -29 + armSw * 0.4, 5, 13, 2.5); ctx.fill();
      rr(ctx, 8, -29 - armSw * 0.4, 5, 13, 2.5); ctx.fill();
    }
    /* —— 头 —— */
    const hy = -44;
    // 后发
    drawHairBack(ctx, sk, hy, o.t || 0, moving ? ph : 0);
    // 脸
    ell(ctx, 0, hy, 14.5, 13.5, '#FDEFE2');
    if (dir !== 3) {
      // 眼睛
      const ex = side ? 5 : 5.5, exl = side ? -1 : -5.5;
      if (o.blink) {
        ctx.strokeStyle = '#6B4A3C'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(exl - 2.4, hy + 2); ctx.quadraticCurveTo(exl, hy + 3.4, exl + 2.4, hy + 2); ctx.stroke();
        if (!side) { ctx.beginPath(); ctx.moveTo(ex - 2.4, hy + 2); ctx.quadraticCurveTo(ex, hy + 3.4, ex + 2.4, hy + 2); ctx.stroke(); }
      } else {
        const eyeCol = sk.eye || '#5A7C9E';
        const drawEye = (cx) => {
          ell(ctx, cx, hy + 2, 2.8, 3.6, eyeCol);
          ell(ctx, cx, hy + 3.2, 2.1, 2.2, shade(eyeCol, 0.65));
          ell(ctx, cx - 0.9, hy + 0.8, 1.05, 1.3, '#FFFFFF');
          ell(ctx, cx + 1, hy + 3.4, 0.55, 0.6, 'rgba(255,255,255,.85)');
        };
        drawEye(ex); if (!side) drawEye(exl);
      }
      // 腮红 & 嘴
      ell(ctx, side ? 8.5 : 9, hy + 6, 2.6, 1.6, 'rgba(246,168,200,.55)');
      if (!side) ell(ctx, -9, hy + 6, 2.6, 1.6, 'rgba(246,168,200,.55)');
      ctx.strokeStyle = '#C67862'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
      ctx.beginPath();
      const mx = side ? 3.5 : 0;
      ctx.moveTo(mx - 1.8, hy + 7.6); ctx.quadraticCurveTo(mx, hy + 9, mx + 1.8, hy + 7.6); ctx.stroke();
    }
    // 前发
    drawHairFront(ctx, sk, hy, dir, o.t || 0);
    // 草帽（玩家）
    if (sk.hat) {
      ctx.fillStyle = '#EDD9A0';
      ell(ctx, 0, hy - 9, 18, 6.5, '#EDD9A0');
      ell(ctx, 0, hy - 12, 10.5, 6.5, '#F4E4B4');
      ctx.strokeStyle = '#E27A9E'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-10, hy - 10.5); ctx.quadraticCurveTo(0, hy - 7.5, 10, hy - 10.5); ctx.stroke();
    }
    /* —— 工具挥舞 —— */
    if (o.tool && o.toolT !== undefined) {
      const p = o.toolT; // 0→1
      const ang = -1.9 + p * 2.7;
      ctx.save(); ctx.translate(6, -26); ctx.rotate(ang);
      ctx.fillStyle = '#FBE8D8'; rr(ctx, -2.5, -3, 5, 12, 2.5); ctx.fill(); // 手臂
      drawToolSprite(ctx, o.tool);
      ctx.restore();
    }
    ctx.restore();
  }
  function drawHairBack(ctx, sk, hy, t, ph) {
    const c = sk.hair, c2 = shade(sk.hair, 0.86);
    const sw = Math.sin(t * 2) * 1.2 + Math.sin(ph) * 1.5;
    ctx.fillStyle = c2;
    if (sk.hairStyle === 'long' || sk.hairStyle === 'player') {
      ctx.beginPath();
      ctx.moveTo(-14, hy - 4);
      ctx.quadraticCurveTo(-18, hy + 14, -13 + sw, hy + 26);
      ctx.quadraticCurveTo(0, hy + 30, 13 + sw, hy + 26);
      ctx.quadraticCurveTo(18, hy + 14, 14, hy - 4);
      ctx.closePath(); ctx.fill();
    } else if (sk.hairStyle === 'twintail') {
      ell(ctx, -16, hy + 8 + sw, 5.5, 13, c2); ell(ctx, 16, hy + 8 - sw, 5.5, 13, c2);
      ell(ctx, -16, hy - 2, 4, 4, sk.accent); ell(ctx, 16, hy - 2, 4, 4, sk.accent);
    } else if (sk.hairStyle === 'ponytail') {
      ctx.save(); ctx.translate(0, hy - 10); ctx.rotate(sw * 0.08);
      ell(ctx, 0, -2, 5, 5, c); ell(ctx, 2 + sw * 0.4, 12, 5.5, 14, c2); ctx.restore();
    }
    ell(ctx, 0, hy - 2, 15.5, 14, c);
  }
  function drawHairFront(ctx, sk, hy, dir, t) {
    const c = sk.hair, hi = shade(sk.hair, 1.14);
    if (dir === 3) { // 背面：整头
      ell(ctx, 0, hy - 1, 15, 14, c);
      ctx.fillStyle = hi; ctx.beginPath(); ctx.arc(0, hy - 4, 12, -2.6, -0.5); ctx.lineWidth = 3; ctx.strokeStyle = hi; ctx.stroke();
      return;
    }
    // 刘海
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(-15, hy + 1);
    ctx.quadraticCurveTo(-15, hy - 15, 0, hy - 15);
    ctx.quadraticCurveTo(15, hy - 15, 15, hy + 1);
    // 锯齿刘海
    for (let i = 3; i >= -3; i--) {
      ctx.quadraticCurveTo(i * 4.4 + 2.2, hy - (i % 2 ? 2 : 6), i * 4.4, hy - 4);
    }
    ctx.closePath(); ctx.fill();
    // 呆毛 / 高光
    ctx.strokeStyle = c; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    if (sk.hairStyle === 'bob') {
      ctx.beginPath(); ctx.moveTo(0, hy - 14); ctx.quadraticCurveTo(3 + Math.sin(t * 3) * 1.5, hy - 22, 7, hy - 19); ctx.stroke();
      ctx.fillStyle = c; // 鲍伯侧发
      ell(ctx, -13.5, hy + 6, 4, 7.5, c); ell(ctx, 13.5, hy + 6, 4, 7.5, c);
    }
    if (sk.hairStyle === 'long' || sk.hairStyle === 'player') {
      ctx.fillStyle = c; ell(ctx, -14, hy + 7, 3.6, 9, c); ell(ctx, 14, hy + 7, 3.6, 9, c);
    }
    ctx.strokeStyle = hi; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-8, hy - 11); ctx.quadraticCurveTo(-2, hy - 13.5, 5, hy - 12); ctx.stroke();
    // 发饰
    if (sk.hairpin) { ctx.fillStyle = '#F4C430'; star(ctx, 10, hy - 8, 3.4); }
  }
  function drawToolSprite(ctx, tool) {
    ctx.lineCap = 'round';
    if (tool === 'tool_hoe') {
      ctx.strokeStyle = '#A87B4F'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -20); ctx.stroke();
      ctx.fillStyle = '#8FA8B8'; rr(ctx, -1, -24, 12, 5, 2); ctx.fill();
    } else if (tool === 'tool_can') {
      ctx.fillStyle = '#7FB5D6'; rr(ctx, -5, -18, 13, 11, 4); ctx.fill();
      ctx.strokeStyle = '#5E97BC'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(8, -14); ctx.lineTo(15, -18); ctx.stroke();
      ell(ctx, 16, -18, 2.5, 2.5, '#5E97BC');
    } else if (tool === 'tool_axe') {
      ctx.strokeStyle = '#A87B4F'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -20); ctx.stroke();
      ctx.fillStyle = '#B8C4CC';
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.quadraticCurveTo(12, -22, 12, -12); ctx.quadraticCurveTo(5, -14, 0, -13); ctx.closePath(); ctx.fill();
    } else if (tool === 'tool_pick') {
      ctx.strokeStyle = '#A87B4F'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -20); ctx.stroke();
      ctx.strokeStyle = '#B8C4CC'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-9, -16); ctx.quadraticCurveTo(0, -26, 9, -16); ctx.stroke();
    } else if (tool === 'tool_scythe') {
      ctx.strokeStyle = '#A87B4F'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -18); ctx.stroke();
      ctx.strokeStyle = '#C8D4DC'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(0, -18); ctx.quadraticCurveTo(14, -20, 16, -8); ctx.stroke();
    } else if (tool === 'tool_rod') {
      ctx.strokeStyle = '#A87B4F'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(6, -24); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(6, -24); ctx.quadraticCurveTo(12, -16, 10, -6); ctx.stroke();
    } else if (tool === 'tool_sword_wood' || tool === 'tool_sword_iron') {
      const metal = tool === 'tool_sword_iron';
      ctx.strokeStyle = '#6B4A34'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -2); ctx.stroke();
      ctx.strokeStyle = '#8A6244'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-5.5, -3); ctx.lineTo(5.5, -3); ctx.stroke();
      ctx.strokeStyle = metal ? '#C8D4E0' : '#C89A66'; ctx.lineWidth = 4.6;
      ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(0, -26); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-1, -6); ctx.lineTo(-1, -24); ctx.stroke();
    }
  }

  /* ---------------- 星之祠 ---------------- */
  function drawShrine(ctx, sr, t, night) {
    const x = sr.tx * T, y = sr.ty * T, w = sr.w * T, h = sr.h * T;
    const cx = x + w / 2, base = y + h - 6;
    shadow(ctx, cx, base + 2, w * 0.46, 11, 0.2);
    // 石祠主体
    ctx.fillStyle = '#C4BEB0'; rr(ctx, cx - 40, base - 96, 80, 84, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; rr(ctx, cx - 36, base - 92, 14, 76, 5); ctx.fill();
    ctx.fillStyle = 'rgba(96,88,76,.25)'; ctx.fillRect(cx - 40, base - 26, 80, 14);
    ctx.fillStyle = '#7E786C'; rr(ctx, cx - 20, base - 62, 40, 44, 5); ctx.fill();      // 祠门
    ctx.fillStyle = 'rgba(20,18,26,.5)'; rr(ctx, cx - 13, base - 55, 26, 32, 4); ctx.fill();
    // 石屋顶
    ctx.fillStyle = '#DAD4C6';
    ctx.beginPath(); ctx.moveTo(cx - 52, base - 92); ctx.lineTo(cx, base - 126); ctx.lineTo(cx + 52, base - 92); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8E887C'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.3)';
    ctx.beginPath(); ctx.moveTo(cx - 40, base - 94); ctx.lineTo(cx - 2, base - 120); ctx.lineTo(cx + 8, base - 116); ctx.lineTo(cx - 28, base - 94); ctx.closePath(); ctx.fill();
    // 星星祈愿牌
    ctx.fillStyle = '#F4C430'; star(ctx, cx, base - 74, 7.5);
    ctx.fillStyle = 'rgba(255,255,255,.85)'; star(ctx, cx, base - 74, 3);
    // 鸟居（在祠前，更高大）
    ctx.strokeStyle = '#C4513E'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 12, base); ctx.lineTo(x + 12, base - 120); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w - 12, base); ctx.lineTo(x + w - 12, base - 120); ctx.stroke();
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(x - 8, base - 118); ctx.quadraticCurveTo(cx, base - 130, x + w + 8, base - 118); ctx.stroke();
    ctx.fillStyle = '#C4513E'; ctx.fillRect(x + 2, base - 102, w - 4, 7);
    ctx.fillStyle = 'rgba(255,255,255,.25)';
    ctx.beginPath(); ctx.moveTo(x - 8, base - 121); ctx.quadraticCurveTo(cx, base - 133, x + w + 8, base - 121); ctx.lineTo(x + w + 4, base - 118); ctx.quadraticCurveTo(cx, base - 129, x - 4, base - 118); ctx.closePath(); ctx.fill();
    // 注连绳与纸垂
    ctx.strokeStyle = '#E8D8A8'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(x + 16, base - 98); ctx.quadraticCurveTo(cx, base - 88, x + w - 16, base - 98); ctx.stroke();
    ctx.fillStyle = '#FFFDF6';
    for (let i = 0; i < 3; i++) {
      const zx = cx + (i - 1) * 26;
      ctx.fillRect(zx - 3.4, base - 92 + Math.sin(t * 2 + i) * 1.8, 6.8, 13);
    }
    // 石灯笼一对
    for (const lx of [x - 14, x + w + 14]) {
      shadow(ctx, lx, base + 2, 9, 3.4, 0.16);
      ctx.fillStyle = '#A8A296';
      ctx.fillRect(lx - 3.4, base - 26, 6.8, 26);
      rr(ctx, lx - 8, base - 40, 16, 15, 3); ctx.fill();
      ctx.beginPath(); ctx.moveTo(lx - 10, base - 40); ctx.lineTo(lx, base - 50); ctx.lineTo(lx + 10, base - 40); ctx.closePath(); ctx.fill();
      ctx.fillStyle = night ? '#FFE9A8' : '#D8D2C4'; ctx.fillRect(lx - 4, base - 37, 8, 9);
      if (night) {
        const g = ctx.createRadialGradient(lx, base - 33, 1, lx, base - 33, 20);
        g.addColorStop(0, 'rgba(255,214,140,.7)'); g.addColorStop(1, 'rgba(255,214,140,0)');
        ctx.fillStyle = g; ctx.fillRect(lx - 20, base - 53, 40, 40);
      }
    }
  }
  /* ---------------- 星见石 ---------------- */
  function drawStarStone(ctx, pos, t, night) {
    const x = pos.tx * T + T / 2, y = pos.ty * T + T - 4;
    shadow(ctx, x, y + 2, 20, 7, 0.22);
    ctx.fillStyle = '#9AA4C0';
    ctx.beginPath();
    ctx.moveTo(x - 16, y); ctx.quadraticCurveTo(x - 18, y - 40, x - 8, y - 58);
    ctx.quadraticCurveTo(x, y - 66, x + 8, y - 58);
    ctx.quadraticCurveTo(x + 18, y - 40, x + 16, y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(70,78,104,.55)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    ctx.beginPath(); ctx.moveTo(x - 10, y - 8); ctx.quadraticCurveTo(x - 13, y - 38, x - 5, y - 54); ctx.quadraticCurveTo(x - 2, y - 40, x - 6, y - 8); ctx.closePath(); ctx.fill();
    // 星刻印
    const glow = night ? 0.75 + 0.25 * Math.sin(t * 2.4) : 0.35;
    ctx.globalAlpha = glow;
    ctx.fillStyle = night ? '#9AE8E0' : '#E8F0FF';
    star(ctx, x, y - 36, 10);
    if (night) {
      const g = ctx.createRadialGradient(x, y - 36, 2, x, y - 36, 30);
      g.addColorStop(0, 'rgba(150,232,224,.5)'); g.addColorStop(1, 'rgba(150,232,224,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 30, y - 66, 60, 60);
    }
    ctx.globalAlpha = 1;
    ell(ctx, x - 14, y - 1, 5, 3, '#8E9AB4'); ell(ctx, x + 13, y, 6, 3.4, '#A8B2CC');
  }

  /* ---------------- 野生动物 ---------------- */
  const BIRD_COLS = ['#C88A5A', '#8AA8C8', '#D9B26A'];
  function drawAnimal(ctx, a, t) {
    ctx.save();
    ctx.globalAlpha = a.alpha;
    ctx.translate(a.x, a.y);
    if (a.dir === 1) ctx.scale(-1, 1);
    const hop = (a.state === 'hop' || a.state === 'flee') ? Math.abs(Math.sin(a.phase * 2)) * 5 : 0;
    switch (a.type) {
      case 'rabbit': {
        shadow(ctx, 0, 1, 9, 3.2, 0.16);
        const b = -hop;
        ell(ctx, 0, -6 + b, 9, 6.5, '#FDFAF4');
        ell(ctx, -7, -8 + b, 3, 2.6, '#FDFAF4');                       // 尾巴
        ell(ctx, 6, -10 + b, 5, 4.6, '#FDFAF4');                        // 头
        const nib = a.state === 'idle' ? Math.max(0, Math.sin(t * 5)) * 2 : 0;
        ctx.save(); ctx.translate(6, -10 + b + nib * 0.5);
        ctx.save(); ctx.rotate(-0.5 + Math.sin(t * 3) * 0.06);
        ell(ctx, 0, -7, 1.9, 5.5, '#FDFAF4'); ell(ctx, 0, -6.4, 1, 3.6, '#F5C8CE'); ctx.restore();
        ctx.save(); ctx.rotate(-0.1 + Math.sin(t * 3 + 1) * 0.06);
        ell(ctx, 1.5, -7, 1.9, 5.5, '#FDFAF4'); ell(ctx, 1.5, -6.4, 1, 3.6, '#F5C8CE'); ctx.restore();
        ell(ctx, 1.6, -0.4, 1.1, 1.3, '#4A3A34');
        ell(ctx, 3.8, 1.4, 1, 0.8, '#E8A0A8');
        ctx.restore();
        break;
      }
      case 'bird': {
        shadow(ctx, 0, 1, 6.5, 2.4, 0.15);
        const col = BIRD_COLS[(a.seedC || 0) % 3];
        const fly = a.state === 'flee' ? a.fleeT : 0;
        const yy = -5 - (fly ? Math.min(60, fly * 55) : 0);
        if (fly) { // 展翅
          const flap = Math.sin(a.phase * 24) * 0.9;
          ctx.fillStyle = shade(col, 0.85);
          ctx.beginPath(); ctx.ellipse(-2, yy - 2, 8, 3, -0.5 - flap * 0.5, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(-2, yy - 2, 8, 3, 0.5 + flap * 0.5, 0, Math.PI * 2); ctx.fill();
        }
        ell(ctx, 0, yy, 6, 4.8, col);
        ell(ctx, 4.5, yy - 3.4, 3.6, 3.2, col);
        ell(ctx, -1, yy - 1, 3.4, 2.2, 'rgba(255,255,255,.4)');
        ctx.fillStyle = '#F0A83C';
        ctx.beginPath(); ctx.moveTo(7.6, yy - 3.6); ctx.lineTo(10.5, yy - 2.8); ctx.lineTo(7.6, yy - 2); ctx.closePath(); ctx.fill();
        ell(ctx, 5.4, yy - 4.2, 1, 1.1, '#3A302A');
        ctx.strokeStyle = shade(col, 0.7); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-5, yy + 0.5); ctx.lineTo(-9, yy - 1.5); ctx.stroke();
        if (!fly) {
          ctx.strokeStyle = '#B08040'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(-1.5, yy + 4.5); ctx.lineTo(-1.5, yy + 6.5); ctx.moveTo(1.5, yy + 4.5); ctx.lineTo(1.5, yy + 6.5); ctx.stroke();
          if (a.state === 'idle' && Math.sin(t * 4 + a.phase) > 0.4) { // 啄食
            ell(ctx, 7, yy + 3, 1.4, 1, 'rgba(120,90,50,.4)');
          }
        }
        break;
      }
      case 'deer': {
        shadow(ctx, 0, 1, 13, 4.4, 0.18);
        const walk = a.state !== 'idle' ? Math.sin(a.phase * 3) * 3 : 0;
        ctx.strokeStyle = '#A87B54'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-8 + walk * 0.4, -8); ctx.lineTo(-8 + walk, 0); ctx.moveTo(-4 - walk * 0.4, -8); ctx.lineTo(-4 - walk, 0);
        ctx.moveTo(5 + walk * 0.4, -8); ctx.lineTo(5 + walk, 0); ctx.moveTo(9 - walk * 0.4, -8); ctx.lineTo(9 - walk, 0); ctx.stroke();
        ell(ctx, 0, -13, 12, 7.5, '#C89A6E');
        ctx.fillStyle = '#FDF6EC';
        for (const [sx, sy] of [[-4, -15], [2, -12], [-1, -17], [5, -15]]) ell(ctx, sx, sy, 1.2, 1.2, 'rgba(255,250,240,.85)');
        ell(ctx, -11.5, -12, 2.6, 2, '#FDF6EC');                        // 尾
        const graze = a.state === 'idle' && Math.sin(t * 1.6 + a.phase) > 0.3;
        const hx = 11, hy = graze ? -10 : -24;
        ctx.strokeStyle = '#C89A6E'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(9, -15); ctx.lineTo(hx, hy + 3); ctx.stroke();
        ell(ctx, hx + 1, hy, 5, 4, '#C89A6E');
        ell(ctx, hx + 4.4, hy + 0.6, 2.2, 1.7, '#B08258');
        ell(ctx, hx + 1, hy - 1.4, 1.1, 1.3, '#3A302A');
        ctx.save(); ctx.translate(hx - 1, hy - 3.4); ctx.rotate(-0.5); ell(ctx, 0, 0, 1.6, 3, '#C89A6E'); ell(ctx, 0, 0.4, 0.9, 1.8, '#E8C8A8'); ctx.restore();
        break;
      }
      case 'seagull': {
        shadow(ctx, 0, 1, 8, 2.8, 0.15);
        const fly = a.state === 'flee' ? a.fleeT : 0;
        const yy = -6 - (fly ? Math.min(80, fly * 70) : 0);
        if (fly) {
          const flap = Math.sin(a.phase * 18);
          ctx.strokeStyle = '#E8EDF2'; ctx.lineWidth = 4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-2, yy - 2);
          ctx.quadraticCurveTo(-10, yy - 8 - flap * 6, -18, yy - 2 - flap * 8); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-2, yy - 2);
          ctx.quadraticCurveTo(6, yy - 8 - flap * 6, 14, yy - 2 - flap * 8); ctx.stroke();
        }
        ell(ctx, 0, yy, 8, 5.5, '#FBFDFE');
        ell(ctx, -2, yy - 1, 5.5, 3.4, '#C8D4DC');
        ell(ctx, 6, yy - 4.4, 4, 3.6, '#FBFDFE');
        ctx.fillStyle = '#F0A83C';
        ctx.beginPath(); ctx.moveTo(9.4, yy - 4.8); ctx.lineTo(13.4, yy - 3.8); ctx.lineTo(9.4, yy - 2.8); ctx.closePath(); ctx.fill();
        ell(ctx, 7, yy - 5.2, 1.1, 1.2, '#3A302A');
        ctx.strokeStyle = shade('#C8D4DC', 0.8); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-7, yy + 1); ctx.lineTo(-11.5, yy - 1); ctx.stroke();
        if (!fly) {
          ctx.strokeStyle = '#E8A050'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(-2, yy + 5); ctx.lineTo(-2, yy + 7.5); ctx.moveTo(2, yy + 5); ctx.lineTo(2, yy + 7.5); ctx.stroke();
        }
        break;
      }
      case 'frog': {
        shadow(ctx, 0, 1, 7, 2.6, 0.16);
        const squash = hop ? 1 + hop * 0.05 : 1;
        ell(ctx, 0, -4 - hop, 7.5 / squash, 5.5 * squash, '#6FBF5A');
        ell(ctx, 0, -2.5 - hop, 5.5, 3, '#A8DF8A');
        ell(ctx, -3.4, -9.5 - hop, 2.4, 2.4, '#6FBF5A'); ell(ctx, 3.4, -9.5 - hop, 2.4, 2.4, '#6FBF5A');
        ell(ctx, -3.4, -9.8 - hop, 1.3, 1.4, '#FFF'); ell(ctx, 3.4, -9.8 - hop, 1.3, 1.4, '#FFF');
        ell(ctx, -3.2, -9.6 - hop, 0.7, 0.8, '#2A3A28'); ell(ctx, 3.6, -9.6 - hop, 0.7, 0.8, '#2A3A28');
        ctx.strokeStyle = '#5FA84A'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-5.5, -1 - hop); ctx.quadraticCurveTo(-8, 0, -7.5, 1); ctx.moveTo(5.5, -1 - hop); ctx.quadraticCurveTo(8, 0, 7.5, 1); ctx.stroke();
        break;
      }
      case 'squirrel': {
        shadow(ctx, 0, 1, 8, 2.8, 0.15);
        const dash = a.state === 'flee' || a.state === 'hop';
        // 大尾巴
        ctx.fillStyle = '#C87840';
        ctx.beginPath();
        ctx.moveTo(-5, -5);
        ctx.quadraticCurveTo(-14, -8 + Math.sin(t * 4) * 1.5, -12, -17);
        ctx.quadraticCurveTo(-10, -22, -5, -19);
        ctx.quadraticCurveTo(-9, -14, -3, -8);
        ctx.closePath(); ctx.fill();
        ell(ctx, -9.5, -16, 2.6, 3.4, '#E8A878');
        ell(ctx, 0, -5, 7 + (dash ? 1.5 : 0), 5, '#C87840');
        ell(ctx, 5.5, -8, 3.8, 3.4, '#C87840');
        ell(ctx, 2, -3.4, 3.6, 2.4, '#F0D0B0');
        ctx.save(); ctx.translate(4.5, -11.4); ctx.rotate(-0.2); ell(ctx, 0, 0, 1.5, 2.2, '#C87840'); ctx.restore();
        ell(ctx, 6.6, -8.6, 1, 1.1, '#3A2A22');
        ell(ctx, 8.6, -6.8, 0.9, 0.7, '#8A5030');
        break;
      }
    }
    ctx.restore();
  }

  /* ==========================================================
     魔物 & 地下城
     ========================================================== */
  function drawMonster(ctx, m, t) {
    // BOSS 跳劈：地面预警圈 + 落点标记
    if (m.boss && (m.telegraphT > 0 || m.jumpT > 0)) {
      const tgx = m.jumpT > 0 ? m.slamTX : m.x, tgy = m.jumpT > 0 ? m.slamTY : m.y;
      const pulse = m.telegraphT > 0 ? (0.5 + 0.5 * Math.sin(t * 24)) : 0.9;
      ctx.save();
      ctx.strokeStyle = `rgba(232,90,90,${0.5 + pulse * 0.4})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(tgx, tgy + 6, 62, 30, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = `rgba(232,90,90,${0.12 + pulse * 0.14})`;
      ctx.beginPath(); ctx.ellipse(tgx, tgy + 6, 62, 30, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(255,180,120,${pulse})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(tgx - 16, tgy + 6); ctx.lineTo(tgx + 16, tgy + 6);
      ctx.moveTo(tgx, tgy - 8); ctx.lineTo(tgx, tgy + 20); ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(m.x, m.y - (m.airH || 0));
    if (m.airH) shadow(ctx, 0, (m.airH || 0) + 2, 15 - m.airH * 0.08, 5, 0.2);
    if (m.dir === 1) ctx.scale(-1, 1);
    const flash = m.hitT > 0;
    const bob = Math.abs(Math.sin(m.phase * 1.6));
    switch (m.type) {
      case 'slime': case 'bigslime': {
        const s = m.type === 'bigslime' ? 1.9 : 1;
        const sq = 1 + bob * 0.14;
        shadow(ctx, 0, 2, 14 * s, 5 * s, 0.22);
        const body = flash ? '#EAFBE2' : '#7ACB62';
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.ellipse(0, -9 * s * (2 - sq) - bob * 6 * s, 14 * s * sq, 11 * s * (2 - sq), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.35)';
        ell(ctx, -5 * s, -14 * s - bob * 6 * s, 4.5 * s, 3 * s, 'rgba(255,255,255,.35)');
        const ey = -9 * s - bob * 6 * s;
        ell(ctx, -4 * s, ey, 1.7 * s, 2.2 * s, '#2E4A28');
        ell(ctx, 4 * s, ey, 1.7 * s, 2.2 * s, '#2E4A28');
        ctx.strokeStyle = '#2E4A28'; ctx.lineWidth = 1.6 * s; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-2 * s, ey + 5 * s); ctx.quadraticCurveTo(0, ey + 6.5 * s, 2 * s, ey + 5 * s); ctx.stroke();
        if (m.type === 'bigslime') { // 古代王冠
          ctx.fillStyle = '#F4C430';
          ctx.beginPath();
          ctx.moveTo(-9, -34 - bob * 11); ctx.lineTo(-9, -42 - bob * 11); ctx.lineTo(-4, -36 - bob * 11);
          ctx.lineTo(0, -44 - bob * 11); ctx.lineTo(4, -36 - bob * 11); ctx.lineTo(9, -42 - bob * 11); ctx.lineTo(9, -34 - bob * 11);
          ctx.closePath(); ctx.fill();
        }
        break;
      }
      case 'bat': {
        const fy = -26 - Math.sin(m.phase * 2) * 5;
        shadow(ctx, 0, 2, 8, 3, 0.14);
        const flap = Math.sin(m.phase * 10);
        ctx.fillStyle = flash ? '#EFE6F8' : '#6E5E88';
        ctx.beginPath(); ctx.moveTo(-3, fy);
        ctx.quadraticCurveTo(-16, fy - 6 - flap * 8, -22, fy + 2 - flap * 10);
        ctx.quadraticCurveTo(-14, fy + 5, -4, fy + 4); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(3, fy);
        ctx.quadraticCurveTo(16, fy - 6 - flap * 8, 22, fy + 2 - flap * 10);
        ctx.quadraticCurveTo(14, fy + 5, 4, fy + 4); ctx.closePath(); ctx.fill();
        ell(ctx, 0, fy, 8, 7, flash ? '#EFE6F8' : '#8A7A9E');
        ctx.fillStyle = flash ? '#EFE6F8' : '#8A7A9E';
        ctx.beginPath(); ctx.moveTo(-6, fy - 5); ctx.lineTo(-4, fy - 11); ctx.lineTo(-1, fy - 6); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(6, fy - 5); ctx.lineTo(4, fy - 11); ctx.lineTo(1, fy - 6); ctx.closePath(); ctx.fill();
        ell(ctx, -3, fy - 1, 1.4, 1.8, '#F8E060'); ell(ctx, 3, fy - 1, 1.4, 1.8, '#F8E060');
        ell(ctx, -3, fy - 0.6, 0.7, 0.9, '#2A2030'); ell(ctx, 3, fy - 0.6, 0.7, 0.9, '#2A2030');
        break;
      }
      case 'imp': {
        const fy = -6 - Math.sin(m.phase * 1.8) * 3;
        shadow(ctx, 0, 2, 10, 3.6, 0.18);
        ctx.strokeStyle = flash ? '#F2E8FA' : '#9A6EC8'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-8, fy + 2);
        ctx.quadraticCurveTo(-15, fy + 6, -14, fy - 4); ctx.stroke();
        ctx.fillStyle = flash ? '#F2E8FA' : '#9A6EC8';
        ctx.beginPath(); ctx.moveTo(-14, fy - 4); ctx.lineTo(-18, fy - 8); ctx.lineTo(-11, fy - 8); ctx.closePath(); ctx.fill();
        ell(ctx, 0, fy - 6, 10, 9.5, flash ? '#F2E8FA' : '#A87ED4');
        ell(ctx, 0, fy - 2.5, 6.5, 4.5, flash ? '#F2E8FA' : '#C8A8E8');
        // 角
        ctx.fillStyle = '#F0E8D8';
        ctx.beginPath(); ctx.moveTo(-7, fy - 13); ctx.lineTo(-10, fy - 20); ctx.lineTo(-4, fy - 15); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(7, fy - 13); ctx.lineTo(10, fy - 20); ctx.lineTo(4, fy - 15); ctx.closePath(); ctx.fill();
        ell(ctx, -3.6, fy - 8, 1.9, 2.4, '#F8E060'); ell(ctx, 3.6, fy - 8, 1.9, 2.4, '#F8E060');
        ell(ctx, -3.4, fy - 7.6, 1, 1.2, '#3A2050'); ell(ctx, 3.8, fy - 7.6, 1, 1.2, '#3A2050');
        ctx.strokeStyle = '#5A3A78'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-2.4, fy - 2.5); ctx.quadraticCurveTo(0, fy - 1, 2.4, fy - 2.5); ctx.stroke();
        break;
      }
    }
    // 血条（受击后短暂显示）
    if (m.hp < m.maxHp && m.hp > 0) {
      const w = m.boss ? 44 : 26, hh = m.boss ? -66 : -34;
      ctx.fillStyle = 'rgba(40,26,30,.55)'; rr(ctx, -w / 2, hh, w, 4.5, 2.5); ctx.fill();
      ctx.fillStyle = '#E86A6A'; rr(ctx, -w / 2 + 1, hh + 1, (w - 2) * Math.max(0, m.hp / m.maxHp), 2.5, 1.5); ctx.fill();
    }
    ctx.restore();
  }

  /* 斩击弧光（p: {x,y,ang,age,dur,sweep,iron}） */
  function drawSlash(ctx, s) {
    const k = s.age / s.dur;                     // 0→1
    if (k >= 1) return;
    const alpha = Math.sin((1 - k) * Math.PI) * 0.95;
    const reach = s.sweep ? 74 : 58;
    const span = s.sweep ? Math.PI * 1.15 : Math.PI * 0.72;
    const a0 = s.ang - span / 2 + span * k;      // 弧线随时间扫过
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.globalCompositeOperation = 'lighter';
    // 外层宽弧
    for (let layer = 0; layer < 2; layer++) {
      const w = layer === 0 ? (s.sweep ? 15 : 11) : (s.sweep ? 6 : 4);
      const rr2 = reach - layer * 6;
      const col = s.iron
        ? (layer === 0 ? `rgba(180,225,255,${alpha * 0.55})` : `rgba(255,255,255,${alpha})`)
        : (layer === 0 ? `rgba(255,240,190,${alpha * 0.5})` : `rgba(255,255,255,${alpha})`);
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 12; i++) {
        const a = a0 - span * 0.5 + (span * 0.5) * (i / 12);
        const px = Math.cos(a) * rr2, py = Math.sin(a) * rr2 * 0.62;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    // 前端亮点
    const tip = a0 - span * 0.0;
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ell(ctx, Math.cos(tip) * reach, Math.sin(tip) * reach * 0.62, 4, 4, `rgba(255,255,255,${alpha})`);
    ctx.restore();
  }

  /* 冲刺残影 */
  function drawAfterimage(ctx, a) {
    const al = a.life / a.max;
    ctx.save();
    ctx.globalAlpha = al * 0.4;
    ctx.translate(a.x, a.y);
    if (a.dir === 1) ctx.scale(-1, 1);
    ctx.fillStyle = a.iron ? '#A8D8F0' : '#F5B8C8';
    ell(ctx, 0, -22, 13, 20, ctx.fillStyle);
    ctx.restore();
  }

  /* 落地冲击波 */
  function drawShockwave(ctx, s) {
    const k = 1 - s.life / s.max;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(255,190,140,${(1 - k) * 0.8})`;
    ctx.lineWidth = 5 * (1 - k) + 1;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 20 + k * 80, (20 + k * 80) * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  /* 地下城地砖（kind: 0地面 1墙 2石柱） */
  const DGN_BANDS = [
    { floor: '#5E5348', floorHi: '#6B5F52', wall: '#3E3630', wallHi: '#5A4F44', glow: '#F0A860' },   // 1-4 褐岩
    { floor: '#4C5258', floorHi: '#585F66', wall: '#33383E', wallHi: '#4A5158', glow: '#8FD0FF' },   // 5-9 青岩
    { floor: '#4A4258', floorHi: '#575062', wall: '#322C40', wallHi: '#4A4258', glow: '#C89AF0' },   // 10+ 紫晶
  ];
  function dgnBand(floor) { return DGN_BANDS[Math.min(2, Math.floor((floor - 1) / 5))]; }
  function drawDungeonTile(ctx, tx, ty, kind, floor, t) {
    const B = dgnBand(floor), x = tx * T, y = ty * T;
    if (kind === 0) {
      ctx.fillStyle = (tx + ty) % 2 ? B.floor : B.floorHi;
      ctx.fillRect(x, y, T, T);
      ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.lineWidth = 1.4;
      ctx.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1);
      const v = hash(tx * 7, ty * 13);
      if (v < 0.12) { // 裂纹
        ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x + 14, y + 40); ctx.lineTo(x + 30, y + 30); ctx.lineTo(x + 36, y + 16); ctx.stroke();
      } else if (v > 0.9) { // 星髓碎屑
        const tw = 0.4 + 0.5 * Math.sin(t * 2.5 + tx * 3 + ty);
        ctx.globalAlpha = tw; ctx.fillStyle = B.glow;
        star(ctx, x + 16 + hash(tx, ty) * 32, y + 16 + hash(ty, tx) * 32, 2.6);
        ctx.globalAlpha = 1;
      }
    } else if (kind === 1) {
      ctx.fillStyle = B.wall; ctx.fillRect(x, y, T, T);
      ctx.fillStyle = B.wallHi;
      rr(ctx, x + 3, y + 4, T / 2 - 5, T / 2 - 7, 4); ctx.fill();
      rr(ctx, x + T / 2 + 2, y + 4, T / 2 - 5, T / 2 - 7, 4); ctx.fill();
      rr(ctx, x + T / 4, y + T / 2 + 2, T / 2, T / 2 - 7, 4); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x, y + T - 6, T, 6);
    } else {
      // 石柱立于地面
      ctx.fillStyle = (tx + ty) % 2 ? B.floor : B.floorHi;
      ctx.fillRect(x, y, T, T);
      shadow(ctx, x + T / 2, y + T - 8, 18, 6, 0.3);
      ctx.fillStyle = B.wallHi;
      rr(ctx, x + 14, y + 2, T - 28, T - 12, 6); ctx.fill();
      ctx.fillStyle = B.wall;
      rr(ctx, x + 14, y + T / 2, T - 28, T / 2 - 10, 5); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(x + 17, y + 5, 5, T - 20);
    }
  }
  function drawTorch(ctx, tx, ty, t) {
    const x = tx * T + T / 2, y = ty * T + T - 14;
    ctx.strokeStyle = '#6B4A34'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 18); ctx.stroke();
    const fl = Math.sin(t * 9 + tx * 3) * 2;
    ell(ctx, x, y - 24 + fl * 0.4, 6 + fl * 0.5, 9, '#F0A83C');
    ell(ctx, x, y - 26 + fl * 0.4, 3.4, 5.5, '#FBE3A0');
  }
  function drawLadderDown(ctx, l, t) {
    const x = l.tx * T, y = l.ty * T;
    ctx.fillStyle = 'rgba(10,8,14,.85)'; rr(ctx, x + 8, y + 10, T - 16, T - 20, 8); ctx.fill();
    ctx.strokeStyle = '#A87B4F'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 18, y + 14); ctx.lineTo(x + 18, y + T - 12); ctx.moveTo(x + T - 18, y + 14); ctx.lineTo(x + T - 18, y + T - 12); ctx.stroke();
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x + 18, y + 20 + i * 11); ctx.lineTo(x + T - 18, y + 20 + i * 11); ctx.stroke(); }
    const tw = 0.5 + 0.5 * Math.sin(t * 3);
    ctx.globalAlpha = tw * 0.8; ctx.fillStyle = '#BFE8FF'; star(ctx, x + T / 2, y + 4, 4); ctx.globalAlpha = 1;
  }
  function drawChest(ctx, c, t) {
    const x = c.tx * T + T / 2, y = c.ty * T + T - 14;
    shadow(ctx, x, y + 4, 16, 5.5, 0.3);
    ctx.fillStyle = '#96693F'; rr(ctx, x - 16, y - 20, 32, 22, 5); ctx.fill();
    ctx.fillStyle = c.opened ? '#6B4A34' : '#B4885C';
    rr(ctx, x - 17, y - (c.opened ? 34 : 27), 34, c.opened ? 12 : 10, 4); ctx.fill();
    ctx.strokeStyle = '#5A3E28'; ctx.lineWidth = 2;
    rr(ctx, x - 16, y - 20, 32, 22, 5); ctx.stroke();
    ctx.fillStyle = '#F4C430'; rr(ctx, x - 3.4, y - 14, 6.8, 9, 2); ctx.fill();
    if (!c.opened) {
      const tw = 0.5 + 0.5 * Math.sin(t * 3.2);
      ctx.globalAlpha = tw; ctx.fillStyle = '#FFE9A8'; star(ctx, x + 14, y - 30, 3.6); ctx.globalAlpha = 1;
    }
  }
  /* 遗迹之门（采石场北崖） */
  function drawDungeonDoor(ctx, d, t, night) {
    const x = d.tx * T + T / 2, y = (d.ty + 1) * T;
    ctx.fillStyle = '#3A3430';
    ctx.beginPath();
    ctx.moveTo(x - 26, y); ctx.lineTo(x - 26, y - 34);
    ctx.quadraticCurveTo(x, y - 58, x + 26, y - 34); ctx.lineTo(x + 26, y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8E8274'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 30, y); ctx.lineTo(x - 30, y - 36);
    ctx.quadraticCurveTo(x, y - 62, x + 30, y - 36); ctx.lineTo(x + 30, y); ctx.stroke();
    // 符文微光
    const tw = 0.45 + 0.4 * Math.sin(t * 1.8);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#9AE8E0';
    star(ctx, x, y - 40, 6);
    ctx.font = 'bold 9px serif'; ctx.textAlign = 'center'; ctx.fillText('✦ ✦', x, y - 22);
    ctx.globalAlpha = 1;
  }
  /* 菈菈的营地（篷车 + 篝火） */
  function drawCamp(ctx, cp, t, night) {
    const x = cp.tx * T, y = cp.ty * T, w = cp.w * T, h = cp.h * T;
    shadow(ctx, x + w * 0.38, y + h - 8, w * 0.34, 10, 0.2);
    // 车轮
    for (const wx of [x + 22, x + w * 0.62]) {
      ctx.fillStyle = '#6B4A34'; ell(ctx, wx, y + h - 14, 11, 11, '#6B4A34');
      ell(ctx, wx, y + h - 14, 5.5, 5.5, '#96693F');
    }
    // 车身
    ctx.fillStyle = '#8FCBA8'; rr(ctx, x + 6, y + h - 58, w * 0.72, 40, 8); ctx.fill();
    ctx.strokeStyle = '#5E9E78'; ctx.lineWidth = 2.5; rr(ctx, x + 6, y + h - 58, w * 0.72, 40, 8); ctx.stroke();
    // 篷顶
    ctx.fillStyle = '#F6EBD2';
    ctx.beginPath();
    ctx.moveTo(x, y + h - 54);
    ctx.quadraticCurveTo(x + w * 0.36, y + h - 96, x + w * 0.74, y + h - 54);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#C8A878'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(150,110,70,.35)'; ctx.lineWidth = 1.8;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 4 + i * w * 0.17, y + h - 55); ctx.quadraticCurveTo(x + 4 + i * w * 0.17, y + h - 74, x + w * 0.36, y + h - 92); ctx.stroke(); }
    // 叶之影徽记
    ell(ctx, x + w * 0.36, y + h - 40, 8, 10, '#5E9E78');
    ctx.strokeStyle = '#F6EBD2'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x + w * 0.36, y + h - 48); ctx.lineTo(x + w * 0.36, y + h - 32); ctx.stroke();
    // 货箱
    ctx.fillStyle = '#B4885C'; rr(ctx, x + w * 0.8, y + h - 34, 22, 18, 3); ctx.fill();
    ctx.strokeStyle = '#8A6244'; ctx.lineWidth = 2; rr(ctx, x + w * 0.8, y + h - 34, 22, 18, 3); ctx.stroke();
    // 篝火
    const fx = x + w * 0.86, fy = y + h - 4;
    ctx.strokeStyle = '#6B4A34'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(fx - 9, fy); ctx.lineTo(fx + 9, fy - 4); ctx.moveTo(fx - 9, fy - 4); ctx.lineTo(fx + 9, fy); ctx.stroke();
    const fl = Math.sin(t * 8) * 2.4;
    ell(ctx, fx, fy - 12 + fl * 0.4, 7 + fl * 0.6, 11, '#F0A83C');
    ell(ctx, fx, fy - 14 + fl * 0.4, 3.6, 6, '#FBE3A0');
  }

  /* ---------------- 小猫 汤圆 ---------------- */
  function drawCat(ctx, cat, t) {
    const { x, y } = cat;
    shadow(ctx, x, y + 1, 12, 4, 0.18);
    ctx.save(); ctx.translate(x, y);
    if (cat.dir === 1) ctx.scale(-1, 1);
    const bob = cat.state === 'walk' ? Math.abs(Math.sin(cat.phase || 0)) * 1.5 : 0;
    if (cat.state === 'sleep') {
      ell(ctx, 0, -6, 13, 8.5, '#FDF6EC');
      ell(ctx, 6, -9, 7, 6, '#FDF6EC');
      ctx.fillStyle = '#F0B47E'; ell(ctx, -4, -10, 4.5, 3, '#F0B47E');
      ctx.strokeStyle = '#C89A72'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(4, -9); ctx.quadraticCurveTo(6, -7.8, 8, -9); ctx.stroke();
      ctx.save(); ctx.translate(9, -18 - Math.sin(t * 1.5) * 2); ctx.font = 'bold 9px sans-serif'; ctx.fillStyle = 'rgba(120,100,140,.75)'; ctx.fillText('z', 0, 0); ctx.restore();
    } else {
      // 尾巴
      ctx.strokeStyle = '#F0B47E'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-10, -8);
      ctx.quadraticCurveTo(-17, -12 + Math.sin(t * 2.5) * 3, -15, -20 + Math.sin(t * 2.5) * 3); ctx.stroke();
      // 身体
      ell(ctx, 0, -7 - bob * 0.4, 11, 7.5, '#FDF6EC');
      ctx.fillStyle = '#F0B47E'; ell(ctx, -3, -11 - bob * 0.4, 5, 3.4, '#F0B47E');
      // 腿
      ctx.fillStyle = '#FDF6EC';
      const ls = cat.state === 'walk' ? Math.sin(cat.phase || 0) * 2.5 : 0;
      rr(ctx, -7 + ls, -4, 3.5, 5, 1.6); ctx.fill(); rr(ctx, 3 - ls, -4, 3.5, 5, 1.6); ctx.fill();
      // 头
      ell(ctx, 8, -13 - bob, 7.5, 6.8, '#FDF6EC');
      ctx.fillStyle = '#FDF6EC';
      ctx.beginPath(); ctx.moveTo(3, -18 - bob); ctx.lineTo(4.5, -24 - bob); ctx.lineTo(8, -19.5 - bob); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(13, -18 - bob); ctx.lineTo(12.5, -24 - bob); ctx.lineTo(9, -19.5 - bob); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#F0B47E';
      ctx.beginPath(); ctx.moveTo(4, -19 - bob); ctx.lineTo(4.8, -22.5 - bob); ctx.lineTo(7, -19.8 - bob); ctx.closePath(); ctx.fill();
      // 脸
      ell(ctx, 6, -13.5 - bob, 1.1, 1.7, '#5A4A3C'); ell(ctx, 11, -13.5 - bob, 1.1, 1.7, '#5A4A3C');
      ell(ctx, 8.5, -11 - bob, 1.3, 1, '#E89AA8');
      ctx.strokeStyle = 'rgba(90,74,60,.5)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(13, -11.5 - bob); ctx.lineTo(17, -12.5 - bob); ctx.moveTo(13, -10.5 - bob); ctx.lineTo(17, -10.5 - bob); ctx.stroke();
    }
    ctx.restore();
    if (cat.heartT > 0) {
      ctx.globalAlpha = Math.min(1, cat.heartT);
      ctx.fillStyle = '#F0708E';
      heartShape(ctx, x + 6, y - 32 - (1 - cat.heartT) * 14, 5);
      ctx.globalAlpha = 1;
    }
  }
  function heartShape(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.9);
    ctx.bezierCurveTo(x - r * 1.3, y, x - r * 0.7, y - r, x, y - r * 0.3);
    ctx.bezierCurveTo(x + r * 0.7, y - r, x + r * 1.3, y, x, y + r * 0.9);
    ctx.fill();
  }

  /* ==========================================================
     物品图标（DOM 用，缓存 dataURL）
     ========================================================== */
  const iconCache = {};
  const FISH_COL = {
    fish_carp: '#9AA5B0', fish_crawdad: '#C86A50', fish_sakura: '#F2A8C0', fish_sunperch: '#E8C050',
    fish_mooneel: '#7A88C8', fish_leafsal: '#D08A50', fish_goldkoi: '#F0B840', fish_snowcod: '#B8CCE0',
    fish_aurora: '#8FE0CC', fish_star: '#FFE080',
    fish_sardine: '#A8B8C8', fish_flounder: '#C8A878', fish_seabream: '#E86A5A', fish_lantern: '#7AC8E8',
  };
  function icon(id, size = 48) {
    const key = id + '_' + size;
    if (iconCache[key]) return iconCache[key];
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const ctx = cv.getContext('2d');
    ctx.save(); ctx.translate(size / 2, size / 2); ctx.scale(size / 48, size / 48);
    drawIcon(ctx, id);
    ctx.restore();
    const url = cv.toDataURL();
    iconCache[key] = url; return url;
  }
  function drawIcon(ctx, id) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const it = D.ITEMS[id];
    if (id.startsWith('tool_sword')) id = id.replace('tool_', '');
    /* 工具 */
    if (id === 'tool_hoe' || id === 'hoe') { toolIcon(ctx, 'hoe'); return; }
    if (id === 'tool_can' || id === 'can') { toolIcon(ctx, 'can'); return; }
    if (id === 'tool_axe' || id === 'axe') { toolIcon(ctx, 'axe'); return; }
    if (id === 'tool_pick' || id === 'pick') { toolIcon(ctx, 'pick'); return; }
    if (id === 'tool_scythe' || id === 'scythe') { toolIcon(ctx, 'scythe'); return; }
    if (id === 'tool_rod' || id === 'rod') { toolIcon(ctx, 'rod'); return; }
    if (id === 'house') {
      ctx.fillStyle = '#F0E0C8'; rr(ctx, -13, -2, 26, 16, 3); ctx.fill();
      ctx.fillStyle = '#E27A9E'; ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(0, -16); ctx.lineTo(17, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#96693F'; rr(ctx, -4, 3, 8, 11, 2); ctx.fill(); return;
    }
    /* 种子 */
    if (id.startsWith('seed_')) {
      const crop = D.CROPS[id.slice(5)];
      ctx.fillStyle = '#F6EBD2'; rr(ctx, -12, -15, 24, 30, 4); ctx.fill();
      ctx.strokeStyle = '#C8A878'; ctx.lineWidth = 1.8; rr(ctx, -12, -15, 24, 30, 4); ctx.stroke();
      ctx.fillStyle = '#E8D8B4'; ctx.beginPath(); ctx.moveTo(-12, -15); ctx.lineTo(0, -8); ctx.lineTo(12, -15); ctx.closePath(); ctx.fill();
      ell(ctx, 0, 3, 7.5, 7.5, crop ? crop.colors.fruit : '#B4885C');
      ctx.strokeStyle = '#679B45'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 3); ctx.quadraticCurveTo(3, -3, 6, -5); ctx.stroke();
      ell(ctx, 7, -6, 2.6, 1.7, '#8FBF6E');
      return;
    }
    /* 作物成品 */
    if (id.startsWith('crop_')) { cropIcon(ctx, id.slice(5)); return; }
    /* 鱼 */
    if (it && it.type === 'fish') {
      const c = FISH_COL[id] || '#9AB0C4';
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.ellipse(-2, 0, 13, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(17, -7); ctx.lineTo(17, 7); ctx.closePath(); ctx.fill();
      ell(ctx, -8, -2, 1.8, 1.8, '#2E3440'); ell(ctx, -8.6, -2.6, 0.7, 0.7, '#fff');
      ctx.fillStyle = 'rgba(255,255,255,.4)'; ell(ctx, -4, -4, 5, 2, 'rgba(255,255,255,.4)');
      ctx.strokeStyle = shade(c, 0.75); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-1, -7.5); ctx.quadraticCurveTo(2, -10, 5, -7); ctx.stroke();
      if (id === 'fish_star') { ctx.fillStyle = '#FFF6C0'; star(ctx, 2, 0, 4); }
      if (id === 'fish_aurora') { ctx.strokeStyle = 'rgba(200,255,240,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, 2); ctx.quadraticCurveTo(-2, 5, 6, 2); ctx.stroke(); }
      return;
    }
    /* 其它物品 */
    switch (id) {
      case 'wood':
        ctx.fillStyle = '#A87B4F'; rr(ctx, -14, -9, 28, 9, 4.5); ctx.fill(); rr(ctx, -14, 1, 28, 9, 4.5); ctx.fill();
        ell(ctx, -14, -4.5, 3.4, 4.5, '#D8B48C'); ell(ctx, -14, 5.5, 3.4, 4.5, '#D8B48C');
        ell(ctx, -14, -4.5, 1.6, 2.2, '#B4885C'); ell(ctx, -14, 5.5, 1.6, 2.2, '#B4885C'); break;
      case 'stone':
        ctx.fillStyle = '#9E9488';
        ctx.beginPath(); ctx.moveTo(-13, 9); ctx.quadraticCurveTo(-14, -6, -5, -10); ctx.quadraticCurveTo(4, -13, 10, -8); ctx.quadraticCurveTo(15, -2, 12, 9); ctx.closePath(); ctx.fill();
        ell(ctx, -4, -4, 4.5, 3, 'rgba(255,255,255,.35)'); break;
      case 'fiber':
        ctx.strokeStyle = '#8FA85A'; ctx.lineWidth = 2.6;
        for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 3, 13); ctx.quadraticCurveTo(i * 5, -2, i * 6, -12); ctx.stroke(); }
        ctx.strokeStyle = '#C8A050'; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.moveTo(-8, 5); ctx.lineTo(8, 5); ctx.stroke(); break;
      case 'copper': case 'silver': case 'gold': {
        ctx.fillStyle = '#9E9488';
        ctx.beginPath(); ctx.moveTo(-13, 9); ctx.quadraticCurveTo(-14, -6, -5, -10); ctx.quadraticCurveTo(4, -13, 10, -8); ctx.quadraticCurveTo(15, -2, 12, 9); ctx.closePath(); ctx.fill();
        const c = ORE_COL[id];
        ell(ctx, 2, -2, 5, 4.2, c); ell(ctx, -6, 3, 3.6, 3, c); ell(ctx, 6, 5, 3, 2.4, c);
        ell(ctx, 1, -3.4, 1.6, 1.2, 'rgba(255,255,255,.85)'); break;
      }
      case 'crystal':
        ctx.fillStyle = '#B08FE8';
        ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(9, -4); ctx.lineTo(6, 12); ctx.lineTo(-6, 12); ctx.lineTo(-9, -4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.45)';
        ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(-9, -4); ctx.lineTo(-2, 12); ctx.lineTo(-6, 12); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#FFF'; star(ctx, 5, -6, 3); break;
      case 'riceball':
        ctx.fillStyle = '#FDFDFB';
        ctx.beginPath(); ctx.moveTo(0, -13); ctx.quadraticCurveTo(12, -10, 13, 8); ctx.quadraticCurveTo(13, 12, 8, 12); ctx.lineTo(-8, 12); ctx.quadraticCurveTo(-13, 12, -13, 8); ctx.quadraticCurveTo(-12, -10, 0, -13); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#E0DDD2'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = '#3A4A3A'; rr(ctx, -5, 2, 10, 10, 2); ctx.fill();
        ell(ctx, -4, -6, 2, 2.6, 'rgba(200,196,180,.8)'); break;
      case 'honeycake':
        ctx.fillStyle = '#F4D8A8';
        ctx.beginPath(); ctx.moveTo(-13, 11); ctx.lineTo(-13, -1); ctx.lineTo(13, -8); ctx.lineTo(13, 11); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#E9B75A'; ctx.beginPath(); ctx.moveTo(-13, -1); ctx.lineTo(13, -8); ctx.lineTo(13, -4); ctx.lineTo(-13, 3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#F6E5C8'; ctx.beginPath(); ctx.moveTo(-13, 3); ctx.lineTo(13, -4); ctx.lineTo(13, 0); ctx.lineTo(-13, 7); ctx.closePath(); ctx.fill();
        ell(ctx, 4, -10, 3.4, 2.6, '#E85A6F'); ell(ctx, 3, -11, 1.1, 0.9, 'rgba(255,255,255,.8)'); break;
      case 'hairpin':
        ctx.strokeStyle = '#D4AF37'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-10, 12); ctx.lineTo(6, -4); ctx.stroke();
        ctx.fillStyle = '#F4C430'; star(ctx, 8, -7, 8);
        ctx.fillStyle = '#FFF'; star(ctx, 5, -10, 2.4); break;
      case 'sprinkler':
        ctx.fillStyle = '#5E7A8E'; rr(ctx, -5, -5, 10, 18, 3.5); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(ctx, -3.4, -3, 3, 14, 2); ctx.fill();
        ell(ctx, 0, -8, 9, 6, '#8FB2C6');
        ell(ctx, -2.5, -10, 2.6, 1.7, 'rgba(255,255,255,.75)');
        ctx.strokeStyle = '#4E90C0'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(-14, -16); ctx.moveTo(9, -12); ctx.lineTo(14, -16); ctx.moveTo(0, -15); ctx.lineTo(0, -20); ctx.stroke(); break;
      /* 采集物 */
      case 'dandelion': ell(ctx, 0, 2, 10, 10, 'rgba(255,255,255,.95)'); ell(ctx, -3, -1, 2.6, 2.6, '#FFF'); ctx.strokeStyle = '#7DA45A'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, 4); ctx.stroke(); break;
      case 'wildberry': berryIcon(ctx, '#E85A6F'); break;
      case 'sweetberry': berryIcon(ctx, '#8F5CC8'); break;
      case 'mint': for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(-0.7 + i * 0.7); ell(ctx, 0, -8, 5.5, 10, '#6FBF8A'); ctx.restore(); } break;
      case 'mushroom':
        ctx.fillStyle = '#F3E3C8'; rr(ctx, -5, -2, 10, 14, 4); ctx.fill();
        ell(ctx, 0, -5, 13, 8.5, '#D2543E');
        ell(ctx, -5, -8, 3, 2.2, '#FBEAE2'); ell(ctx, 5, -6, 2.4, 2, '#FBEAE2'); break;
      case 'chestnut':
        ell(ctx, 0, 2, 11, 10, '#8A5A34');
        ctx.fillStyle = '#5E3A20'; ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, 0); ctx.fill();
        ell(ctx, -3, 4, 2.4, 1.8, 'rgba(255,255,255,.5)'); break;
      case 'edelweiss': flowerShape(ctx, 0, 0, 12, 6, '#FFFFFF', '#F4C430'); break;
      case 'winterroot':
        ell(ctx, 0, 2, 8, 11, '#C89A66');
        ctx.strokeStyle = '#8BA88E'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-5, -14); ctx.moveTo(0, -8); ctx.lineTo(5, -13); ctx.stroke(); break;
      /* 海滩 / 森林 / 星见坡 特产 */
      case 'sakurashell':
        ctx.save(); ctx.rotate(0.25);
        ctx.fillStyle = '#F5B8C8';
        ctx.beginPath(); ctx.moveTo(0, 9); ctx.quadraticCurveTo(-14, 0, -10, -8); ctx.quadraticCurveTo(0, -14, 10, -8); ctx.quadraticCurveTo(14, 0, 0, 9); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.8;
        for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(0, 7); ctx.quadraticCurveTo(i * 6, -3, i * 7.5, -11); ctx.stroke(); }
        ctx.restore(); break;
      case 'starfishy':
        ctx.fillStyle = '#F0985A'; star(ctx, 0, 0, 14);
        ctx.fillStyle = '#F8C89A'; star(ctx, 0, 0, 7);
        ell(ctx, -3, -3, 1.4, 1.4, '#FFF'); break;
      case 'seaglass':
        ell(ctx, 0, 0, 10, 8.5, 'rgba(120,214,200,.95)');
        ell(ctx, -3, -3, 3.4, 2.4, 'rgba(255,255,255,.8)');
        ell(ctx, 3, 3, 1.7, 1.3, 'rgba(255,255,255,.5)'); break;
      case 'pinecone':
        ell(ctx, 0, 0, 8.5, 12, '#8A5A34');
        ctx.strokeStyle = 'rgba(60,38,20,.55)'; ctx.lineWidth = 2;
        for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-6.5, -4 + i * 5.5); ctx.quadraticCurveTo(0, -1 + i * 5.5, 6.5, -4 + i * 5.5); ctx.stroke(); }
        ell(ctx, -2.6, -8, 1.7, 1.3, 'rgba(255,244,222,.5)'); break;
      case 'moonshroom':
        ctx.fillStyle = '#E8ECF8'; rr(ctx, -4.5, -3, 9, 14, 4); ctx.fill();
        ell(ctx, 0, -6, 13, 8.5, '#AFC8F0');
        ell(ctx, -5, -8.5, 2.8, 2.2, '#E8F0FF'); ell(ctx, 5, -6.5, 2.2, 1.8, '#E8F0FF');
        ctx.fillStyle = 'rgba(200,220,255,.9)'; star(ctx, 9, -13, 3); break;
      case 'stardust':
        ctx.strokeStyle = '#8BA8C4'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(0, 14); ctx.quadraticCurveTo(-1, 6, 0, 0); ctx.stroke();
        flowerShape(ctx, 0, -4, 11.5, 6, '#D8E8FF', '#FFE9A8');
        ctx.fillStyle = '#FFF'; star(ctx, 0, -4, 4.6);
        ctx.fillStyle = 'rgba(255,255,255,.9)'; star(ctx, 9, -12, 2.4); break;
      /* 冒险装备 & 魔物素材 */
      case 'sword_wood': case 'sword_iron': {
        const metal = id === 'sword_iron';
        ctx.save(); ctx.rotate(-0.75);
        ctx.strokeStyle = metal ? '#C8D4E0' : '#C89A66'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(0, 7); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-1.2, -13); ctx.lineTo(-1.2, 5); ctx.stroke();
        ctx.strokeStyle = metal ? '#8A6244' : '#8A6244'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-7, 8); ctx.lineTo(7, 8); ctx.stroke();
        ctx.strokeStyle = '#6B4A34'; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.moveTo(0, 9); ctx.lineTo(0, 17); ctx.stroke();
        if (metal) { ctx.fillStyle = '#7AC8E8'; ell(ctx, 0, 8, 2.6, 2.6, '#7AC8E8'); }
        ctx.restore(); break;
      }
      case 'potion':
        ctx.fillStyle = 'rgba(232,106,138,.92)';
        ctx.beginPath(); ctx.arc(0, 3, 10, -0.9, Math.PI + 0.9); ctx.closePath(); ctx.fill();
        ell(ctx, 0, 3, 10, 9.4, 'rgba(232,106,138,.92)');
        ctx.fillStyle = 'rgba(255,255,255,.4)'; ell(ctx, -3.4, 0, 2.6, 3.6, 'rgba(255,255,255,.4)');
        ctx.fillStyle = '#C8D4DC'; rr(ctx, -3.4, -13, 6.8, 8, 2); ctx.fill();
        ctx.fillStyle = '#96693F'; rr(ctx, -4.2, -16, 8.4, 5, 2); ctx.fill(); break;
      case 'spellbook':
        ctx.fillStyle = '#5E6FA8'; rr(ctx, -12, -14, 24, 28, 3.4); ctx.fill();
        ctx.fillStyle = '#4A5788'; rr(ctx, -12, -14, 6, 28, 3.4); ctx.fill();
        ctx.strokeStyle = '#F4C430'; ctx.lineWidth = 1.8;
        rr(ctx, -9, -11, 18, 22, 2); ctx.stroke();
        ctx.fillStyle = '#FFE9A8'; star(ctx, 2, 0, 6.5); break;
      case 'slimegel':
        ell(ctx, 0, 2, 11, 9, 'rgba(122,203,98,.9)');
        ell(ctx, 0, 5, 8, 5, 'rgba(160,225,140,.9)');
        ell(ctx, -3.4, -2, 3, 2.2, 'rgba(255,255,255,.6)'); break;
      case 'batwing':
        ctx.fillStyle = '#6E5E88';
        ctx.beginPath(); ctx.moveTo(-12, 8);
        ctx.quadraticCurveTo(-14, -6, -2, -10);
        ctx.quadraticCurveTo(12, -12, 14, -2);
        ctx.quadraticCurveTo(6, -2, 4, 4);
        ctx.quadraticCurveTo(-2, 0, -4, 6);
        ctx.quadraticCurveTo(-8, 2, -12, 8); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#4E4064'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-2, -10); ctx.lineTo(-4, 6); ctx.moveTo(6, -11); ctx.lineTo(4, 4); ctx.stroke(); break;
      case 'imphorn':
        ctx.fillStyle = '#F0E8D8';
        ctx.beginPath(); ctx.moveTo(-8, 14); ctx.quadraticCurveTo(-12, -4, 2, -14);
        ctx.quadraticCurveTo(2, -2, 6, 12); ctx.quadraticCurveTo(-2, 16, -8, 14); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(140,110,90,.4)'; ctx.lineWidth = 1.6;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-8 + i, 8 - i * 6); ctx.quadraticCurveTo(0, 6 - i * 6, 5, 8 - i * 6); ctx.stroke(); } break;
      case 'magicgem':
        ctx.fillStyle = '#7A88E8';
        ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(10, -3); ctx.lineTo(6, 12); ctx.lineTo(-6, 12); ctx.lineTo(-10, -3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.45)';
        ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(-10, -3); ctx.lineTo(-2, 12); ctx.lineTo(-6, 12); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#D8E8FF'; star(ctx, 4, -4, 3.4); break;
      /* 魔物图鉴 */
      case 'mon_slime':
        ell(ctx, 0, 3, 13, 10.5, '#7ACB62');
        ell(ctx, -4.5, -1, 4, 2.8, 'rgba(255,255,255,.4)');
        ell(ctx, -4, 3, 1.7, 2.2, '#2E4A28'); ell(ctx, 4, 3, 1.7, 2.2, '#2E4A28'); break;
      case 'mon_bat':
        ell(ctx, 0, 0, 7.5, 6.6, '#8A7A9E');
        ctx.fillStyle = '#6E5E88';
        ctx.beginPath(); ctx.moveTo(-4, -1); ctx.quadraticCurveTo(-15, -8, -16, 2); ctx.quadraticCurveTo(-10, 4, -4, 3); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(4, -1); ctx.quadraticCurveTo(15, -8, 16, 2); ctx.quadraticCurveTo(10, 4, 4, 3); ctx.closePath(); ctx.fill();
        ell(ctx, -2.6, -1, 1.4, 1.8, '#F8E060'); ell(ctx, 2.6, -1, 1.4, 1.8, '#F8E060'); break;
      case 'mon_imp':
        ell(ctx, 0, 1, 10, 9.5, '#A87ED4');
        ctx.fillStyle = '#F0E8D8';
        ctx.beginPath(); ctx.moveTo(-7, -6); ctx.lineTo(-10, -14); ctx.lineTo(-3, -8); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(7, -6); ctx.lineTo(10, -14); ctx.lineTo(3, -8); ctx.closePath(); ctx.fill();
        ell(ctx, -3.4, 0, 1.9, 2.4, '#F8E060'); ell(ctx, 3.4, 0, 1.9, 2.4, '#F8E060'); break;
      case 'mon_bigslime':
        ell(ctx, 0, 4, 14, 11, '#7ACB62');
        ell(ctx, -4, 4, 1.7, 2.2, '#2E4A28'); ell(ctx, 4, 4, 1.7, 2.2, '#2E4A28');
        ctx.fillStyle = '#F4C430';
        ctx.beginPath();
        ctx.moveTo(-7, -8); ctx.lineTo(-7, -14); ctx.lineTo(-3, -9); ctx.lineTo(0, -16); ctx.lineTo(3, -9); ctx.lineTo(7, -14); ctx.lineTo(7, -8);
        ctx.closePath(); ctx.fill(); break;
      /* 动物图鉴图标 */
      case 'ani_rabbit':
        ell(ctx, 0, 4, 11, 8.5, '#FDFAF4');
        ctx.save(); ctx.rotate(-0.25); ell(ctx, -4, -9, 3, 9, '#FDFAF4'); ell(ctx, -4, -8, 1.6, 6, '#F5C8CE'); ctx.restore();
        ctx.save(); ctx.rotate(0.12); ell(ctx, 4, -9, 3, 9, '#FDFAF4'); ell(ctx, 4, -8, 1.6, 6, '#F5C8CE'); ctx.restore();
        ell(ctx, -3.4, 2.5, 1.5, 1.8, '#4A3A34'); ell(ctx, 3.4, 2.5, 1.5, 1.8, '#4A3A34');
        ell(ctx, 0, 5.5, 1.4, 1.1, '#E8A0A8'); break;
      case 'ani_bird':
        ell(ctx, -1, 2, 10, 8, '#C88A5A');
        ell(ctx, 6, -4, 5.5, 5, '#C88A5A');
        ell(ctx, -3, 0.5, 5.5, 3.6, 'rgba(255,255,255,.4)');
        ctx.fillStyle = '#F0A83C'; ctx.beginPath(); ctx.moveTo(10.5, -4.5); ctx.lineTo(15, -3.2); ctx.lineTo(10.5, -1.8); ctx.closePath(); ctx.fill();
        ell(ctx, 7.4, -5.4, 1.4, 1.5, '#3A302A'); break;
      case 'ani_deer':
        ell(ctx, 0, 4, 8, 7, '#C89A6E');
        ell(ctx, 0, -4, 6.5, 6, '#C89A6E');
        ctx.save(); ctx.translate(-4.5, -9); ctx.rotate(-0.5); ell(ctx, 0, 0, 2.2, 4.4, '#C89A6E'); ell(ctx, 0, 0.5, 1.2, 2.6, '#E8C8A8'); ctx.restore();
        ctx.save(); ctx.translate(4.5, -9); ctx.rotate(0.5); ell(ctx, 0, 0, 2.2, 4.4, '#C89A6E'); ell(ctx, 0, 0.5, 1.2, 2.6, '#E8C8A8'); ctx.restore();
        ell(ctx, -2.6, -4.5, 1.4, 1.7, '#3A302A'); ell(ctx, 2.6, -4.5, 1.4, 1.7, '#3A302A');
        ell(ctx, 0, -0.5, 1.9, 1.4, '#8A6244');
        ell(ctx, -3.4, 3, 1.1, 1.1, '#FDF6EC'); ell(ctx, 3.4, 4.5, 1.1, 1.1, '#FDF6EC'); break;
      case 'ani_seagull':
        ell(ctx, 0, 3, 11, 7.5, '#FBFDFE');
        ell(ctx, -3, 2, 7, 4.5, '#C8D4DC');
        ell(ctx, 7, -4, 5, 4.5, '#FBFDFE');
        ctx.fillStyle = '#F0A83C'; ctx.beginPath(); ctx.moveTo(11.4, -4.6); ctx.lineTo(16, -3.4); ctx.lineTo(11.4, -2.2); ctx.closePath(); ctx.fill();
        ell(ctx, 8.4, -5.2, 1.4, 1.5, '#3A302A'); break;
      case 'ani_frog':
        ell(ctx, 0, 2, 11, 8.5, '#6FBF5A');
        ell(ctx, 0, 4.5, 8, 4.5, '#A8DF8A');
        ell(ctx, -5, -6.5, 3.6, 3.6, '#6FBF5A'); ell(ctx, 5, -6.5, 3.6, 3.6, '#6FBF5A');
        ell(ctx, -5, -7, 2, 2.2, '#FFF'); ell(ctx, 5, -7, 2, 2.2, '#FFF');
        ell(ctx, -4.6, -6.8, 1.1, 1.2, '#2A3A28'); ell(ctx, 5.4, -6.8, 1.1, 1.2, '#2A3A28');
        ctx.strokeStyle = '#4E8E3E'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(-3, 3.5); ctx.quadraticCurveTo(0, 5.5, 3, 3.5); ctx.stroke(); break;
      case 'ani_squirrel':
        ctx.fillStyle = '#C87840';
        ctx.beginPath(); ctx.moveTo(-3, 8);
        ctx.quadraticCurveTo(-16, 4, -13, -8); ctx.quadraticCurveTo(-10, -15, -3, -11);
        ctx.quadraticCurveTo(-9, -4, -1, 3); ctx.closePath(); ctx.fill();
        ell(ctx, -10, -9, 3, 4.4, '#E8A878');
        ell(ctx, 3, 3, 8.5, 7, '#C87840');
        ell(ctx, 8, -3, 4.6, 4.2, '#C87840');
        ell(ctx, 5, 5.5, 4.4, 3, '#F0D0B0');
        ctx.save(); ctx.translate(6.5, -7.5); ctx.rotate(-0.2); ell(ctx, 0, 0, 1.9, 2.8, '#C87840'); ctx.restore();
        ell(ctx, 9.4, -3.8, 1.3, 1.4, '#3A2A22'); break;
      default:
        ell(ctx, 0, 0, 10, 10, '#C8B89A');
    }
  }
  function berryIcon(ctx, c) {
    ell(ctx, 0, 4, 11, 7, '#5FA348');
    ell(ctx, -6, -3, 5, 5, c); ell(ctx, 5, -2, 5, 5, c); ell(ctx, 0, 5, 5, 5, c);
    ell(ctx, -7.5, -4.5, 1.7, 1.7, 'rgba(255,255,255,.8)');
  }
  function cropIcon(ctx, cid) {
    const c = D.CROPS[cid]; if (!c) { ell(ctx, 0, 0, 10, 10, '#C8B89A'); return; }
    const F = c.colors.fruit, A = c.colors.accent, L = c.colors.leaf;
    switch (c.archetype) {
      case 'root':
        ell(ctx, 0, 3, 11, 9.5, F);
        ell(ctx, -3.5, 0, 3, 2.2, 'rgba(255,255,255,.55)');
        ctx.strokeStyle = L; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(-3, -13, -7, -14); ctx.moveTo(0, -6); ctx.quadraticCurveTo(3, -13, 7, -14); ctx.stroke();
        if (cid === 'turnip') { ctx.fillStyle = A; ctx.beginPath(); ctx.moveTo(-3, 10); ctx.quadraticCurveTo(0, 15, 3, 10); ctx.quadraticCurveTo(0, 12, -3, 10); ctx.fill(); }
        break;
      case 'bush':
        if (cid === 'strawberry') {
          ctx.fillStyle = F;
          ctx.beginPath(); ctx.moveTo(0, 13); ctx.quadraticCurveTo(-12, 4, -8, -6); ctx.quadraticCurveTo(0, -11, 8, -6); ctx.quadraticCurveTo(12, 4, 0, 13); ctx.closePath(); ctx.fill();
          ctx.fillStyle = L; ell(ctx, 0, -8, 7, 3.4, L);
          ctx.fillStyle = '#FCE6EA'; for (let i = 0; i < 6; i++) ell(ctx, -5 + (i % 3) * 5, -2 + (i / 3 | 0) * 6, 1, 1.4, '#FCE6EA');
          ell(ctx, -4, -4, 2, 1.4, 'rgba(255,255,255,.6)');
        } else { // blueberry
          ell(ctx, -5, -2, 6, 6, F); ell(ctx, 6, 0, 6, 6, F); ell(ctx, 0, 7, 6, 6, F);
          ell(ctx, -7, -4, 2, 2, A); ell(ctx, 4, -2, 2, 2, A);
          ctx.fillStyle = L; ell(ctx, 0, -9, 6, 3, L);
        }
        break;
      case 'vine':
        if (cid === 'tomato') {
          ell(ctx, 0, 1, 11.5, 10.5, F);
          ell(ctx, -4, -3, 3.4, 2.4, 'rgba(255,255,255,.5)');
          ctx.fillStyle = L;
          for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(0, -8); ctx.rotate(i * 1.257); ell(ctx, 0, -3, 2, 4.5, L); ctx.restore(); }
        } else { // eggplant
          ctx.save(); ctx.rotate(0.5);
          ctx.fillStyle = F; ctx.beginPath(); ctx.ellipse(0, 3, 8, 11.5, 0, 0, Math.PI * 2); ctx.fill();
          ell(ctx, -3, -1, 2.4, 4.5, 'rgba(255,255,255,.35)');
          ctx.fillStyle = L; ell(ctx, 0, -8, 5.5, 3.4, L);
          ctx.strokeStyle = L; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(0, -9); ctx.quadraticCurveTo(2, -14, 5, -15); ctx.stroke();
          ctx.restore();
        }
        break;
      case 'gourd':
        if (cid === 'melon') {
          ell(ctx, 0, 0, 13, 11.5, F);
          ctx.strokeStyle = A; ctx.lineWidth = 2.4;
          for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 7, -11); ctx.quadraticCurveTo(i * 8.5, 0, i * 7, 11); ctx.stroke(); }
          ell(ctx, -4, -5, 3, 2, 'rgba(255,255,255,.4)');
        } else { // pumpkin
          ell(ctx, 0, 1, 13, 10.5, F);
          ell(ctx, -6, 1, 4.5, 9.5, shade(F, 0.9)); ell(ctx, 6, 1, 4.5, 9.5, shade(F, 0.9));
          ctx.fillStyle = L; rr(ctx, -2, -13, 4, 6, 2); ctx.fill();
          ell(ctx, -5, -3, 2.6, 1.8, 'rgba(255,255,255,.4)');
        }
        break;
      case 'flower':
        ctx.strokeStyle = L; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(0, 14); ctx.quadraticCurveTo(-1, 6, 0, 0); ctx.stroke();
        ell(ctx, -4, 9, 4.5, 2.2, L);
        if (cid === 'tulip') {
          ctx.fillStyle = F;
          ctx.beginPath(); ctx.moveTo(-7, -2); ctx.quadraticCurveTo(-8, -12, -3, -13); ctx.quadraticCurveTo(0, -8, 0, -13); ctx.quadraticCurveTo(0, -8, 3, -13); ctx.quadraticCurveTo(8, -12, 7, -2); ctx.quadraticCurveTo(0, 4, -7, -2); ctx.closePath(); ctx.fill();
          ell(ctx, -3.4, -6, 1.7, 3.4, 'rgba(255,255,255,.4)');
        } else flowerShape(ctx, 0, -5, 10.5, cid === 'cosmos' ? 8 : 6, F, A);
        break;
      case 'tall': // sunflower
        ctx.strokeStyle = L; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, 15); ctx.lineTo(0, 2); ctx.stroke();
        flowerShape(ctx, 0, -4, 12.5, 10, F, A);
        break;
    }
  }
  function toolIcon(ctx, t) {
    ctx.save(); ctx.rotate(-0.65);
    if (t === 'hoe') {
      ctx.strokeStyle = '#A87B4F'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(0, -12); ctx.stroke();
      ctx.fillStyle = '#9FB4C4'; rr(ctx, -1, -17, 15, 6.5, 2.5); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.5)'; rr(ctx, 0, -16, 12, 2, 1); ctx.fill();
    } else if (t === 'can') {
      ctx.restore(); ctx.save();
      ctx.fillStyle = '#7FB5D6'; rr(ctx, -10, -6, 18, 15, 5); ctx.fill();
      ctx.strokeStyle = '#5E97BC'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(8, -1); ctx.lineTo(15, -8); ctx.stroke();
      ell(ctx, 15.5, -8.5, 3.4, 3.4, '#5E97BC');
      ctx.strokeStyle = '#6FA8CC'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(-1, -7, 7, Math.PI, 0); ctx.stroke();
      ell(ctx, -6, -2, 2.4, 1.7, 'rgba(255,255,255,.55)');
      ctx.fillStyle = '#A8D8F0'; for (let i = 0; i < 3; i++) ell(ctx, 17 + i * 1.4 - 2, -4 + i * 3.4, 1.2, 1.7, '#A8D8F0');
    } else if (t === 'axe') {
      ctx.strokeStyle = '#A87B4F'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(2, 16); ctx.lineTo(2, -10); ctx.stroke();
      ctx.fillStyle = '#B8C4CC';
      ctx.beginPath(); ctx.moveTo(2, -16); ctx.quadraticCurveTo(16, -15, 15, -2); ctx.quadraticCurveTo(8, -6, 2, -5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.moveTo(4, -14); ctx.quadraticCurveTo(12, -13, 12, -6); ctx.lineTo(10, -7); ctx.quadraticCurveTo(9, -12, 4, -12.5); ctx.closePath(); ctx.fill();
    } else if (t === 'pick') {
      ctx.strokeStyle = '#A87B4F'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(0, -10); ctx.stroke();
      ctx.strokeStyle = '#B8C4CC'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-12, -8); ctx.quadraticCurveTo(0, -19, 12, -8); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-9, -9); ctx.quadraticCurveTo(0, -16.5, 9, -9); ctx.stroke();
    } else if (t === 'scythe') {
      ctx.strokeStyle = '#A87B4F'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(-2, 16); ctx.lineTo(-2, -10); ctx.stroke();
      ctx.strokeStyle = '#C8D4DC'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-2, -10); ctx.quadraticCurveTo(12, -13, 15, -1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-1, -8.5); ctx.quadraticCurveTo(10, -11, 13, -2); ctx.stroke();
    } else if (t === 'rod') {
      ctx.strokeStyle = '#A87B4F'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(-8, 16); ctx.lineTo(8, -16); ctx.stroke();
      ctx.strokeStyle = 'rgba(120,150,180,.9)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(8, -16); ctx.quadraticCurveTo(14, -6, 12, 4); ctx.stroke();
      ell(ctx, 12, 6, 2.6, 2.6, '#E27A9E');
      ell(ctx, 11, 5, 0.9, 0.9, '#FFF');
    }
    ctx.restore();
  }

  /* ---------------- 对外 ---------------- */
  return {
    T, PAL, bakeGround, drawWater, drawTilled, drawCrop, drawSprinkler,
    drawTree, drawStump, drawRock, drawWeed, drawForage,
    drawHouse, drawShopB, drawStand, drawSmallHouse, drawBin, drawLamp, drawFountain, drawFence,
    drawShrine, drawStarStone, drawAnimal,
    drawMonster, drawDungeonTile, drawTorch, drawLadderDown, drawChest, drawDungeonDoor, drawCamp, dgnBand,
    drawSlash, drawAfterimage, drawShockwave,
    drawChibi, drawCat, heartShape, star, shadow, shade, ell, rr, flowerShape,
    icon, FISH_COL,
  };
})();
