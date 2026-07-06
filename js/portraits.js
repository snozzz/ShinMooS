/* ==========================================================
   星语谷物语 · 立绘系统
   NPC：优先加载 codex 生成的 PNG（assets/portraits/*.png），
        失败时回退到内置 SVG 立绘。
   玩家：参数化 SVG（支持发色自选）。
   ========================================================== */
const PORTRAITS = (() => {
  const pngOK = {};   // id -> true/false（探测结果）

  const CFG = {
    suzu:   { hair: '#E8965A', hairHi: '#F5B47E', eye: '#C8823C', dress: '#8FCBB4', accent: '#FFF6E8', style: 'bob',      acc: 'ahoge',   bg: ['#FFF6E0', '#FBE3C8'] },
    karin:  { hair: '#F5A8C8', hairHi: '#FBC9DE', eye: '#E27A9E', dress: '#FDF3F6', accent: '#F09CB8', style: 'twintail', acc: 'flower',  bg: ['#FFEEF5', '#FAD6E4'] },
    yukino: { hair: '#BCD3E8', hairHi: '#DCE9F5', eye: '#4E6FA8', dress: '#3E5C8A', accent: '#FFFFFF', style: 'long',     acc: 'fishclip',bg: ['#EAF3FB', '#CFE2F0'] },
    mahiru: { hair: '#F2CB68', hairHi: '#F8DE96', eye: '#C88A3C', dress: '#C98A5A', accent: '#FBE9A8', style: 'ponytail', acc: 'goggles', bg: ['#FFF4DC', '#F8E2B4'] },
    lala:   { hair: '#BFE3D0', hairHi: '#DDF2E6', eye: '#C8963C', dress: '#4E7E5A', accent: '#E8D8A8', style: 'long',     acc: 'elf',     bg: ['#E8F5EC', '#C2E0CC'] },
  };

  /* ---------------- SVG 立绘生成 ---------------- */
  function svg(cfg) {
    const { hair, hairHi, eye, dress, accent, style, acc } = cfg;
    const bg = cfg.bg || ['#FFF6E8', '#F8D8E4'];
    const uid = 'p' + Math.random().toString(36).slice(2, 7);
    const eyeDark = shade(eye, 0.6);
    let backHair = '', frontExtra = '', accSvg = '', hat = '';

    if (style === 'long' || style === 'player') {
      backHair = `<path d="M78 150 C60 195 62 250 74 292 L226 292 C238 250 240 195 222 150 C222 92 78 92 78 150 Z" fill="${shade(hair, 0.88)}"/>
        <path d="M84 160 C74 200 76 250 84 288" stroke="${hairHi}" stroke-width="7" fill="none" stroke-linecap="round" opacity=".5"/>
        <path d="M216 160 C226 200 224 250 216 288" stroke="${hairHi}" stroke-width="7" fill="none" stroke-linecap="round" opacity=".5"/>`;
    } else if (style === 'bob') {
      backHair = `<path d="M84 150 C74 180 80 208 96 218 L204 218 C220 208 226 180 216 150 C216 92 84 92 84 150 Z" fill="${shade(hair, 0.9)}"/>`;
    } else if (style === 'twintail') {
      backHair = `<path d="M86 148 C80 170 82 190 92 200 L208 200 C218 190 220 170 214 148 C214 94 86 94 86 148 Z" fill="${shade(hair, 0.9)}"/>
        <path d="M62 130 C34 160 30 230 52 274 C66 240 62 180 74 150 Z" fill="${hair}"/>
        <path d="M238 130 C266 160 270 230 248 274 C234 240 238 180 226 150 Z" fill="${hair}"/>
        <circle cx="70" cy="136" r="11" fill="${accent}"/><circle cx="230" cy="136" r="11" fill="${accent}"/>`;
    } else if (style === 'ponytail') {
      backHair = `<path d="M88 148 C82 168 84 186 94 196 L206 196 C216 186 218 168 212 148 C212 94 88 94 88 148 Z" fill="${shade(hair, 0.9)}"/>
        <path d="M188 84 C232 74 246 130 232 196 C220 232 200 240 196 216 C210 170 208 120 182 100 Z" fill="${hair}"/>
        <circle cx="196" cy="92" r="9" fill="${accent}"/>`;
    }
    if (acc === 'flower') accSvg = `<g transform="translate(104,104)">${flower(14, '#FFF', '#F4C430')}</g><g transform="translate(126,92) scale(.7)">${flower(14, '#F6A8C8', '#F4C430')}</g>`;
    if (acc === 'fishclip') accSvg = `<path d="M188 106 C198 98 210 98 216 106 C210 114 198 114 188 106 Z" fill="#5E97BC"/><circle cx="212" cy="104" r="2" fill="#fff"/>`;
    if (acc === 'goggles') accSvg = `<path d="M96 96 C120 74 180 74 204 96" stroke="#8A6248" stroke-width="10" fill="none"/><circle cx="118" cy="84" r="14" fill="#C8D8E0" stroke="#8A6248" stroke-width="5"/><circle cx="164" cy="80" r="14" fill="#C8D8E0" stroke="#8A6248" stroke-width="5"/><circle cx="114" cy="80" r="4" fill="#fff" opacity=".8"/>`;
    if (acc === 'ahoge') frontExtra = `<path d="M148 66 C150 46 168 40 176 46 C164 48 158 58 158 68 Z" fill="${hair}"/>`;
    if (acc === 'elf') accSvg = `
      <path d="M96 150 C78 142 62 128 56 112 C70 118 88 128 100 138 Z" fill="#F8E4D4" stroke="#E0C4B0" stroke-width="2"/>
      <path d="M204 150 C222 142 238 128 244 112 C230 118 212 128 200 138 Z" fill="#F8E4D4" stroke="#E0C4B0" stroke-width="2"/>
      <path d="M64 116 C72 120 82 127 90 133" stroke="#EBCDB8" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M236 116 C228 120 218 127 210 133" stroke="#EBCDB8" stroke-width="3" fill="none" stroke-linecap="round"/>
      <g transform="translate(108,100) rotate(-18)"><ellipse rx="7" ry="14" fill="#8FCBA8"/><path d="M0 -12 L0 12" stroke="#5E9E78" stroke-width="2"/></g>`;
    if (style === 'player') {
      hat = `<ellipse cx="150" cy="86" rx="98" ry="24" fill="#EDD9A0"/><ellipse cx="150" cy="84" rx="98" ry="22" fill="#F2E2B0"/>
        <path d="M96 82 C96 46 122 30 150 30 C178 30 204 46 204 82 C186 90 114 90 96 82 Z" fill="#F2E2B0"/>
        <path d="M100 78 C104 84 196 84 200 78 C200 70 196 74 150 74 C104 74 100 70 100 78Z" fill="#E27A9E"/>
        <path d="M112 44 C126 36 146 33 158 35" stroke="#FFF8DC" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>`;
    }

    return `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="${uid}bg" cx="50%" cy="38%" r="75%">
      <stop offset="0%" stop-color="${bg[0]}"/><stop offset="100%" stop-color="${bg[1]}"/>
    </radialGradient>
    <radialGradient id="${uid}iris" cx="50%" cy="35%" r="70%">
      <stop offset="0%" stop-color="${shade(eye, 1.35)}"/><stop offset="70%" stop-color="${eye}"/><stop offset="100%" stop-color="${eyeDark}"/>
    </radialGradient>
    <linearGradient id="${uid}dress" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${shade(dress, 1.08)}"/><stop offset="100%" stop-color="${dress}"/>
    </linearGradient>
  </defs>
  <rect width="300" height="300" fill="url(#${uid}bg)"/>
  ${sparkles()}
  ${backHair}
  <!-- 肩与衣装 -->
  <path d="M76 300 C80 252 108 230 150 228 C192 230 220 252 224 300 Z" fill="url(#${uid}dress)"/>
  <path d="M120 236 C130 252 170 252 180 236 L180 252 C168 262 132 262 120 252 Z" fill="${accent}"/>
  <path d="M150 244 l6 8 -6 8 -6 -8 Z" fill="${shade(dress, 0.8)}"/>
  <!-- 颈 -->
  <path d="M138 198 L138 232 C138 240 162 240 162 232 L162 198 Z" fill="#F8E4D4"/>
  <path d="M138 204 C146 212 154 212 162 204 L162 214 C154 220 146 220 138 214 Z" fill="#EBCDB8" opacity=".7"/>
  <!-- 脸 -->
  <path d="M96 148 C96 112 118 96 150 96 C182 96 204 112 204 148 C204 180 186 208 150 212 C114 208 96 180 96 148 Z" fill="#FDEFE2"/>
  <!-- 耳 -->
  <ellipse cx="96" cy="152" rx="8" ry="12" fill="#FDEFE2"/><ellipse cx="204" cy="152" rx="8" ry="12" fill="#FDEFE2"/>
  <!-- 眼睛 -->
  ${eyeSvg(127, 162, uid)} ${eyeSvg(173, 162, uid)}
  <!-- 眉 -->
  <path d="M112 138 C120 133 132 133 138 136" stroke="#C4A084" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <path d="M162 136 C168 133 180 133 188 138" stroke="#C4A084" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <!-- 鼻 嘴 腮红 -->
  <circle cx="150" cy="180" r="1.6" fill="#E8B49A"/>
  <path d="M141 190 C146 196 154 196 159 190" stroke="#D2705E" stroke-width="3.4" fill="none" stroke-linecap="round"/>
  <path d="M144 193 C148 196 152 196 156 193 C154 198 146 198 144 193Z" fill="#F2A8A0" opacity=".85"/>
  <ellipse cx="113" cy="178" rx="11" ry="6" fill="#F6A8C8" opacity=".5"/>
  <ellipse cx="187" cy="178" rx="11" ry="6" fill="#F6A8C8" opacity=".5"/>
  <!-- 刘海 -->
  <path d="M94 152 C88 104 116 84 150 84 C184 84 212 104 206 152
           C200 138 196 128 188 142 C184 122 172 116 164 134
           C158 116 142 116 136 134 C128 116 116 122 112 142 C104 128 100 138 94 152 Z" fill="${hair}"/>
  <path d="M112 104 C124 96 146 92 160 95" stroke="${hairHi}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".75"/>
  ${frontExtra} ${accSvg} ${hat}
</svg>`;
  }
  function eyeSvg(cx, cy, uid) {
    return `<g>
      <ellipse cx="${cx}" cy="${cy}" rx="15" ry="18" fill="#FFF"/>
      <ellipse cx="${cx}" cy="${cy + 1}" rx="12.5" ry="16" fill="url(#${uid}iris)"/>
      <ellipse cx="${cx}" cy="${cy + 4}" rx="6.5" ry="8" fill="rgba(30,24,40,.85)"/>
      <circle cx="${cx - 4.5}" cy="${cy - 6}" r="4.4" fill="#FFF"/>
      <circle cx="${cx + 5}" cy="${cy + 7}" r="2.2" fill="#FFF" opacity=".9"/>
      <path d="M${cx - 16} ${cy - 12} C${cx - 8} ${cy - 19} ${cx + 8} ${cy - 19} ${cx + 15} ${cy - 13}" stroke="#6B4E44" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M${cx + 13} ${cy - 15} L${cx + 18} ${cy - 18}" stroke="#6B4E44" stroke-width="3" stroke-linecap="round"/>
      <path d="M${cx - 12} ${cy + 15} C${cx - 4} ${cy + 19} ${cx + 6} ${cy + 19} ${cx + 12} ${cy + 15}" stroke="#D8B4A0" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>
    </g>`;
  }
  function sparkles() {
    let s = '';
    const pts = [[36, 52, 7], [262, 76, 5], [48, 232, 5], [258, 210, 7], [150, 30, 4], [230, 268, 4], [70, 120, 3]];
    for (const [x, y, r] of pts)
      s += `<path d="M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z" fill="#FFFFFF" opacity=".65"/>`;
    return s;
  }
  function flower(r, col, cen) {
    let p = '';
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      p += `<ellipse cx="${Math.cos(a) * r * 0.55}" cy="${Math.sin(a) * r * 0.55}" rx="${r * 0.42}" ry="${r * 0.3}" transform="rotate(${a * 180 / Math.PI})" fill="${col}"/>`;
    }
    return p + `<circle r="${r * 0.28}" fill="${cen}"/>`;
  }
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, ((n >> 16) & 255) * k) | 0, g = Math.min(255, ((n >> 8) & 255) * k) | 0, b = Math.min(255, (n & 255) * k) | 0;
    return `rgb(${r},${g},${b})`;
  }

  /* ---------------- 对外 ---------------- */
  /* 预探测 PNG 是否存在 */
  function preload() {
    for (const id of Object.keys(CFG)) {
      const img = new Image();
      img.onload = () => { pngOK[id] = true; };
      img.onerror = () => { pngOK[id] = false; };
      img.src = 'assets/portraits/' + id + '.png';
    }
  }
  /* 返回立绘 DOM 元素 */
  function el(id, playerCfg) {
    const wrap = document.createElement('div');
    wrap.style.cssText = 'width:100%;height:100%';
    if (id === 'player') {
      wrap.innerHTML = svg({ hair: playerCfg.hair, hairHi: shade(playerCfg.hair, 1.18), eye: '#5A7C9E', dress: '#8FBF6E', accent: '#FDF3E6', style: 'player', acc: null, bg: ['#FFF6E8', '#F8D8E4'] });
      return wrap;
    }
    if (pngOK[id]) {
      const img = document.createElement('img');
      img.src = 'assets/portraits/' + id + '.png';
      img.alt = '';
      img.onerror = () => { wrap.innerHTML = svg(CFG[id]); };
      wrap.appendChild(img);
      return wrap;
    }
    wrap.innerHTML = svg(CFG[id] || CFG.suzu);
    return wrap;
  }
  return { preload, el, svg, CFG };
})();
