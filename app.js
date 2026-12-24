'use strict';
/* 事项联动 · 手机这边
   信箱里 state.json 由电脑写、这里读；这里每点一下就往 inbox/ 放一个新文件，电脑办完会删。
   内容全程是密文，用打开时输的密码解；页面和仓库里都没有明文。 */
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const 存 = {get: k => localStorage.getItem('mlink.' + k), set: (k, v) => localStorage.setItem('mlink.' + k, v), del: k => localStorage.removeItem('mlink.' + k)};
const 免输 = 12 * 3600e3;             // 输过一次密码，这台手机上 12 小时内不用再输
const p2 = n => String(n).padStart(2, '0');
const 日 = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const 加天 = n => { const d = new Date(); d.setDate(d.getDate() + n); return 日(d); };
const 时 = t => { const d = new Date(t); return (日(d) === 日() ? '' : `${p2(d.getMonth() + 1)}-${p2(d.getDate())} `) + `${p2(d.getHours())}:${p2(d.getMinutes())}`; };

let 配 = null, 钥 = null, 令牌 = '';
let 态 = null;                       // 电脑写来的最新一份
let 队 = [];                         // 我点过的：{号, 令, 况: 待发|已发|成|败, 话}
let 闻 = [];                         // 电脑那边的变化：{于, 时间, 题, 文, 编号, 读}
let 页 = '事项', 看着 = null;         // 看着＝打开着的那件事的编号
let 标 = null, 网 = 'ok', 错话 = '', 装 = null, 忙 = false, 送着 = false, 钟 = 0;

/* ---------------------------------------------------------------- 锁 */
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = u => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); };
const u8 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function 出钥(密码, 盐, n) {
  const k = await crypto.subtle.importKey('raw', enc.encode(密码), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name: 'PBKDF2', hash: 'SHA-256', salt: u8(盐), iterations: n}, k, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
}
async function 锁(o, 签) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({name: 'AES-GCM', iv, additionalData: enc.encode(签)}, 钥, enc.encode(JSON.stringify(o)));
  return {v: 1, iv: b64(iv), ct: b64(new Uint8Array(ct))};
}
async function 开(b, 签, k = 钥) {
  return JSON.parse(dec.decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: u8(b.iv), additionalData: enc.encode(签)}, k, u8(b.ct))));
}
/* 免输密码：钥匙存在浏览器里，取不出内容，只能拿来用；到点就删 */
function 库(做) {
  return new Promise((res, rej) => {
    const q = indexedDB.open('mlink', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('k');
    q.onerror = () => rej(q.error);
    q.onsuccess = () => {
      const t = q.result.transaction('k', 'readwrite'), r = 做(t.objectStore('k'));
      t.oncomplete = () => { q.result.close(); res(r && r.result); };
      t.onerror = () => { q.result.close(); rej(t.error); };
    };
  });
}

/* ---------------------------------------------------------------- 信箱 */
async function 调(法, 路, 体, 头 = {}) {
  const 止 = new AbortController(), t = setTimeout(() => 止.abort(), 20000);
  try {
    return await fetch(`https://api.github.com/repos/${配.r}${路}`, {method: 法, cache: 'no-store', signal: 止.signal,
      headers: {Authorization: 'Bearer ' + 令牌, Accept: 'application/vnd.github+json', ...头}, body: 体 ? JSON.stringify(体) : undefined});
  } finally { clearTimeout(t); }
}
function 出事(码) {
  网 = 'err';
  错话 = 码 === 401 ? '口令过期了或被删了，要在电脑上重新配对' : 码 === 403 || 码 === 429 ? 'GitHub 让歇一会儿，过几分钟自动再试' : `信箱打不开（${码}）`;
}
async function 取() {
  if (忙 || !钥) return;
  忙 = true;
  const 用 = 钥;
  try {
    const r = await 调('GET', '/contents/state.json', null, {Accept: 'application/vnd.github.raw+json', ...(标 ? {'If-None-Match': 标} : {})});
    if (用 !== 钥) return;
    if (r.status === 304) { 网 = 'ok'; 错话 = ''; }
    else if (!r.ok) 出事(r.status);
    else {
      const 盒 = await r.json();
      let 新;
      try { 新 = await 开(盒, 'state'); } catch (e) { 网 = 'err'; 错话 = '电脑换过密码，要重新扫码配对'; return; }
      const 前 = 态;
      标 = r.headers.get('ETag'); 网 = 'ok'; 错话 = '';
      态 = 新; 存.set('state', JSON.stringify(盒));
      const 说过 = await 对账();
      await 比(前, 说过);
    }
  } catch (e) { 网 = 'off'; 错话 = '现在连不上网，点的会先存着'; }
  finally { 忙 = false; 画(); }
}
async function 对账() {
  const 回 = new Map(态.回.map(x => [x.号, x]));
  let 变 = false;
  for (const q of 队) {
    const x = 回.get(q.号);
    if (!x || q.况 === '成' || q.况 === '败') continue;
    q.况 = x.好 ? '成' : '败'; q.话 = x.话; q.办于 = x.于; 变 = true;
    说(x.好 ? `电脑：${x.话}` : `没办成：${x.话}`, !x.好);
  }
  if (变) await 存队();
  return 变;
}
/* 跟上一份比，挑出不是我在手机上点的变化。隔几个小时再打开，也是跟上次看到的比 */
async function 比(前, 说过) {
  if (!前) return;
  const 旧 = new Map([...前.进行, ...前.已结].map(d => [d.编号, d])), 新 = [], 同 = (a, b) => a.时间 === b.时间 && a.来源 === b.来源 && a.内容 === b.内容;
  for (const d of [...态.进行, ...态.已结]) {
    const o = 旧.get(d.编号), 加 = (文, 时间) => 新.push({于: Date.now(), 时间, 题: d.标题, 文, 编号: d.编号, 读: String(看着) === String(d.编号)});
    if (!o || o.标题 !== d.标题 && o.建于 !== d.建于) { if (!队.some(q => q.令.做 === '落' && q.令.标题 === d.标题)) 加('新增的一件', ''); continue; }
    let k = d.记录.findIndex((x, i) => o.记录.length && 同(x, o.记录[0]) && d.记录.slice(i).every((y, j) => !o.记录[j] || 同(y, o.记录[j])));
    if (k < 0) k = o.记录.length ? 0 : d.记录.length;            // 上次那条找不着了＝电脑上整个重建过，不逐条说
    for (const x of d.记录.slice(0, k).reverse()) if (x.来源 !== '手机') 加(x.内容, x.时间);
  }
  if (!新.length) return;
  闻 = [...闻, ...新].slice(-40); await 存闻();
  const 话 = 新.length === 1 ? `电脑：${新[0].文}「${新[0].题}」` : `电脑上有 ${新.length} 处变化，在「动态」里看`;
  setTimeout(() => { if (钥) 说(话, false, 6000); }, 说过 ? 2700 : 0);
}
async function 存闻() { 存.set('news', JSON.stringify(await 锁(闻, 'news'))); }
function 读(no) { let 变 = false; for (const x of 闻) if (!x.读 && (no == null || String(x.编号) === String(no))) x.读 = 变 = true; if (变) 存闻(); }
async function 存队() { 队 = 队.slice(-40); 存.set('queue', JSON.stringify(await 锁(队, 'queue'))); }

async function 点(令) {
  const 于 = Date.now(), 号 = `${于}-${[...crypto.getRandomValues(new Uint8Array(6))].map(x => x.toString(16).padStart(2, '0')).join('')}`;
  队.push({号, 令: {...令, 于}, 况: '待发', 话: ''});
  await 存队(); 画(); 送();
}
async function 送() {
  if (送着 || !钥) return;
  送着 = true;
  try {
    let q;
    while ((q = 队.find(x => x.况 === '待发'))) {
      const 名 = `inbox/${q.号}.json`, 体 = {message: '新的一条', content: btoa(JSON.stringify(await 锁(q.令, 名))), committer: {name: 'phone', email: 'phone@localhost'}};
      let 码 = 0;
      for (let i = 0; i < 5; i++) {
        const r = await 调('PUT', '/contents/' + 名, 体);
        码 = r.status;
        if (码 === 409) { await new Promise(f => setTimeout(f, 500 * (i + 1))); continue; }      // 正好撞上电脑在写，等一下
        if (码 === 422) 码 = 200;                                                             // 上次其实放进去了，只是没收到回话
        break;
      }
      if (码 !== 200 && 码 !== 201) { if (码 !== 409) 出事(码); break; }
      q.况 = '已发'; q.发于 = Date.now();
      await 存队(); 画();
    }
  } catch (e) { 网 = 'off'; 错话 = '现在连不上网，点的会先存着'; 画(); }
  finally { 送着 = false; 转(); }
}
/* 有等着回话的就勤快点看，平时慢点看，切到后台就停 */
function 转() {
  clearTimeout(钟);
  if (!钥 || document.hidden) return;
  const 等 = 队.some(q => q.况 === '已发' && Date.now() - q.发于 < 180e3);
  钟 = setTimeout(async () => { await 取(); if (队.some(q => q.况 === '待发')) await 送(); 转(); }, 等 ? 3000 : 5000);
}

/* ---------------------------------------------------------------- 先按我点的显示，等电脑回话 */
const 悬 = q => q.况 === '待发' || q.况 === '已发';
function 现() {
  const s = JSON.parse(JSON.stringify({进行: 态.进行, 已结: 态.已结}));
  for (const q of 队.filter(悬)) {
    const c = q.令, all = [...s.进行, ...s.已结], d = all.find(x => x.编号 === c.编号);
    if (c.做 === '落') { s.进行.push({编号: q.号, 新: true, 等: true, 标题: c.标题, 期限: c.期限 || null, 要点: c.要点 || '', 类别: '待办', 谁办: '', 记录: [], 状态: '进行中'}); continue; }
    if (!d) continue;
    d.等 = true;
    if (c.做 === '办结') { d.状态 = '办结'; s.进行 = s.进行.filter(x => x !== d); if (!s.已结.includes(d)) s.已结.unshift(d); }
    else if (c.做 === '重开') { d.状态 = '进行中'; s.已结 = s.已结.filter(x => x !== d); if (!s.进行.includes(d)) s.进行.push(d); }
    else if (c.做 === '改期') d.期限 = c.期限 || null;
    else if (c.做 === '记') d.记录.unshift({时间: 时(c.于), 来源: '手机', 内容: c.内容, 等: true});
    else if (c.做 === '标' && d.回执) { const g = d.回执.格.find(x => x.支行 === c.支行); if (g) { g.状态 = c.状态 === '清除' ? '没见到' : c.状态; g.说明 = c.说明 || ''; g.等 = true; } }
  }
  s.进行.sort((a, b) => (a.期限 || '9999').localeCompare(b.期限 || '9999') || (a.新 ? 1 : 0) - (b.新 ? 1 : 0) || a.编号 - b.编号);
  return s;
}
const 差 = 期 => { if (!期) return null; const [y, m, d] = 期.split('-').map(Number), n = new Date(); return Math.round((new Date(y, m - 1, d) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); };
const 期话 = n => n == null ? '没定期限' : n < 0 ? `过期 ${-n} 天` : n === 0 ? '今天到期' : n === 1 ? '明天到期' : `还有 ${n} 天`;
const 期色 = n => n == null ? 'none' : n <= 0 ? 'bad' : n <= 2 ? 'warn' : '';
const 格色 = {收到: 'ok', 免报: 'ok', 没填完: 'warn', 空表: 'warn', 口头回复: 'info'};
const 叫 = c => ({办结: '办结', 重开: '重新打开', 改期: c.期限 ? `期限改到 ${c.期限.slice(5)}` : '去掉期限', 记: `记一笔：${c.内容}`, 落: '新增一件', 标: `${c.支行}：${c.状态 === '清除' ? '去掉标记' : c.状态}${c.说明 ? '，' + c.说明 : ''}`}[c.做] || c.做);
const 题 = c => c.标题 || ([...态.进行, ...态.已结].find(x => x.编号 === c.编号) || {}).标题 || `${c.编号} 号`;

/* ---------------------------------------------------------------- 画 */
const 图 = {
  列: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7l1.6 1.6L8.5 5.5M4 16l1.6 1.6 2.9-3.1M12 7.5h8M12 16.5h8"/></svg>',
  结: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M8.3 12.3l2.6 2.6 4.8-5.2"/></svg>',
  动: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9h13l-3.5-3.5M19 15H6l3.5 3.5"/></svg>',
  加: '<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M13 5.5v15M5.5 13h15"/></svg>',
  回: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.5 4.5L7 10l5.5 5.5"/></svg>',
};
function 卡(d) {
  const n = 差(d.期限), k = d.回执, 结 = d.状态 !== '进行中';
  return `<button class="card" data-a="看" data-no="${esc(d.编号)}"><div class="top">${结 ? `<span>${esc((d.结于 || '').slice(5, 10))} ${esc(d.状态)}</span>` : `<span class="due ${期色(n)}">${期话(n)}</span>${d.期限 ? `<span>${d.期限.slice(5)}</span>` : ''}`}
    <span class="r">${d.等 ? '<span class="wait">等电脑记下</span>' : `${闻.some(x => !x.读 && x.编号 === d.编号) ? '<span class="news">有变化</span> ' : ''}${esc(d.类别)}`}</span></div>
    <h3>${esc(d.标题)}</h3>${d.谁办 ? `<p>${esc(d.谁办)}</p>` : ''}
    ${k ? `<div class="seg">${k.格.map(g => `<i class="${格色[g.状态] || ''}"></i>`).join('')}</div><div class="segt">见到 ${k.收到}/${k.应收} 家</div>` : ''}</button>`;
}
const 头 = () => {
  const 久 = 态 && Date.now() - 态.更新于 > (态.心跳 + 150) * 1000;
  const 类 = 网 === 'err' ? 'err' : 网 === 'off' || 久 ? 'off' : '', 话 = 网 === 'err' ? '联动停了' : 网 === 'off' ? '没连上网' : 久 ? '电脑没开' : '联动中';
  return `<header class="bar"><div class="wrap"><h1>${esc(页 === '事项' ? '事项跟进' : 页)}<small>${态 ? `电脑 ${时(态.更新于)} 更新` : '正在取……'}</small></h1><button class="sync ${类}" data-a="刷"><i></i>${话}</button></div></header>`;
};
const 条 = () => {
  if (网 !== 'ok') return `<div class="note">${esc(错话)}</div>`;
  if (态 && Date.now() - 态.更新于 > (态.心跳 + 150) * 1000) return '<div class="note">电脑那边没开着。你点的会存在信箱里，电脑开了自动补办</div>';
  return '';
};
let 上画 = '', 上细 = '';
function 画() {
  if (!钥) return;
  const app = $('#app');
  let 体 = '';
  if (!态) 体 = `<div class="empty">${网 === 'ok' ? '正在从信箱取……' : ''}</div>`;
  else if (页 === '事项') {
    const s = 现().进行, 组 = [['已经过期', n => n != null && n < 0], ['今明两天', n => n === 0 || n === 1], ['一周内', n => n > 1 && n <= 7], ['往后', n => n > 7], ['没定期限', n => n == null]];
    体 = 组.map(([t, f]) => { const x = s.filter(d => f(差(d.期限))); return x.length ? `<div class="sec">${t} · ${x.length} 件</div>${x.map(卡).join('')}` : ''; }).join('') || '<div class="empty">现在没有要跟的事</div>';
  } else if (页 === '已办结') 体 = 现().已结.map(卡).join('') || '<div class="empty">最近两周没有办结的</div>';
  else {
    const 况 = q => q.况 === '成' ? `<span class="ok">电脑：${esc(q.话)}</span>` : q.况 === '败' ? `<span class="bad">没办成：${esc(q.话)}</span>` : q.况 === '已发' ? '<span class="go">进了信箱，等电脑来取</span>' : '<span class="go">还没发出去，有网自动发</span>';
    const 流 = [...队.map(q => ({于: q.令.于, h: `<li>${esc(叫(q.令))}<small>${esc(题(q.令))} · 我点的 ${时(q.令.于)}</small>${况(q)}</li>`})),
      ...闻.map(x => ({于: x.于, h: `<li><span class="news">电脑</span> ${esc(x.文)}<small>${esc(x.题)} · ${esc(x.时间 && x.时间.slice(0, 5) === 日().slice(5) ? x.时间.slice(6) : x.时间 || 时(x.于))}</small></li>`}))].sort((a, b) => b.于 - a.于);
    体 = (流.length ? `<ul class="log">${流.map(x => x.h).join('')}</ul>` : '<div class="empty">你点过的办成没有、电脑上有什么变化，都在这里</div>')
      + `<div class="sec">这台手机</div>${装 ? '<button class="btn wide" data-a="装">放到手机桌面</button>' : ''}<button class="btn wide" data-a="锁">锁上，下次要输密码</button><button class="btn wide txt" data-a="清">这台手机不用了，清掉配对</button>`;
  }
  const 新 = 头() + `<main class="wrap">${条()}${体}</main>${页 === '事项' && 态 ? `<button class="add" data-a="加" aria-label="新增一件">${图.加}</button>` : ''}
    <nav class="tabs"><div class="wrap">${[['事项', 图.列], ['已办结', 图.结], ['动态', 图.动]].map(([t, i]) => `<button data-a="页" data-v="${t}" class="${页 === t ? 'on' : ''}">${i}${t}${t === '动态' && 闻.some(x => !x.读) ? ` <b class="dot">${闻.filter(x => !x.读).length}</b>` : ''}</button>`).join('')}</div></nav>`;
  if (app.dataset.v !== '1' || 上画 !== 新) { const y = scrollY; app.innerHTML = 上画 = 新; app.dataset.v = '1'; scrollTo(0, y); }      // 没变化就不动，免得正点着被换掉
  画细();
}
function 找(no) { const s = 现(); return [...s.进行, ...s.已结].find(d => String(d.编号) === String(no)); }
function 画细() {
  const el = $('#sheet');
  if (看着 == null || !态) { el.hidden = true; el.innerHTML = 上细 = ''; return; }
  const d = 找(看着);
  if (!d) { 看着 = null; el.hidden = true; if (history.state && history.state.层) history.back(); return; }      // 新增的办成后换了正式编号
  const n = 差(d.期限), k = d.回执, 结 = d.状态 !== '进行中', y = el.scrollTop;
  const 新 = `<header class="bar"><div class="wrap"><button data-a="回">${图.回}返回</button><h1></h1>${d.等 ? '<span class="wait">等电脑记下</span>' : ''}</div></header>
    <main class="wrap"><div class="d-t">${esc(d.标题)}</div>
      <p class="d-m">${结 ? esc(d.状态) : `<span class="due ${期色(n)}">${期话(n)}</span>${d.期限 ? ' · ' + d.期限 : ''}`} · ${esc(d.类别)}${d.谁办 ? ' · ' + esc(d.谁办) : ''}${d.新 ? '' : ` · ${esc(d.编号)} 号`}</p>
      ${d.要点 ? `<p class="d-m d-p">${esc(d.要点)}</p>` : ''}
      ${k ? `<div class="sec">见到 ${k.收到}/${k.应收} 家</div><div class="grid">${k.格.map(g => `<button class="cell ${格色[g.状态] || ''}" data-a="格" data-b="${esc(g.支行)}" ${结 || d.新 ? 'disabled' : ''}><b>${esc(g.支行)}</b><span>${g.等 ? '等电脑记下' : esc(g.状态) + (g.共 && g.状态 !== '收到' ? ` ${g.填了}/${g.共}` : '')}${g.说明 && !g.等 && g.状态 !== '收到' ? '<br>' + esc(g.说明) : ''}</span></button>`).join('')}</div>` : ''}
      ${d.记录.length ? `<div class="sec">经过</div><ul class="log">${d.记录.map(x => `<li>${esc(x.内容)}<small>${esc(x.时间)} · ${esc(x.来源)}${x.等 ? ' · 等电脑记下' : ''}</small></li>`).join('')}</ul>` : ''}</main>
    ${d.新 ? '' : `<div class="acts"><div class="wrap ${结 ? 'one' : ''}">${结 ? '<button class="btn pri" data-a="重开">重新打开</button>' : '<button class="btn" data-a="改期">改期限</button><button class="btn" data-a="记">记一笔</button><button class="btn pri" data-a="办结">办结</button>'}</div></div>`}`;
  if (新 !== 上细) { el.innerHTML = 上细 = 新; el.scrollTop = y; }
  el.hidden = false;
}
let 说钟;
function 说(t, 坏, 久) { const el = $('#toast'); el.textContent = t; el.className = 'toast on' + (坏 ? ' bad' : ''); clearTimeout(说钟); 说钟 = setTimeout(() => el.className = 'toast', 久 || (坏 ? 5000 : 2600)); }

/* ---------------------------------------------------------------- 弹出来填的 */
let 应 = null;
function 问(题目, 副, 里, 钮, f) {
  const el = $('#dlg');
  el.innerHTML = `<form><h2>${esc(题目)}</h2><p class="s">${esc(副)}</p>${里}<div class="two"><button class="btn" type="button" data-a="算了">取消</button><button class="btn pri" type="submit">${esc(钮)}</button></div></form>`;
  if (el.hidden) history.pushState({层: 2}, '');
  el.hidden = false; 应 = f;
  const i = $('[autofocus]', el); if (i) i.focus();
}
const 期限选 = v => `<label for="qx">期限</label><input id="qx" type="date" name="期限" value="${esc(v || '')}"><div class="quick">${[['今天', 0], ['明天', 1], ['后天', 2], ['一周后', 7]].map(([t, n]) => `<button type="button" data-a="填期" data-v="${加天(n)}">${t}</button>`).join('')}<button type="button" data-a="填期" data-v="">不定期限</button></div>`;
$('#dlg').addEventListener('submit', e => {
  e.preventDefault();
  const 话 = 应(Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, v.trim()])));
  if (话) return 说(话, true);
  history.back();
});
$('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg') history.back(); });
addEventListener('popstate', () => {                       // 手机的返回键：先关弹窗，再关详情
  if (!$('#dlg').hidden) { $('#dlg').hidden = true; $('#dlg').innerHTML = ''; return; }
  if (看着 != null) { 看着 = null; 画(); }
});

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const a = b.dataset.a, no = 看着, d = no != null ? 找(no) : null;
  if (a === '页') { 页 = b.dataset.v; if (页 === '动态') 读(); scrollTo(0, 0); 画(); }
  else if (a === '刷') { 说(错话 || '正在看信箱'); await 取(); 送(); }
  else if (a === '看') { 看着 = b.dataset.no; 读(看着); history.pushState({层: 1}, ''); $('#sheet').scrollTop = 0; 画细(); }
  else if (a === '回' || a === '算了') history.back();
  else if (a === '填期') $('#qx').value = b.dataset.v;
  else if (a === '办结') 问('办结', d.标题, '<label for="n1">说明（可以不写）</label><input id="n1" name="说明" maxlength="150" autocomplete="off">', '办结', f => { 点({做: '办结', 编号: d.编号, 说明: f.说明}); });
  else if (a === '重开') 点({做: '重开', 编号: d.编号});
  else if (a === '改期') 问('改期限', d.标题, 期限选(d.期限), '改', f => { if ((f.期限 || null) === d.期限) return '期限没变'; 点({做: '改期', 编号: d.编号, 期限: f.期限}); });
  else if (a === '记') 问('记一笔', d.标题, '<label for="n1">内容</label><textarea id="n1" name="内容" maxlength="400" autofocus></textarea>', '记下', f => { if (!f.内容) return '还没写内容'; 点({做: '记', 编号: d.编号, 内容: f.内容}); });
  else if (a === '加') 问('新增一件', '电脑的事项跟进里会多出这一件', `<label for="n1">什么事</label><input id="n1" name="标题" maxlength="80" autocomplete="off" autofocus>${期限选('')}<label for="n2">要点（可以不写）</label><input id="n2" name="要点" maxlength="300" autocomplete="off">`, '落一件', f => { if (!f.标题) return '先写是什么事'; 点({做: '落', 标题: f.标题, 期限: f.期限, 要点: f.要点}); });
  else if (a === '格') {
    const g = d.回执.格.find(x => x.支行 === b.dataset.b);
    if (g.状态 === '收到' || g.状态 === '免报') return 说(`${g.支行}已经${g.状态}了`);
    问(g.支行, `${d.标题} · 现在：${g.状态}`, `<label for="n1">口头怎么说的</label><input id="n1" name="说明" maxlength="150" autocomplete="off" placeholder="比如：说周五交" value="${esc(g.状态 === '口头回复' ? g.说明 : '')}" autofocus>${g.状态 === '口头回复' ? '<div class="quick"><button type="button" data-a="去标">去掉这个标记</button></div>' : ''}`, '记口头回复',
      f => { 点({做: '标', 编号: d.编号, 支行: g.支行, 状态: '口头回复', 说明: f.说明}); });
    $('#dlg').dataset.b = g.支行;
  }
  else if (a === '去标') { 点({做: '标', 编号: d.编号, 支行: $('#dlg').dataset.b, 状态: '清除'}); history.back(); }
  else if (a === '装') { 装.prompt(); 装 = null; 画(); }
  else if (a === '锁') { await 上锁(); }
  else if (a === '清') 问('清掉配对？', '这台手机上的口令和缓存都删掉，再用要重新扫码。电脑上的事项不受影响。', '', '清掉', () => { 清掉(); });
  else if (a === '清锁') { if (confirm('清掉这台手机上的配对？再用要重新扫码。')) 清掉(); }
});
addEventListener('beforeinstallprompt', e => { e.preventDefault(); 装 = e; if (页 === '动态') 画(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(钟); else if (钥) { 验期(); 取().then(() => { 送(); 转(); }); } });
addEventListener('online', () => { if (钥) 取().then(送); });

/* ---------------------------------------------------------------- 开门 */
async function 上锁() { 钥 = null; 令牌 = ''; 态 = null; 标 = null; 队 = []; 闻 = []; 看着 = null; clearTimeout(钟); await 库(s => s.clear()).catch(() => {}); 门(); }
async function 清掉() { for (const k of ['cfg', 'state', 'queue', 'news']) 存.del(k); 配 = null; await 上锁(); }
async function 验期() { const x = await 库(s => s.get('k')).catch(() => null); if (!x || x.到 < Date.now()) 上锁(); }

async function 进(k) {
  令牌 = await 开(配.t, 'token', k);          // 密码不对，这一步就打不开
  钥 = k;
  try { 态 = await 开(JSON.parse(存.get('state')), 'state'); } catch (e) { 态 = null; }
  try { 队 = await 开(JSON.parse(存.get('queue')), 'queue'); } catch (e) { 队 = []; }
  try { 闻 = await 开(JSON.parse(存.get('news')), 'news'); } catch (e) { 闻 = []; }
  页 = '事项'; 画();
  await 取(); 送(); 转();
}
function 门(话 = '') {
  $('#sheet').hidden = true; $('#dlg').hidden = true;
  const 微信 = /MicroMessenger/i.test(navigator.userAgent);
  $('#app').dataset.v = '';
  $('#app').innerHTML = `<div class="lock"><img src="icon-192.png" alt=""><h1>事项联动</h1>${微信 ? '<p>在微信里打开用不了。点右上角，选「在浏览器打开」。</p>'
    : !配 ? '<p>这台手机还没配对。在电脑上打开「手机联动试用」，点「配对手机」，用手机扫出来的二维码。</p>'
    : `<p>输配对时定的密码。</p><form id="men"><input type="text" name="u" value="事项联动" autocomplete="username" hidden><input id="mm" type="password" autocomplete="current-password" placeholder="密码" aria-label="密码" autofocus><button class="btn pri wide" type="submit">打开</button><div class="e">${esc(话)}</div></form><button class="btn txt" data-a="清锁">这台手机不用了，清掉配对</button>`}</div>`;
  const f = $('#men');
  if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault();
    const b = $('button', f), 密 = $('#mm').value;
    if (!密) return;
    b.disabled = true; b.textContent = '正在打开……';
    try {
      const k = await 出钥(密, 配.s, 配.n);
      await 开(配.t, 'token', k);
      await 库(s => s.put({钥: k, 到: Date.now() + 免输}, 'k')).catch(() => {});
      await 进(k);
    } catch (err) { 门(err && err.name === 'OperationError' ? '密码不对' : '没打开：' + (err && err.message || err)); $('#mm').focus(); }
  };
}
(async function () {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  const 微信 = /MicroMessenger/i.test(navigator.userAgent), m = /^#p=([\w-]+)$/.exec(location.hash);
  if (m && !微信) {                            // 扫码进来：收下配对资料，马上从地址栏抹掉
    try {
      const x = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (!/^[\w.-]+\/[\w.-]+$/.test(x.r) || !x.s || !x.t || !(x.n >= 100000 && x.n <= 5e6)) throw 0;
      if (存.get('cfg') !== JSON.stringify(x)) { 存.del('state'); 存.del('queue'); 存.del('news'); await 库(s => s.clear()).catch(() => {}); }
      存.set('cfg', JSON.stringify(x));
    } catch (e) { 说('二维码不完整，重新扫一次', true); }
    history.replaceState(null, '', location.pathname);
  }
  try { 配 = JSON.parse(存.get('cfg')); } catch (e) { 配 = null; }
  if (配) {
    const x = await 库(s => s.get('k')).catch(() => null);
    if (x && x.到 > Date.now()) { try { return await 进(x.钥); } catch (e) { 钥 = null; } }
  }
  门();
})();
