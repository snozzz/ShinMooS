/* ==========================================================
   星语谷物语 · UI 层（DOM）
   ========================================================== */
const UI = (() => {
  const $ = s => document.querySelector(s);
  let els = {};
  let dlg = { active: false, lines: [], li: 0, typing: false, timer: null, cb: null };
  let lastClock = '';
  let pickedSlot = -1;

  function init() {
    els = {
      hud: $('#hud'), hotbar: $('#hotbar'), hotbarName: $('#hotbarName'),
      toasts: $('#toasts'), energyFill: $('#energyFill'), hpFill: $('#hpFill'),
      clockDate: $('#clockDate'), clockTime: $('#clockTime'), clockWeather: $('#clockWeather'),
      moneyNum: $('#moneyNum'), dialDisc: $('#dialDisc'),
      dialogue: $('#dialogue'), dlgPortrait: $('#dlgPortrait'), dlgName: $('#dlgName'),
      dlgHearts: $('#dlgHearts'), dlgText: $('#dlgText'),
      modalRoot: $('#modalRoot'), title: $('#title'),
    };
    // fader
    const fader = document.createElement('div'); fader.id = 'fader'; document.body.appendChild(fader);
    els.fader = fader;
    // hotbar 槽位
    for (let i = 0; i < 12; i++) {
      const s = document.createElement('div');
      s.className = 'slot'; s.dataset.i = i;
      s.innerHTML = `<span class="key">${'1234567890-='[i]}</span>`;
      s.addEventListener('click', () => selectSlot(i));
      els.hotbar.appendChild(s);
    }
    els.dialogue.addEventListener('click', advanceDialogue);
    initTitle();
  }

  /* ================= 标题 ================= */
  function initTitle() {
    const img = new Image();
    img.onload = () => { $('#titleArt').style.backgroundImage = 'url(assets/title_keyart.png)'; };
    img.src = 'assets/title_keyart.png';
    const btnC = $('#btnContinue');
    if (!GAME.hasSave()) btnC.disabled = true;
    $('#btnNew').addEventListener('click', () => { AUDIO.unlock(); AUDIO.sfx('ui'); newGameModal(); });
    btnC.addEventListener('click', () => { AUDIO.unlock(); AUDIO.sfx('ui'); MAIN.begin(false); });
  }
  function newGameModal() {
    let hair = D.PLAYER_HAIRS[0].color;
    const root = modal(`
      <div class="modal panel" style="width:min(620px,94vw)">
        <div class="modal-head"><div class="modal-title">✉️ 新的旅程</div><button class="modal-x">✕</button></div>
        <div class="modal-body">
          <div class="newgame-body">
            <div class="ng-portrait" id="ngPortrait"></div>
            <div class="ng-right">
              <div><div class="ng-label">你的名字</div><input id="nameInput" maxlength="8" value="小星"></div>
              <div><div class="ng-label">发色</div><div class="hair-row" id="hairRow"></div></div>
              <button class="btn primary" id="ngGo" style="margin-top:6px">前往星语谷 🌱</button>
            </div>
          </div>
        </div>
      </div>`);
    const pv = root.querySelector('#ngPortrait');
    const renderPv = () => { pv.innerHTML = ''; pv.appendChild(PORTRAITS.el('player', { hair })); };
    renderPv();
    const row = root.querySelector('#hairRow');
    D.PLAYER_HAIRS.forEach((h, i) => {
      const sw = document.createElement('div');
      sw.className = 'hair-swatch' + (i === 0 ? ' sel' : '');
      sw.style.background = `linear-gradient(160deg, ${h.color}, ${shadeCss(h.color, 0.8)})`;
      sw.title = h.name;
      sw.addEventListener('click', () => {
        hair = h.color; AUDIO.sfx('ui');
        row.querySelectorAll('.hair-swatch').forEach(x => x.classList.remove('sel'));
        sw.classList.add('sel'); renderPv();
      });
      row.appendChild(sw);
    });
    root.querySelector('#ngGo').addEventListener('click', () => {
      const name = root.querySelector('#nameInput').value.trim() || '小星';
      closeModal();
      letter(() => MAIN.begin(true, name, hair));
    });
  }
  function letter(cb) {
    const root = modal(`
      <div class="modal panel letter" >
        <div class="letter-head">${D.LETTER.head}</div>
        <div class="modal-body">
          ${D.LETTER.body.map(l => `<p style="margin:8px 0">${l}</p>`).join('')}
          <div class="letter-sign">${D.LETTER.sign}</div>
          <div style="text-align:center;margin-top:18px"><button class="btn primary" id="letterOk">收下信件 🌱</button></div>
        </div>
      </div>`, true);
    root.querySelector('#letterOk').addEventListener('click', () => { AUDIO.sfx('ding'); closeModal(); cb && cb(); });
  }
  function hideTitle() { els.title.classList.add('hidden'); els.hud.classList.remove('hidden'); }

  /* ================= HUD ================= */
  function refreshHUD() {
    const p = GAME.player; if (!p) return;
    const pct = Math.max(0, p.energy / p.maxEnergy * 100);
    els.energyFill.style.height = pct + '%';
    els.energyFill.classList.toggle('low', pct < 25);
    const hpct = Math.max(0, p.hp / p.maxHp * 100);
    els.hpFill.style.height = hpct + '%';
    els.hpFill.classList.toggle('low', hpct < 30);
    els.moneyNum.textContent = Math.floor(p.money).toLocaleString();
  }
  function updateClock() {
    if (!GAME.player) return;
    const label = GAME.timeLabel() + GAME.dateLabel() + GAME.weather;
    if (label === lastClock) return;
    lastClock = label;
    els.clockDate.textContent = `${GAME.dateLabel()}${GAME.time.year > 1 ? ` · 第${GAME.time.year}年` : ''}`;
    els.clockTime.textContent = GAME.timeLabel();
    els.clockWeather.textContent = `${D.WEATHER_ICO[GAME.weather]} ${D.WEATHER_CN[GAME.weather]}`;
    // 日晷：6:00 → -90° , 20:00 → +90°（太阳）；夜里月亮在上
    const h = GAME.hourF();
    let ang;
    if (h >= 6 && h < 20) ang = -90 + (h - 6) / 14 * 180;
    else { const nh = h >= 20 ? h - 20 : h + 6; ang = 90 + nh / 10 * 180; }
    els.dialDisc.style.transform = `rotate(${ang}deg)`;
    refreshHUD();
  }
  function refreshHotbar() {
    const p = GAME.player; if (!p) return;
    const slots = els.hotbar.querySelectorAll('.slot');
    slots.forEach((el, i) => {
      const s = p.inv[i];
      el.classList.toggle('sel', i === p.sel);
      let html = `<span class="key">${'1234567890-='[i]}</span>`;
      if (s) {
        html += `<img src="${ART.icon(s.id)}" draggable="false">`;
        if (s.n > 1) html += `<span class="cnt">${s.n}</span>`;
        if (s.id === 'tool_can') {
          const pct = p.waterLeft / p.waterCap * 100;
          html += `<span style="position:absolute;left:6px;right:6px;bottom:3px;height:4px;border-radius:2px;background:rgba(90,60,30,.25)"><span style="position:absolute;left:0;top:0;bottom:0;width:${pct}%;border-radius:2px;background:#5E97BC"></span></span>`;
        }
      }
      el.innerHTML = html;
    });
  }
  function selectSlot(i) {
    const p = GAME.player; if (!p) return;
    p.sel = i; AUDIO.sfx('ui');
    refreshHotbar();
    const s = p.inv[i];
    const nameEl = els.hotbarName;
    if (s) {
      const it = D.item(s.id);
      nameEl.textContent = it.name + (it.energy ? `（按 F 食用 +${it.energy}体力）` : '') + (it.type === 'seed' ? `（对准耕地使用）` : '');
      nameEl.classList.add('show');
      clearTimeout(nameEl._t);
      nameEl._t = setTimeout(() => nameEl.classList.remove('show'), 1800);
    } else nameEl.classList.remove('show');
  }

  /* ================= Toast ================= */
  function toast(text, ico, itemId, cls) {
    const t = document.createElement('div');
    t.className = 'toast' + (cls === 'ach' ? ' ach' : '') + (ico === '🪙' ? ' gold' : '');
    t.innerHTML = `${itemId ? `<img src="${ART.icon(itemId, 34)}" style="width:26px;height:26px">` : `<span class="t-ico">${ico || '🌱'}</span>`}<span>${text}</span>`;
    els.toasts.appendChild(t);
    while (els.toasts.children.length > 5) els.toasts.firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 420); }, cls === 'ach' ? 4200 : 2600);
  }

  /* ================= 对话 ================= */
  function say(portraitId, name, heartsLv, lines, cb) {
    dlg.active = true; dlg.lines = lines; dlg.li = 0; dlg.cb = cb || null;
    els.dlgName.textContent = name;
    els.dlgHearts.innerHTML = heartsLv === null ? '' :
      Array.from({ length: 10 }, (_, i) => `<span style="color:${i < heartsLv ? '#E2799E' : 'rgba(138,98,72,.25)'}">♥</span>`).join('');
    els.dlgPortrait.innerHTML = '';
    els.dlgPortrait.appendChild(PORTRAITS.el(portraitId, GAME.player ? { hair: GAME.player.hair } : { hair: '#F5A8C8' }));
    els.dialogue.classList.remove('hidden');
    typeLine();
  }
  function typeLine() {
    const text = dlg.lines[dlg.li];
    dlg.typing = true;
    els.dlgText.textContent = '';
    let i = 0;
    clearInterval(dlg.timer);
    dlg.timer = setInterval(() => {
      els.dlgText.textContent = text.slice(0, ++i);
      if (i % 3 === 0) AUDIO.sfx('talk');
      if (i >= text.length) { clearInterval(dlg.timer); dlg.typing = false; }
    }, 26);
  }
  function advanceDialogue() {
    if (!dlg.active) return;
    if (dlg.typing) {
      clearInterval(dlg.timer);
      els.dlgText.textContent = dlg.lines[dlg.li];
      dlg.typing = false;
      return;
    }
    dlg.li++;
    if (dlg.li < dlg.lines.length) typeLine();
    else {
      dlg.active = false;
      els.dialogue.classList.add('hidden');
      const cb = dlg.cb; dlg.cb = null;
      cb && cb();
    }
  }

  /* ================= 模态框 ================= */
  let confirmRoot = null;
  function modal(html, plain) {
    els.modalRoot.classList.remove('hidden');
    els.modalRoot.innerHTML = html;
    const x = els.modalRoot.querySelector('.modal-x');
    if (x) x.addEventListener('click', () => { AUDIO.sfx('ui'); closeModal(); });
    if (!plain) els.modalRoot.addEventListener('mousedown', bgClose);
    return els.modalRoot;
  }
  function bgClose(e) { if (e.target === els.modalRoot) closeModal(); }
  function closeModal() {
    els.modalRoot.classList.add('hidden');
    els.modalRoot.innerHTML = '';
    els.modalRoot.removeEventListener('mousedown', bgClose);
    pickedSlot = -1;
  }
  function confirm(msgHtml, okLabel, cb) {
    if (confirmRoot) confirmRoot.remove();
    confirmRoot = document.createElement('div');
    confirmRoot.id = 'confirmRoot';
    confirmRoot.style.cssText = 'position:fixed;inset:0;z-index:75;display:flex;align-items:center;justify-content:center;background:rgba(30,20,14,.45)';
    confirmRoot.innerHTML = `
      <div class="modal panel confirm">
        <div class="modal-head"><div class="modal-title">🌸</div></div>
        <div class="confirm-msg">${msgHtml}</div>
        <div class="confirm-btns">
          <button class="btn primary" id="cfOk">${okLabel || '好'}</button>
          <button class="btn" id="cfNo">再想想</button>
        </div>
      </div>`;
    document.body.appendChild(confirmRoot);
    confirmRoot.querySelector('#cfOk').addEventListener('click', () => { closeConfirm(); cb && cb(); });
    confirmRoot.querySelector('#cfNo').addEventListener('click', () => { AUDIO.sfx('ui'); closeConfirm(); });
  }
  function closeConfirm() { if (confirmRoot) { confirmRoot.remove(); confirmRoot = null; } }
  /* 多选项确认框 */
  function choice(msgHtml, options) {
    if (confirmRoot) confirmRoot.remove();
    confirmRoot = document.createElement('div');
    confirmRoot.id = 'confirmRoot';
    confirmRoot.style.cssText = 'position:fixed;inset:0;z-index:75;display:flex;align-items:center;justify-content:center;background:rgba(30,20,14,.45)';
    confirmRoot.innerHTML = `
      <div class="modal panel confirm">
        <div class="modal-head"><div class="modal-title">🌸</div></div>
        <div class="confirm-msg">${msgHtml}</div>
        <div class="confirm-btns" style="flex-direction:column;align-items:center;gap:10px">
          ${options.map((o, i) => `<button class="btn ${i === 0 ? 'primary' : ''}" data-i="${i}" style="min-width:220px">${o.label}</button>`).join('')}
          <button class="btn" id="cfNo" style="min-width:220px">再想想</button>
        </div>
      </div>`;
    document.body.appendChild(confirmRoot);
    confirmRoot.querySelectorAll('[data-i]').forEach(b =>
      b.addEventListener('click', () => { const cb = options[+b.dataset.i].cb; closeConfirm(); cb && cb(); }));
    confirmRoot.querySelector('#cfNo').addEventListener('click', () => { AUDIO.sfx('ui'); closeConfirm(); });
  }

  function isBlocking() {
    return dlg.active || !els.modalRoot.classList.contains('hidden') || !!confirmRoot || !els.title.classList.contains('hidden');
  }
  function escape() {
    if (confirmRoot) { closeConfirm(); return true; }
    if (!els.modalRoot.classList.contains('hidden')) { closeModal(); return true; }
    if (dlg.active) { advanceDialogue(); return true; }
    return false;
  }

  /* ================= 商店 ================= */
  function openShop() {
    const root = modal(`
      <div class="modal panel" style="width:min(760px,94vw)">
        <div class="modal-head">
          <div class="modal-title">🏪 铃兰杂货店</div>
          <div class="shop-money"><span class="coin-ico"></span><span id="shopMoney"></span></div>
          <button class="modal-x">✕</button>
        </div>
        <div class="tabs"><div class="tab on" data-t="buy">购买</div><div class="tab" data-t="sell">出售</div></div>
        <div class="tab-line"></div>
        <div class="modal-body" id="shopBody"></div>
      </div>`);
    const body = root.querySelector('#shopBody');
    let tab = 'buy';
    const render = () => {
      root.querySelector('#shopMoney').textContent = Math.floor(GAME.player.money).toLocaleString();
      root.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.t === tab));
      if (tab === 'buy') renderBuy(body); else renderSell(body, 'sell');
    };
    root.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => { tab = t.dataset.t; AUDIO.sfx('ui'); render(); }));
    body.addEventListener('click', e => {
      const card = e.target.closest('.icard'); if (!card) return;
      const qty = e.shiftKey ? 5 : 1;
      if (tab === 'buy') {
        const idx = +card.dataset.idx;
        const entry = shopEntries()[idx];
        GAME.buy(entry, qty);
      } else {
        GAME.sellFromInv(+card.dataset.inv, qty);
      }
      render();
    });
    render();
  }
  function shopEntries() {
    const sea = GAME.season();
    return D.SHOP.filter(e => {
      if (e.special === 'rod' && GAME.hasRod) return false;
      if (e.special === 'canUp' && GAME.canUp) return false;
      if (e.special === 'houseUp' && GAME.houseUp) return false;
      if (e.id && e.id.startsWith('seed_')) {
        const c = D.CROPS[D.item(e.id).crop];
        return c.seasons.includes(sea);
      }
      return true;
    });
  }
  function renderBuy(body) {
    const list = shopEntries();
    body.innerHTML = `<div class="igrid">` + list.map((e, i) => {
      const it = e.special ? e : D.item(e.id);
      const price = e.special ? e.price : it.price;
      const dis = GAME.player.money < price;
      return `<div class="icard${dis ? ' dis' : ''}" data-idx="${i}">
        <img src="${ART.icon(e.special ? e.icon : e.id)}" draggable="false">
        <div class="i-name">${it.name}</div>
        <div class="i-price"><span class="coin-s"></span>${price}</div>
        <div class="i-desc">${it.desc || ''}</div>
      </div>`;
    }).join('') + `</div><div class="shop-tip">左键购买 1 个 · Shift+左键购买 5 个</div>`;
  }
  function renderSell(body, mode) {
    const inv = GAME.player.inv;
    const cards = inv.map((s, i) => {
      if (!s) return '';
      const it = D.item(s.id);
      if (!it.sell || it.type === 'tool') return '';
      return `<div class="icard" data-inv="${i}">
        <span class="i-cnt">${s.n}</span>
        <img src="${ART.icon(s.id)}" draggable="false">
        <div class="i-name">${it.name}</div>
        <div class="i-price"><span class="coin-s"></span>${it.sell}</div>
      </div>`;
    }).join('');
    body.innerHTML = cards
      ? `<div class="igrid">${cards}</div><div class="shop-tip">${mode === 'sell' ? '左键出售 1 个 · Shift+左键出售 5 个' : '左键放入 1 个 · Shift+左键放入 5 个'}</div>`
      : `<div class="shop-tip" style="padding:40px 0">背包里没有可以${mode === 'sell' ? '出售' : '出货'}的东西呢</div>`;
  }

  /* ================= 菈菈的篷车 ================= */
  function openLalaShop() {
    const root = modal(`
      <div class="modal panel" style="width:min(680px,94vw)">
        <div class="modal-head">
          <div class="modal-title">🏕 叶之影商队</div>
          <div class="shop-money"><span class="coin-ico"></span><span id="lalaMoney"></span></div>
          <button class="modal-x">✕</button>
        </div>
        <div class="modal-body" id="lalaBody"></div>
      </div>`);
    const body = root.querySelector('#lalaBody');
    const entries = () => D.LALA_SHOP.filter(e => {
      if (e.special === 'firebolt') return !GAME.knowsFirebolt;
      if (e.once && GAME.purchased.has(e.id)) return false;
      return true;
    });
    const render = () => {
      root.querySelector('#lalaMoney').textContent = Math.floor(GAME.player.money).toLocaleString();
      const list = entries();
      body.innerHTML = `<div class="igrid">` + list.map((e, i) => {
        const it = e.special ? e : D.item(e.id);
        const price = e.price !== undefined ? e.price : it.price;
        const dis = GAME.player.money < price;
        return `<div class="icard${dis ? ' dis' : ''}" data-idx="${i}">
          <img src="${ART.icon(e.special ? e.icon : e.id)}" draggable="false">
          <div class="i-name">${it.name}</div>
          <div class="i-price"><span class="coin-s"></span>${price}</div>
          <div class="i-desc">${it.desc || ''}</div>
        </div>`;
      }).join('') + `</div>
      <div class="shop-tip">「剑与药水，故事免费。」—— 菈菈 · 营业 9:00 - 20:00</div>`;
    };
    body.addEventListener('click', e => {
      const card = e.target.closest('.icard'); if (!card) return;
      GAME.lalaBuy(entries()[+card.dataset.idx]);
      render();
    });
    render();
  }

  /* ================= 出货箱 ================= */
  function openBin() {
    AUDIO.sfx('door');
    const root = modal(`
      <div class="modal panel" style="width:min(760px,94vw)">
        <div class="modal-head">
          <div class="modal-title">📦 出货箱</div>
          <div class="shop-money" id="binTotal"></div>
          <button class="modal-x">✕</button>
        </div>
        <div class="modal-body" id="binBody"></div>
      </div>`);
    const body = root.querySelector('#binBody');
    const render = () => {
      let total = 0;
      const binRows = GAME.bin.map(b => {
        const it = D.item(b.id); total += it.sell * b.n;
        return `<div class="icard" data-bin="${b.id}" style="border-color:var(--honey-deep)">
          <span class="i-cnt">${b.n}</span>
          <img src="${ART.icon(b.id)}"><div class="i-name">${it.name}</div><div class="i-price"><span class="coin-s"></span>${it.sell * b.n}</div>
        </div>`;
      }).join('');
      root.querySelector('#binTotal').innerHTML = `明晨结算：<span class="coin-ico"></span> ${total.toLocaleString()}`;
      renderSell(body, 'ship');
      body.insertAdjacentHTML('beforeend',
        `<div style="border-top:3px dashed rgba(138,98,72,.3);margin-top:14px;padding-top:8px">
          <div style="font-weight:700;color:var(--ink-soft);font-size:14px;margin-bottom:4px">📦 箱子里（点击取回）</div>
          ${binRows ? `<div class="igrid">${binRows}</div>` : `<div class="shop-tip">还是空的～</div>`}
        </div>`);
    };
    body.addEventListener('click', e => {
      const card = e.target.closest('.icard'); if (!card) return;
      const qty = e.shiftKey ? 5 : 1;
      if (card.dataset.bin) GAME.unship(card.dataset.bin, qty);
      else if (card.dataset.inv !== undefined) GAME.shipFromInv(+card.dataset.inv, qty);
      render();
    });
    render();
  }

  /* ================= 菜单 ================= */
  function openMenu(tab = 'bag') {
    AUDIO.sfx('ui');
    const root = modal(`
      <div class="modal panel" style="width:min(700px,94vw)">
        <div class="modal-head"><div class="modal-title">🎒 随身手帐</div><button class="modal-x">✕</button></div>
        <div class="tabs">
          <div class="tab" data-t="bag">背包</div>
          <div class="tab" data-t="dex">图鉴</div>
          <div class="tab" data-t="lore">世界</div>
          <div class="tab" data-t="ach">成就</div>
          <div class="tab" data-t="set">设置</div>
          <div class="tab" data-t="help">帮助</div>
        </div>
        <div class="tab-line"></div>
        <div class="modal-body" id="menuBody" style="min-height:340px"></div>
      </div>`);
    const body = root.querySelector('#menuBody');
    const render = () => {
      root.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.t === tab));
      if (tab === 'bag') renderBag(body);
      else if (tab === 'dex') renderDex(body);
      else if (tab === 'lore') renderLore(body);
      else if (tab === 'ach') renderAch(body);
      else if (tab === 'set') renderSet(body);
      else renderHelp(body);
    };
    root.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => { tab = t.dataset.t; pickedSlot = -1; AUDIO.sfx('ui'); render(); }));
    body.addEventListener('click', e => {
      const slot = e.target.closest('.inv-slot');
      if (slot && tab === 'bag') {
        const i = +slot.dataset.i;
        if (pickedSlot < 0) { pickedSlot = i; }
        else if (pickedSlot === i) { pickedSlot = -1; }
        else {
          const inv = GAME.player.inv;
          [inv[pickedSlot], inv[i]] = [inv[i], inv[pickedSlot]];
          pickedSlot = -1; AUDIO.sfx('pop'); refreshHotbar();
        }
        renderBag(body);
      }
    });
    render();
  }
  function renderBag(body) {
    const inv = GAME.player.inv;
    body.innerHTML = `<div class="inv-grid">` + inv.map((s, i) => {
      const it = s && D.item(s.id);
      return `<div class="inv-slot${i === pickedSlot ? ' picked' : ''}" data-i="${i}" title="${it ? it.name + (it.desc ? ' · ' + it.desc : '') : ''}">
        ${s ? `<img src="${ART.icon(s.id, 52)}" draggable="false">${s.n > 1 ? `<span class="cnt">${s.n}</span>` : ''}` : ''}
      </div>`;
    }).join('') + `</div>
    <div class="inv-hint">点击两个格子交换位置 · 前 12 格显示在物品栏<br>金币 <span class="coin-s"></span>${Math.floor(GAME.player.money).toLocaleString()} ｜ 体力 🍃 ${Math.floor(GAME.player.energy)}/${GAME.player.maxEnergy}${GAME.bin.length ? ` ｜ 出货箱待结算 ${GAME.bin.reduce((a, b) => a + b.n, 0)} 件` : ''}</div>`;
  }
  function renderDex(body) {
    const sec = (title, ids) => `<div class="help-sec">${title}</div><div class="dex-grid">` + ids.map(id => {
      const known = GAME.collected.has(id);
      const it = D.item(id);
      return `<div class="dex-card${known ? '' : ' unknown'}">
        ${known ? `<img src="${ART.icon(id, 44)}">` : `<div style="width:40px;height:40px;margin:0 auto;border-radius:50%;background:rgba(138,98,72,.18);line-height:40px;font-size:19px">?</div>`}
        <div class="d-name">${known ? it.name : '？？？'}</div>
      </div>`;
    }).join('') + `</div>`;
    const crops = Object.keys(D.CROPS).map(c => 'crop_' + c);
    const fish = D.FISH.map(f => f.id);
    const forage = [...Object.values(D.FORAGE).flat(), ...Object.values(D.ZONE_FORAGE).flat()].map(f => f.id);
    const minerals = ['wood', 'stone', 'fiber', 'copper', 'silver', 'gold', 'crystal'];
    const animals = D.ANIMALS.map(a => 'ani_' + a.id);
    const monsters = Object.keys(D.MONSTERS).map(m => 'mon_' + m);
    const aniName = id => {
      const m = D.ANIMALS.find(a => 'ani_' + a.id === id);
      if (m) return m.name;
      const mo = D.MONSTERS[id.replace('mon_', '')];
      return mo ? mo.name : id;
    };
    const secA = (title, ids) => `<div class="help-sec">${title}</div><div class="dex-grid">` + ids.map(id => {
      const known = GAME.collected.has(id);
      return `<div class="dex-card${known ? '' : ' unknown'}">
        ${known ? `<img src="${ART.icon(id, 44)}">` : `<div style="width:40px;height:40px;margin:0 auto;border-radius:50%;background:rgba(138,98,72,.18);line-height:40px;font-size:19px">?</div>`}
        <div class="d-name">${known ? aniName(id) : '？？？'}</div>
      </div>`;
    }).join('') + `</div>`;
    const n = [...crops, ...fish, ...forage, ...minerals, ...animals, ...monsters].filter(id => GAME.collected.has(id)).length;
    const tot = crops.length + fish.length + forage.length + minerals.length + animals.length + monsters.length;
    body.innerHTML = `<div style="text-align:center;font-weight:700;color:var(--ink-soft);padding-top:8px">已收录 ${n} / ${tot}</div>`
      + sec('🌾 作物', crops) + sec('🐟 鱼类', fish) + sec('🍄 采集', forage) + sec('⛏️ 矿石素材', minerals)
      + secA('🐾 野生动物（悄悄靠近观察）', animals)
      + secA('👾 魔物（讨伐后记载）', monsters);
  }
  function renderLore(body) {
    const n = GAME.lore.size, tot = D.LORE.length;
    body.innerHTML = `<div style="text-align:center;font-weight:700;color:var(--ink-soft);padding-top:8px">世界之书 · 已记载 ${n} / ${tot}</div>
      <div class="ach-list">` + D.LORE.map(l => {
      const got = GAME.lore.has(l.id);
      return got
        ? `<div class="ach-item got" style="align-items:flex-start">
            <span class="a-ico">📜</span>
            <div><div class="a-name">${l.title}</div><div class="a-desc" style="line-height:1.8;margin-top:4px">${l.text}</div></div>
          </div>`
        : `<div class="ach-item locked">
            <span class="a-ico">🔒</span>
            <div><div class="a-name">？？？</div><div class="a-desc">线索：${l.hint}</div></div>
          </div>`;
    }).join('') + `</div>`;
  }
  function renderAch(body) {
    const s = GAME.achStats();
    body.innerHTML = `<div class="ach-list">` + D.ACHIEVEMENTS.map(a => {
      const got = GAME.ach.has(a.id);
      return `<div class="ach-item ${got ? 'got' : 'locked'}">
        <span class="a-ico">${a.ico}</span>
        <div><div class="a-name">${a.name}</div><div class="a-desc">${a.desc}</div></div>
        ${got ? '<span style="margin-left:auto;font-size:20px">✅</span>' : ''}
      </div>`;
    }).join('') + `</div>`;
  }
  function renderSet(body) {
    body.innerHTML = `
      <div class="set-row">🎵 音乐 <div class="switch ${GAME.options.music ? 'on' : ''}" id="swMusic"></div></div>
      <div class="set-row">🔔 音效 <div class="switch ${GAME.options.sfx ? 'on' : ''}" id="swSfx"></div></div>
      <div class="set-row">💾 手动保存 <button class="btn" id="btnSave">保存</button></div>
      <div class="set-row">🚪 回到标题（会自动保存） <button class="btn" id="btnTitle">回到标题</button></div>
      <div class="inv-hint">游戏在每次睡觉后自动保存</div>`;
    body.querySelector('#swMusic').addEventListener('click', e => {
      GAME.options.music = !GAME.options.music; AUDIO.setMusicOn(GAME.options.music);
      e.target.classList.toggle('on', GAME.options.music); AUDIO.sfx('ui');
    });
    body.querySelector('#swSfx').addEventListener('click', e => {
      GAME.options.sfx = !GAME.options.sfx; AUDIO.setSfxOn(GAME.options.sfx);
      e.target.classList.toggle('on', GAME.options.sfx); AUDIO.sfx('ui');
    });
    body.querySelector('#btnSave').addEventListener('click', () => { GAME.save(); AUDIO.sfx('ding'); toast('已保存', '💾'); });
    body.querySelector('#btnTitle').addEventListener('click', () => {
      confirm('要回到标题画面吗？<br><span style="font-size:13px;color:var(--ink-soft)">当前进度会自动保存</span>', '回到标题', () => { GAME.save(); location.reload(); });
    });
  }
  function renderHelp(body) {
    body.innerHTML = `
      <div class="help-sec">🕹 基本操作</div>
      <div class="help-row"><b><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / 方向键</b><span>移动</span></div>
      <div class="help-row"><b>鼠标左键 / <kbd>C</kbd></b><span>使用手中的工具、种下种子</span></div>
      <div class="help-row"><b>鼠标右键 / <kbd>X</kbd> / <kbd>空格</kbd></b><span>互动：聊天、收获、捡拾、开门</span></div>
      <div class="help-row"><b><kbd>1</kbd>~<kbd>=</kbd> / 滚轮</b><span>切换物品栏</span></div>
      <div class="help-row"><b><kbd>G</kbd></b><span>把手中物品送给身边的人</span></div>
      <div class="help-row"><b><kbd>F</kbd></b><span>吃掉手中的食物</span></div>
      <div class="help-row"><b><kbd>E</kbd> / <kbd>Esc</kbd></b><span>打开 / 关闭手帐</span></div>
      <div class="help-row"><b><kbd>Tab</kbd></b><span>小地图</span></div>
      <div class="help-sec">🌱 田园生活</div>
      <div class="help-row"><b>耕种</b><span>锄头开垦 → 播种 → 每天浇水 → 收获。雨天不用浇水～</span></div>
      <div class="help-row"><b>出货</b><span>小屋旁的出货箱，睡前放入，次日清晨结算金币</span></div>
      <div class="help-row"><b>钓鱼</b><span>在商店买鱼竿，面向水面抛竿；浮标下沉的瞬间点击，然后按住/松开左键让浮条追住鱼</span></div>
      <div class="help-row"><b>好感</b><span>每天聊天、送对方喜欢的礼物（按 G）会增加 ♥</span></div>
      <div class="help-row"><b>体力</b><span>干活消耗体力，吃东西或睡觉恢复。凌晨 2 点会累倒哦</span></div>
      <div class="help-sec">⚔️ 剑与魔法</div>
      <div class="help-row"><b>连击 / 横扫</b><span>选中剑后左键/C 连续挥砍，连打不断会累计连击数；每第 3 击是范围横扫，还有几率触发暴击</span></div>
      <div class="help-row"><b><kbd>Shift</kbd> 冲刺</b><span>朝移动方向瞬步，有短暂无敌帧——用来闪避魔物攻击</span></div>
      <div class="help-row"><b><kbd>V</kbd> 星火术</b><span>点按速射；<b>按住蓄力</b>后松开放出可穿透的强化魔弹（学会魔法后可用，朝鼠标方向）</span></div>
      <div class="help-row"><b>BOSS</b><span>大史莱姆会腾空跳劈——看到地面红圈就用 Shift 冲出范围；击破后会分裂成两只小史莱姆</span></div>
      <div class="help-row"><b>星陨遗迹</b><span>采石场北侧的石门。扫清一层的魔物，下行阶梯就会出现；每 5 层有强敌与宝箱，层数进度会保留</span></div>
      <div class="help-row"><b>生命值</b><span>右下角粉色条。被魔物击中会减少，治愈药水或睡觉恢复；归零会被结界送回小屋并遗失少量金币</span></div>
      <div class="help-row"><b>瘴气之夜</b><span>踏入过遗迹后，某些夜晚魔物会越过结界游荡到谷里——晨报会预警</span></div>
      <div class="help-sec">🗺 更远的地方</div>
      <div class="help-row"><b>森林深处</b><span>过了河上的木桥就是森林，尽头有一座星之祠，每天可以许一个愿，第二天会收到星星的祝福</span></div>
      <div class="help-row"><b>海滩与大海</b><span>村庄以东是海滩，能捡到贝壳与海玻璃；栈桥尽头可以海钓</span></div>
      <div class="help-row"><b>星见坡</b><span>东北石阶上去是观星台，星尘花开在那里；夜里去看看星见石吧</span></div>
      <div class="help-row"><b>野生动物</b><span>兔子、小鹿、海鸥……放轻脚步靠近，就能记进图鉴；跑太快会吓跑它们</span></div>`;
  }

  /* ================= 晨报 ================= */
  function morning(report) {
    const tip = D.TIPS[Math.floor(Math.random() * D.TIPS.length)];
    const rows = report.rows.map(r =>
      `<div class="ship-row"><img src="${ART.icon(r.id, 30)}"><span>${r.name}</span><span class="s-n">×${r.n}</span><span class="s-p">${r.v.toLocaleString()}</span></div>`).join('');
    const root = modal(`
      <div class="modal panel morning">
        <div class="modal-body" style="padding-top:20px">
          ${report.seasonChanged ? `<div style="font-size:15px;color:var(--sakura-deep);font-weight:700;letter-spacing:.2em">🌸 ${D.SEASON_CN[GAME.season()]}天来了 🌸</div>` : ''}
          <div class="morning-day">${GAME.dateLabel()}</div>
          <div class="morning-weather">今日 ${D.WEATHER_ICO[GAME.weather]} ${D.WEATHER_CN[GAME.weather]} ｜ 明日预报 ${D.WEATHER_ICO[GAME.weatherTomorrow]} ${D.WEATHER_CN[GAME.weatherTomorrow]}</div>
          ${rows ? `<div class="ship-list">${rows}</div><div class="ship-total">出货收入 <span class="coin-s" style="width:16px;height:16px"></span>${report.total.toLocaleString()}</div>` : `<div class="morning-tip" style="margin-top:16px">出货箱昨晚是空的～</div>`}
          ${report.blessing ? `<div style="margin-top:10px;font-size:14.5px;font-weight:700;color:var(--lake-deep)">⛩️ 星之祠的祝福 · ${{ fishing: '今日钓鱼手感极佳 🎣', harvest: '今日作物格外饱满 🌾', energy: '今晨浑身是劲 ✨' }[report.blessing]}</div>` : ''}
          ${report.invasionResult !== undefined ? `<div style="margin-top:8px;font-size:14px;font-weight:700;color:${report.invasionResult > 0 ? 'var(--matcha-deep)' : 'var(--ink-soft)'}">🌫️ 昨夜瘴气之夜 · ${report.invasionResult > 0 ? `你击退了 ${report.invasionResult} 只魔物，守住了山谷` : '魔物在夜里游荡了一阵，天亮后散去了'}</div>` : ''}
          ${report.invasionWarn ? `<div style="margin-top:8px;font-size:14px;font-weight:700;color:#B0645A">⚠️ 星之祠的风铃在低鸣——今夜瘴气浓重，魔物可能越界，当心夜路</div>` : ''}
          <div class="morning-tip">🌟 ${tip}</div>
          <div style="margin:14px 0 20px"><button class="btn primary" id="morningGo">开始新的一天 ☀️</button></div>
        </div>
      </div>`, true);
    root.querySelector('#morningGo').addEventListener('click', () => {
      AUDIO.sfx('ding'); closeModal(); fadeIn();
    });
  }

  /* ================= 过场 ================= */
  function fadeOut(cb) { els.fader.classList.add('on'); setTimeout(cb, 900); }
  function fadeIn() { els.fader.classList.remove('on'); }

  function shadeCss(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    return `rgb(${Math.min(255, ((n >> 16) & 255) * k) | 0},${Math.min(255, ((n >> 8) & 255) * k) | 0},${Math.min(255, (n & 255) * k) | 0})`;
  }

  return {
    init, hideTitle, refreshHUD, updateClock, refreshHotbar, selectSlot,
    toast, say, advanceDialogue, confirm, choice, closeModal, isBlocking, escape,
    openShop, openBin, openMenu, openLalaShop, morning, letter, fadeOut, fadeIn,
    get dialogueActive() { return dlg.active; },
  };
})();
