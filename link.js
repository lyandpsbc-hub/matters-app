'use strict';
/* 有数 · 网页版的收发
   信箱里 state.json 由电脑写、这里读；这里每点一下就往 inbox/ 放一个新文件，电脑办完会删。
   内容全程是密文，用打开时输的密码解；页面和仓库里都没有明文。安卓版不用这个文件，收发在应用后台里。 */
const 存 = {get: k => localStorage.getItem('mlink.' + k), set: (k, v) => localStorage.setItem('mlink.' + k, v), del: k => localStorage.removeItem('mlink.' + k)};
const 免输 = 12 * 3600e3;             // 输过一次密码，这台手机上 12 小时内不用再输
let 配 = null, 钥 = null, 令牌 = '', 态 = null, 队 = [], 闻 = [];
let 数 = null, 数静 = false, 数坏 = 0;     // 数＝经营数（data.json）；数静＝刚配对，头一回不提醒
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
  const p = await crypto.subtle.decrypt({name: 'AES-GCM', iv: u8(b.iv), additionalData: enc.encode(签)}, k, u8(b.ct));
  return JSON.parse(b.z ? await new Response(new Blob([p]).stream().pipeThrough(new DecompressionStream('gzip'))).text() : dec.decode(p));      // z＝电脑上先压过再锁的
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
  错话 = 码 === 401 ? '信箱口令过期了，在电脑的工作台里点「换口令」，再扫一次码' : 码 === 403 || 码 === 429 ? 'GitHub 让歇一会儿，过几分钟自动再试' : `信箱打不开（${码}）`;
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
      const 前 = 态; await 换令牌(新);
      标 = r.headers.get('ETag'); 网 = 'ok'; 错话 = '';
      态 = 新; 存.set('state', JSON.stringify(盒));
      await 对账();
      await 比(前);
    }
    if (用 === 钥 && 网 === 'ok') await 取数();
  } catch (e) { 网 = 'off'; 错话 = '现在连不上网，点的会先存着'; }
  finally { 忙 = false; 画(); }
}
/* 经营数：state.json 里带着版本号，变了才来取。取不到不影响事项，过一会儿再试 */
async function 取数() {
  const 要 = 态 && 态.数;
  if (要 === '' && 数 && 数.线) { 数 = {响: 数.响}; 存.set('data', JSON.stringify(await 锁(数, 'data'))); }      // 电脑上停了：数清掉，只记着上回响到哪天
  if (!要 || 数 && 数.版 === 要 || Date.now() - 数坏 < 8000) return;
  const 用 = 钥; let 盒, 新;
  try { const r = await 调('GET', '/contents/data.json', null, {Accept: 'application/vnd.github.raw+json'}); 盒 = r.ok ? await r.json() : null; 新 = 盒 && await 开(盒, 'data'); } catch (e) { 新 = null; }
  if (用 !== 钥) return;
  if (!新 || 新.版 !== 要) { 数坏 = Date.now(); return; }
  const 响 = !数静 && 新.响 && 新.响 !== (数 && 数.响); 数 = 新; 数静 = false; 存.set('data', JSON.stringify(盒));
  if (!响) return;
  闻.forEach(x => { if (x.编号 === 数号) x.读 = true; });
  const x = [{于: Date.now(), 时间: '', 题: 新.话, 文: 新.题, 编号: 数号, 读: false}]; 闻 = [...闻, ...x].slice(-40); await 存闻(); setTimeout(() => { if (钥) 来消息(x); }, 0);
}
/* 电脑换了一把新口令，会跟着事项一起锁好送来，这里悄悄换上，不用重新扫码 */
async function 换令牌(新) {
  const t = 新.令牌; delete 新.令牌;
  if (!t || t === 令牌) return;
  令牌 = t; 配 = {...配, t: await 锁(t, 'token')}; 存.set('cfg', JSON.stringify(配));
}
async function 对账() {
  const 回 = new Map(态.回.map(x => [x.号, x]));
  let 变 = false;
  for (const q of 队) {
    const x = 回.get(q.号);
    if (q.况 === '已发' && !x && 态.更新于 > q.发于 + 120e3) { q.况 = '待发'; q.发自 = 0; 变 = true; }      // 电脑看过信箱却没见着这条：再发一次，电脑按号认，不会办两遍
    if (!x || q.况 === '成' || q.况 === '败') continue;
    q.况 = x.好 ? '成' : '败'; q.话 = x.话; q.办于 = x.于; 变 = true;
    if (!x.好) 说(`没办成：${x.话}`, {坏: true});
  }
  if (变) await 存队();
}
/* 跟上一份比，挑出不是我在手机上点的变化。隔几个小时再打开，也是跟上次看到的比 */
async function 比(前) {
  if (!前) return;
  if (前.代 !== 态.代) {                               // 整批换过：合成一条说，不一件件报
    闻 = [{于: Date.now(), 时间: '', 题: `现在一共 ${态.进行.length} 件在跟`, 文: '事项换成了新的一批', 编号: '', 读: false}]; await 存闻(); const x = 闻; setTimeout(() => { if (钥) 来消息(x); }, 0); return;
  }
  const 旧 = new Map([...前.进行, ...前.已结].map(d => [d.编号, d])), 新 = [], 同 = (a, b) => a.时间 === b.时间 && a.来源 === b.来源 && a.内容 === b.内容;
  for (const d of [...态.进行, ...态.已结]) {
    const o = 旧.get(d.编号), 加 = (文, 时间) => 新.push({于: Date.now(), 时间, 题: d.标题, 文, 编号: d.编号, 读: String(看着) === String(d.编号)});
    if (!o || o.标题 !== d.标题 && o.建于 !== d.建于) { if (d.来源 !== '手机' && !队.some(q => q.令.做 === '落' && q.令.标题 === d.标题)) 加('新增的一件', ''); continue; }
    let k = d.记录.findIndex((x, i) => o.记录.length && 同(x, o.记录[0]) && d.记录.slice(i).every((y, j) => !o.记录[j] || 同(y, o.记录[j])));
    if (k < 0) k = o.记录.length ? 0 : d.记录.length;            // 上次那条找不着了＝电脑上整个重建过，不逐条说
    for (const x of d.记录.slice(0, k).reverse()) if (x.来源 !== '手机') 加(x.内容, x.时间);
  }
  if (!新.length) return;
  闻 = [...闻, ...新].slice(-40); await 存闻();
  setTimeout(() => { if (钥) 来消息(新); }, 0);
}
async function 存闻() { 存.set('news', JSON.stringify(await 锁(闻, 'news'))); }
function 读(no) { let 变 = false; for (const x of 闻) if (!x.读 && (no == null || String(x.编号) === String(no))) x.读 = 变 = true; if (变) 存闻(); }
async function 存队() { 队 = 队.slice(-40); 存.set('queue', JSON.stringify(await 锁(队, 'queue'))); }

/* 延＝晚几毫秒再发，这段时间里还能撤 */
function 点(令, 延 = 0) {
  const 于 = Date.now(), 号 = `${于}-${[...crypto.getRandomValues(new Uint8Array(6))].map(x => x.toString(16).padStart(2, '0')).join('')}`;
  队.push({号, 令: {...令, 于}, 况: '待发', 话: '', 发自: 于 + 延});
  存队().then(() => 延 ? setTimeout(送, 延 + 50) : 送()); 画();
  return 号;
}
async function 送() {
  if (送着 || !钥) return;
  送着 = true;
  try {
    let q;
    while ((q = 队.find(x => x.况 === '待发' && !(x.发自 > Date.now())))) {
      q.在发 = true;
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

const 后端 = {
  原生: false, 能装: false,
  看: () => ({开了: !!钥, 态, 队, 闻, 网, 错话, 数: 数 && 数.线 ? 数 : null, 设: {外观: 存.get('look') || '自动', 皮肤: 存.get('skin') || '绿', 数排: 存.get('sort') || '支行', 版本: '网页版 3.3'}}),
  点, 读, 栏: 色 => { $('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue(色 === '绿' ? '--deep' : '--bg').trim(); },
  async 撤(号) { const i = 队.findIndex(q => q.号 === 号 && q.况 === '待发' && !q.在发); if (i < 0) return false; 队.splice(i, 1); await 存队(); return true; },
  async 刷() { await 取(); 送(); },
  设(k, v) { if (k === '外观') 存.set('look', v); else if (k === '皮肤') 存.set('skin', v); else if (k === '数排') 存.set('sort', v); },
  锁: () => 上锁(), 清: () => 清掉(), 震() {}, 去() {},
  装() { if (装) { 装.prompt(); 装 = null; 后端.能装 = false; 画(); } },
  门点(a) { if (a === '清' && confirm('清掉这台手机上的配对？再用要重新扫码。')) 清掉(); else if (a === '应用') location.href = 'intent://pair' + 链 + '#Intent;scheme=matters;package=cn.local.matters;end'; },
};
addEventListener('beforeinstallprompt', e => { e.preventDefault(); 装 = e; 后端.能装 = true; 画(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(钟); else if (钥) { 验期(); 取().then(() => { 送(); 转(); }); } });
addEventListener('online', () => { if (钥) 取().then(送); });

/* ---------------------------------------------------------------- 开门 */
let 链 = '';
async function 上锁() { while (收层()); 钥 = null; 令牌 = ''; 态 = null; 标 = null; 数 = null; 队 = []; 闻 = []; clearTimeout(钟); await 库(s => s.clear()).catch(() => {}); 门(); }
async function 清掉() { for (const k of ['cfg', 'state', 'queue', 'news', 'data']) 存.del(k); 配 = null; await 上锁(); }
async function 验期() { const x = await 库(s => s.get('k')).catch(() => null); if (!x || x.到 < Date.now()) 上锁(); }
async function 进(k) {
  令牌 = await 开(配.t, 'token', k);          // 密码不对，这一步就打不开
  钥 = k;
  try { 态 = await 开(JSON.parse(存.get('state')), 'state'); delete 态.令牌; } catch (e) { 态 = null; }
  try { 队 = (await 开(JSON.parse(存.get('queue')), 'queue')).map(q => ({...q, 在发: false})); } catch (e) { 队 = []; }
  try { 闻 = await 开(JSON.parse(存.get('news')), 'news'); } catch (e) { 闻 = []; }
  try { 数 = await 开(JSON.parse(存.get('data')), 'data'); } catch (e) { 数 = null; } 数静 = !态;
  页 = '今天'; 上画 = ''; 画();
  await 取(); 送(); 转();
}
function 门(话 = '') {
  const 微信 = /MicroMessenger/i.test(navigator.userAgent);
  上画 = ''; 后端.栏('绿');
  $('#app').innerHTML = `<div class="gate"><div class="lg0"><img src="icon-192.png" alt=""><h1>有数</h1>${微信 ? '<p>在微信里打开用不了。点右上角，选「在浏览器打开」。</p>'
    : !配 ? '<p>这台手机还没配对</p><ol><li>在电脑上打开工作台的「事项跟进」页</li><li>点「配对手机」，出来一张二维码</li><li>用手机相机扫它，别用微信扫</li></ol>' : '<p>输配对时定的密码</p>'}</div>
    ${微信 || !配 ? '<div class="do"></div>' : `<form id="men"><input type="text" name="u" value="有数" autocomplete="username" hidden><input class="in" id="mm" type="password" autocomplete="current-password" placeholder="密码" aria-label="密码"><button class="btn" type="submit">打开</button><div class="e">${esc(话)}</div>${链 && /Android/i.test(navigator.userAgent) ? '<button type="button" class="btn txt" data-a="门应用">装过应用的，点这里在应用里打开</button>' : ''}<button type="button" class="btn txt" data-a="门清">这台手机不用了，清掉配对</button></form>`}</div>`;
  const f = $('#men');
  if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault();
    const b = $('button', f), 密 = $('#mm').value;
    if (!密) return;
    b.disabled = true; b.textContent = '正在打开';
    try {
      const k = await 出钥(密, 配.s, 配.n);
      await 开(配.t, 'token', k);
      await 库(s => s.put({钥: k, 到: Date.now() + 免输}, 'k')).catch(() => {});
      await 进(k);
    } catch (err) { 门(err && err.name === 'OperationError' ? '密码不对' : '没打开：' + (err && err.message || err)); $('#mm').focus(); }
  };
}
(async function () {
  上色();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  const 微信 = /MicroMessenger/i.test(navigator.userAgent), m = /^#p=([\w-]+)$/.exec(location.hash);
  if (m && !微信) {                            // 扫码进来：收下配对资料，马上从地址栏抹掉
    try {
      const x = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (!/^[\w.-]+\/[\w.-]+$/.test(x.r) || !x.s || !x.t || !(x.n >= 100000 && x.n <= 5e6)) throw 0;
      const 原 = JSON.parse(存.get('cfg') || '{}');
      if (原.s !== x.s || 原.r !== x.r) { 存.del('state'); 存.del('queue'); 存.del('news'); 存.del('data'); await 库(s => s.clear()).catch(() => {}); }
      存.set('cfg', JSON.stringify(x)); 链 = '?p=' + m[1];
    } catch (e) { 说('二维码不完整，重新扫一次', {坏: true}); }
    history.replaceState(null, '', location.pathname);
  }
  try { 配 = JSON.parse(存.get('cfg')); } catch (e) { 配 = null; }
  if (配) {
    const x = await 库(s => s.get('k')).catch(() => null);
    if (x && x.到 > Date.now()) { try { return await 进(x.钥); } catch (e) { 钥 = null; } }
  }
  门();
})();
