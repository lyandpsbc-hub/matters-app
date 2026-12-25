'use strict';
/* 有数 · 「数据」页。顶上一排页签：总览在这个文件里，其余各页是电脑展示台搬来的，在 board.js。
   总览：选一家、选一个指标，上面看走势，下面各家比；选了支行，中间多出这家的几块数。
   余额、净增、不良率、专项四个写在这里，另外的指标（D.更）怎么算、怎么摆都写在送来的内容里。数是电脑算好送来的（后端.看().数）
   金额一律万元；全行的大数换成亿 */
const 数号 = '#数据', 指们 = ['余额', '净增', '不良率', '专项'], 段们 = {近一月: 31, 近三月: 92, 今年: 0};
let 数家 = '全行', 数指 = '余额', 数段 = '今年', 榜项 = {}, 图态 = null, 数页 = '总览', 多开 = false;      // 多开＝另外几个指标展开了没有
const 千 = (v, n = 0) => Math.abs(v).toLocaleString('zh-CN', {minimumFractionDigits: n, maximumFractionDigits: n});
const 负 = v => v < 0 ? '−' : '', 正负 = v => v > 0 ? '+' : v < 0 ? '−' : '';
const 钱 = (v, 家) => 家 === '全行' && Math.abs(v) >= 1e4 ? [千(v / 1e4, 2), '亿'] : [Math.abs(v).toLocaleString('zh-CN', {maximumFractionDigits: Math.abs(v) >= 100 ? 0 : 1}), '万'];
const 钱字 = (v, 家, 号 = 负) => v == null ? '—' : 号(v) + 钱(v, 家).join(' ');
const 点字 = v => v == null ? '—' : `${正负(+v.toFixed(2))}${千(v, 2)} 个百分点`;
const 型字 = (v, 型, 家, 号 = 负) => v == null ? '—' : 型 === '率' ? 千(v, 2) + '%' : 型 === '点' ? 点字(v) : 型 === '户' ? `${号(v)}${千(v)} 户` : 钱字(v, 家, 号);
const 更的 = (D, k) => (D.更 || []).find(x => x.键 === k);
const 短日 = s => s ? `${+s.slice(5, 7)}-${+s.slice(8)}` : '';
const 有数 = v => v.闻.some(x => !x.读 && x.编号 === 数号);

/* 一家的几个数：线＝走势里某天的值，比＝跟某个基准日比 */
function 数口(D, 家) {
  const 线 = (k, d) => { const L = D.线[k], i = d ? L.日.indexOf(d) : L.日.length - 1; return i < 0 ? null : L.值[家][i]; };
  const 比 = (k, 基) => { const b = D.比[k][基], z = b ? 线(k, b) : null; return z == null ? null : 线(k) - z; };
  const 率 = d => { const a = 线('不良', d), b = 线('余额', d); return b ? a / b * 100 : null; };
  const 率比 = 基 => { const b = D.比.不良[基], z = b ? 率(b) : null, a = 率(); return z == null || a == null ? null : a - z; };
  /* 送来的算法：线＝某天的值，率＝前÷后，比＝跟基准日比，增＝今年累计数的增量（跨了年就从头算），差率＝率的变化 */
  const 值 = ([法, a, b, c], d) => {
    if (!D.线[a]) return null;
    if (法 === '线') return 线(a, d);
    if (法 === '率') { const x = 线(a, d), y = 线(b, d); return x == null || !y ? null : x / y * 100; }
    const z = D.比[a][法 === '差率' ? c : b]; if (!z) return null;
    if (法 === '比') return 比(a, b);
    if (法 === '增') return z.slice(0, 4) === D.线[a].日.at(-1).slice(0, 4) ? 比(a, b) : 线(a);
    const p = 值(['率', a, b]), q = 值(['率', a, b], z); return p == null || q == null ? null : p - q;
  };
  return {线, 比, 率, 率比, 值, 增: D.净增 ? D.净增.行[家] : null, 融: D.融 ? D.融.行[家] : null};
}
/* 一个指标：大数、三个小格（[名, 字, 不好, 小注]）、方块上那一行 */
function 指标(D, 家, k) {
  const s = 数口(D, 家), b = D.比, 元 = v => { const [a, u] = 钱(v, 家); return [负(v) + a, u + '元']; };
  if (k === '余额') { const 今 = s.比('余额', '年初'); return {名: '贷款余额', 大: 元(s.线('余额')), 日: D.日,
    格: [['上一份', '比上次'], ['上月末', '比上月末'], ['年初', '比年初']].map(([z, t]) => { const v = s.比('余额', z); return [t, 钱字(v, 家, 正负), v < 0, 短日(b.余额[z])]; }), 行: ['今年 ' + 钱字(今, 家, 正负), 今 < 0]}; }
  if (k === '净增') { const n = s.增; if (!n) return {名: '本月净增', 大: ['—', ''], 日: '', 格: [], 行: ['这次没取到', false]};
    return {名: '本月净增', 大: 元(n[0]), 日: D.净增.日, 坏: n[0] < 0, 格: [['最近一次', 钱字(n[1], 家, 正负), n[1] < 0, `${短日(D.净增.从)} 到 ${短日(D.净增.到)}`], ['今年净增', 钱字(n[2], 家, 正负), n[2] < 0, ''], ['本月处置', 钱字(n[3], 家), false, '没算进净增']], 行: ['最近一次 ' + 钱字(n[1], 家, 正负), n[1] < 0]}; }
  if (k === '不良率') { const r = s.率(), m = s.率比('上月末'), y = s.率比('年初'), 升 = v => v != null && +v.toFixed(2) > 0; return {名: '不良率', 大: r == null ? ['—', ''] : [千(r, 2), '%'], 日: D.日,
    格: [['不良余额', 钱字(s.线('不良'), 家), false, ''], ['比上月末', 点字(m), 升(m), 短日(b.不良.上月末)], ['比年初', 点字(y), 升(y), 短日(b.不良.年初)]], 行: ['比上月末 ' + (m == null ? '—' : 正负(+m.toFixed(2)) + 千(m, 2)), 升(m)]}; }
  const g = 更的(D, k); if (g) {
    const v = s.值(g.式), 基 = f => D.比[f[1]] && D.比[f[1]][f[0] === '差率' ? f[3] : f[2]], 坏 = (x, z) => x != null && !!z && (z > 0 ? x < 0 : +x.toFixed(2) > 0);
    const 格 = g.格.map(([t, f, 型, z]) => { const x = s.值(f), 变 = /比|增|差率/.test(f[0]); return [t, 型字(x, 型, 家, 变 && f[0] !== '增' ? 正负 : 负), 坏(x, z), 变 ? 短日(基(f)) : '']; });
    return {名: esc(g.名), 大: v == null ? ['—', ''] : g.型 === '率' ? [千(v, 2), '%'] : g.型 === '户' ? [千(v), '户'] : 元(v), 日: D.线[g.式[1]].日.at(-1), 格, 行: [`${格[0][0]} ${格[0][1]}`, 格[0][2]]};
  }
  const m = s.比('融余', '上月末'), 完 = s.融 && s.融[0] != null ? s.融[0] * 100 : null;
  return {名: D.名 + '余额', 大: 元(s.线('融余')), 日: D.线.融余.日.at(-1), 格: [['年日均', 钱字(s.线('融均'), 家), false, ''], ['考核完成率', 完 == null ? '—' : 千(完, 1) + '%', !D.融?.暂 && 完 != null && 完 < 100, D.融?.暂 ? '新目标还没填' : ''], ['比上月末', 钱字(m, 家, 正负), m < 0, 短日(b.融余.上月末)]], 行: ['年日均 ' + 钱字(s.线('融均'), 家), false]};
}

/* ================================================================ 走势 */
const 毫 = s => 解日(s).getTime();
/* 整数刻度：从大步子往小试，够三条就停 */
function 刻度(lo, hi) {
  const p = 10 ** Math.floor(Math.log10(hi - lo || 1)); let q, 出;
  for (const x of [5, 2.5, 2, 1, .5, .25, .2, .1]) { q = x * p; 出 = []; for (let i = Math.ceil(lo / q - 1e-9); i * q <= hi + q * 1e-6; i++) 出.push(i * q); if (出.length >= 3) break; }
  return {q, 出};
}
const 几位 = q => [0, 1, 2].find(n => Math.abs(q * 10 ** n - Math.round(q * 10 ** n)) < 1e-6) ?? 3;      // 步子是 2.5 就得留一位，不能把 72.5 写成 73
const 轴字 = (v, q, 型, 大) => 型 === '户' ? 千(v, 几位(q)) : 型 === '率' ? 千(v, 几位(q)) + '%' : 大 ? 负(v) + (v ? 千(v / 1e4, 几位(q / 1e4)) + ' 亿' : '0') : 负(v) + (v ? 千(v, 几位(q)) + ' 万' : '0');
/* 要画的点：[{日, 值们, 字}]。净增画每个月，别的画每一份 */
function 点们(D, 家, k) {
  const s = 数口(D, 家);
  if (k === '净增') {
    const 末 = {}; for (const d of D.线.余额.日) 末[d.slice(0, 7)] = d;
    const x = Object.values(末).sort(), 出 = [], 月 = d => +d.slice(5, 7);
    for (let i = 1; i < x.length; i++) { const a = 月(x[i - 1]) % 12 + 1, b = 月(x[i]); 出.push({日: x[i], 短: a === b ? `${b}月` : `${a}-${b}月`, 值: [s.线('余额', x[i]) - s.线('余额', x[i - 1])], 未完: i === x.length - 1 && x[i] !== 日(new Date(+x[i].slice(0, 4), b, 0))}); }
    return 出.slice(-12);
  }
  const g = 更的(D, k), 键 = g ? [g.式[1]] : {余额: ['余额'], 不良率: ['不良'], 专项: ['融余', '融均']}[k], 全 = D.线[键[0]].日, 日们 = g && g.累 ? 全.filter(d => d.slice(0, 4) === 全.at(-1).slice(0, 4)) : 全, 天 = 段们[数段];
  const 起 = 天 ? 日(new Date(毫(日们.at(-1)) - 天 * 864e5)) : D.比[键[0]].年初 || 日们[0];
  return 日们.filter(d => d >= 起).map(d => ({日: d, 值: g ? [s.值(g.式, d)] : k === '不良率' ? [s.率(d)] : 键.map(x => s.线(x, d))})).filter(p => p.值.every(x => x != null));
}
function 走势(D, 家, k) {
  const W = Math.max(250, Math.min(innerWidth, 640) - 64), H = 172, 顶 = 16, 底 = H - 24, 点 = 点们(D, 家, k), g = 更的(D, k), 型 = g ? g.型 : k === '不良率' ? '率' : '钱', 名 = g ? [g.名] : k === '专项' ? ['时点余额', '年日均'] : [k === '不良率' ? '不良率' : k === '净增' ? '余额变动' : '贷款余额'];
  图态 = null;
  if (点.length < 2) return `<div class="ct no">走势要两份以上的数才画得出来</div>`;
  const 全 = 点.flatMap(p => p.值), 柱 = k === '净增'; let lo = Math.min(...全), hi = Math.max(...全); if (柱) { lo = Math.min(0, lo); hi = Math.max(0, hi); } const 垫 = (hi - lo || Math.abs(hi) || 1) * .07; if (!柱 || lo < 0) lo -= 垫; if (!柱 || hi > 0) hi += 垫;
  const {q, 出} = 刻度(lo, hi), 大 = 型 === '钱' && Math.max(Math.abs(lo), Math.abs(hi)) >= 1e4 && 家 === '全行', Y = v => 底 - (v - lo) / (hi - lo) * (底 - 顶), 写 = v => 型 === '钱' ? 钱字(v, 家, 柱 ? 正负 : 负) + '元' : 型字(v, 型, 家);
  const f = x => x.toFixed(1); let 画 = 出.map(t => `<line x1="0" x2="${W}" y1="${f(Y(t))}" y2="${f(Y(t))}" class="${柱 && !t ? 'z' : 'gl'}"/>`).join(''), 字 = 出.map(t => `<text x="0" y="${f(Y(t) - 4)}">${轴字(t, q, 型, 大)}</text>`).join('');
  const 左 = Math.ceil(Math.max(...出.map(t => 轴字(t, q, 型, 大).length)) * 6.4) + 12;
  if (柱) {
    const w = (W - 左) / 点.length, b = Math.min(20, w - 6), 零 = Y(0);
    点.forEach((p, i) => { const x = 左 + w * i + (w - b) / 2, y = Y(p.值[0]), h = Math.max(1.5, Math.abs(y - 零)), r = Math.min(4, h), 上 = p.值[0] >= 0;
      画 += `<path class="${上 ? 's0' : 'ng'}${p.未完 ? ' un' : ''}" d="${上 ? `M${f(x)} ${f(零)}V${f(零 - h + r)}q0 ${-r} ${r} ${-r}h${f(b - 2 * r)}q${r} 0 ${r} ${r}V${f(零)}z` : `M${f(x)} ${f(零)}V${f(零 + h - r)}q0 ${r} ${r} ${r}h${f(b - 2 * r)}q${r} 0 ${r} ${-r}V${f(零)}z`}"/>`;
      if (点.length < 8 || !(i % 2) || i === 点.length - 1 && 点.length % 2) 字 += `<text x="${f(左 + w * (i + .5))}" y="${H - 6}" text-anchor="middle">${p.短}</text>`; p.x = 左 + w * (i + .5); });
  } else {
    const a = 毫(点[0].日), z = 毫(点.at(-1).日), X = d => (毫(d) - a) / (z - a || 1) * (W - 8 - 左) + 左; 点.forEach(p => p.x = X(p.日));
    for (let j = 点[0].值.length - 1; j >= 0; j--) {
      const d = 点.map((p, i) => `${i ? 'L' : 'M'}${f(p.x)} ${f(Y(p.值[j]))}`).join('');
      if (点[0].值.length === 1) 画 += `<path class="ar" d="${d}L${f(点.at(-1).x)} ${底}L${f(点[0].x)} ${底}z"/>`;
      画 += `<path class="ln s${j}" d="${d}"/><circle class="dt0 ${点[0].值.length === 1 ? 'one0' : 's' + j}" cx="${f(点.at(-1).x)}" cy="${f(Y(点.at(-1).值[j]))}" r="5"/>`;
    }
    if (z - a > 130 * 864e5) { const t = new Date(a); t.setDate(1); t.setMonth(t.getMonth() + 1); const 首 = []; for (; t.getTime() <= z; t.setMonth(t.getMonth() + 1)) 首.push(new Date(t)); const 步 = Math.ceil(首.length / 6); 首.filter((_, i) => !((i + 1) % 步)).forEach(d => { const x = X(日(d)); if (x < W - 14) 字 += `<text x="${f(x)}" y="${H - 6}" text-anchor="middle">${d.getMonth() + 1}月</text>`; }); }
    else [0, 1 / 3, 2 / 3, 1].forEach((r, i) => { const d = new Date(a + (z - a) * r); 字 += `<text x="${f(左 + (W - 8 - 左) * r)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === 3 ? 'end' : 'middle'}">${d.getMonth() + 1}-${d.getDate()}</text>`; });
  }
  图态 = {W, 柱, 点: 点.map(p => ({x: p.x, 头: 柱 ? p.短 + (p.未完 ? `，到 ${短日(p.日)}` : '') : `${月日(p.日)}`, 行: p.值.map((v, j) => [名[j], 写(v), Y(v), j])}))};
  return `<div class="ct" data-n="${点.length}"><svg width="${W}" height="${H}" role="img" aria-label="${esc(名.join('、'))}走势，从${月日(点[0].日)}到${月日(点.at(-1).日)}">${画}${字}<g class="xh"></g></svg><div class="tip"></div></div>`;
}
/* 手指在图上划，竖线跟着走 */
let 划着 = false, 划钟;
function 划(e) {
  const c = $('.ct[data-n]'); if (!c || !图态) return; const x = e.clientX - c.getBoundingClientRect().left; let i = 0, 近 = 1e9; 图态.点.forEach((p, k) => { const d = Math.abs(p.x - x); if (d < 近) { 近 = d; i = k; } });
  const p = 图态.点[i], t = $('.tip', c); if (c.dataset.i !== String(i)) { if (划着) 后端.震(0); c.dataset.i = i; }
  $('.xh', c).innerHTML = `<line x1="${p.x}" x2="${p.x}" y1="8" y2="148"/>` + (图态.柱 ? '' : p.行.map(r => `<circle class="dt0 s${r[3]}" cx="${p.x}" cy="${r[2]}" r="5"/>`).join(''));
  t.innerHTML = `<small>${esc(p.头)}</small>${p.行.map(r => `<div>${p.行.length > 1 ? `<i class="s${r[3]}"></i>` : ''}<b>${esc(r[1])}</b>${p.行.length > 1 ? `<span>${esc(r[0])}</span>` : ''}</div>`).join('')}`;
  t.classList.add('on'); const w = t.offsetWidth; t.style.transform = `translateX(${Math.max(0, Math.min(图态.W - w, p.x > 图态.W / 2 ? p.x - w - 10 : p.x + 10))}px)`;
}
const 划完 = 久 => { clearTimeout(划钟); 划钟 = setTimeout(() => { const c = $('.ct[data-n]'); if (c) { $('.xh', c).innerHTML = ''; $('.tip', c).classList.remove('on'); delete c.dataset.i; } }, 久); };
document.addEventListener('pointerdown', e => { if (!e.target.closest('.ct[data-n]')) return; clearTimeout(划钟); 划着 = 手 = true; 划(e); });
document.addEventListener('pointermove', e => { if (划着) 划(e); else if (e.pointerType === 'mouse') { if (e.target.closest && e.target.closest('.ct[data-n]')) { clearTimeout(划钟); 划(e); } else if ($('.tip.on')) 划完(0); } });
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => { if (划着) { 划着 = false; 划完(n === 'pointerup' ? 2600 : 0); 放手(); } });
addEventListener('resize', () => { if (页 === '数据' && document.activeElement?.tagName !== 'INPUT') 画(); });

/* ================================================================ 17 家比 */
const 榜们 = {
  余额: [['贷款余额', '万元', s => s.线('余额'), 0]],
  净增: [['本月', '万元', s => s.增 && s.增[0], 0, 1], ['最近一次', '万元', s => s.增 && s.增[1], 0, 1], ['今年', '万元', s => s.增 && s.增[2], 0, 1]],
  不良率: [['不良率', '%', s => s.率(), 2], ['不良余额', '万元', s => s.线('不良'), 0], ['比年初', '百分点', s => s.率比('年初'), 2, -1]],
  专项: [['时点余额', '万元', s => s.线('融余'), 0], ['年日均', '万元', s => s.线('融均'), 0], ['考核完成率', '%', s => s.融 && s.融[0] != null ? s.融[0] * 100 : null, 1, 0, 100], ['比上月末', '万元', s => s.比('融余', '上月末'), 0, 1]],
};
function 榜(D, v) {
  const g = 更的(D, 数指), 组 = g ? g.榜.map(([t, 位, f, 小, 号]) => [esc(t), 位, s => s.值(f), 小, 号]) : 榜们[数指], n = Math.min(榜项[数指] || 0, 组.length - 1), [名, 位, 取, 小数, 号, 线] = 组[n], 高低 = v.设.数排 === '高低';
  let 行 = D.家.slice(1).map(b => [b, 取(数口(D, b))]); const 总 = 取(数口(D, '全行')), 值 = 行.map(x => x[1]).filter(x => x != null);
  if (高低) 行.sort((a, b) => (b[1] ?? -1e15) - (a[1] ?? -1e15));
  const lo = Math.min(0, ...值), hi = Math.max(线 || 0, 0, ...值), 幅 = hi - lo || 1, 比 = x => ((x - lo) / 幅 * 100).toFixed(2), 坏 = x => 号 && (号 > 0 ? x < 0 : x > 0), 写 = x => x == null ? '—' : (号 ? 正负(+x.toFixed(小数)) : 负(x)) + 千(x, 小数);
  const 条 = x => x == null ? '' : `<svg class="bb" width="100%" height="24" aria-hidden="true"><rect x="${比(Math.min(0, x))}%" y="7" width="${Math.max(.5, Math.abs(x) / 幅 * 100).toFixed(2)}%" height="10" rx="3" class="${坏(x) ? 'ng' : 位 === '%' && !号 && !线 ? 'am' : 's'}"/>${lo < 0 ? `<line x1="${比(0)}%" x2="${比(0)}%" y1="0" y2="24"/>` : ''}${线 ? `<line class="rf" x1="${比(线)}%" x2="${比(线)}%" y1="0" y2="24"/>` : ''}</svg>`;
  return `<div class="sec">${D.家.length - 1} 家支行<small>单位：${位}</small><button data-a="数排">${高低 ? '从高到低' : '支行顺序'} ⇅</button></div>
    ${组.length > 1 ? `<div class="chips">${组.map((x, i) => `<button class="chip ${i === n ? 'on' : ''}" data-a="榜项" data-v="${i}">${x[0]}</button>`).join('')}</div>` : ''}
    <div class="rank">${行.map(([b, x], i) => `<button class="rk ${b === 数家 ? 'me' : ''}" data-a="数家" data-v="${esc(b)}"><span class="n">${高低 ? `<small>${i + 1}</small>` : ''}${esc(b)}</span><span class="w">${条(x)}</span><b>${写(x)}</b></button>`).join('')}
      <button class="rk all ${数家 === '全行' ? 'me' : ''}" data-a="数家" data-v="全行"><span class="n">全行</span><span class="w">${线 ? `虚线是 ${线}%` : 位 === '万元' ? `${D.家.length - 1} 家合计` : 位 === '户' ? '' : '全行平均'}</span><b>${写(总)}</b></button></div>`;
}

/* ================================================================ 整页 */
function 数据页(v) {
  const D = v.数;
  if (!D) return `<div class="top"><div><h1>数据</h1><p>余额、净增、不良率</p></div></div><main>${话条(v)}${v.态 && v.态.数 && v.网 === 'ok' ? '<div class="sk"></div><div class="sk"></div>' : 空('数', '还没有数', v.态 && v.态.数 === '' ? '电脑上把「送经营数」停了。要看，在工作台「事项跟进」的「手机联动」设置里打开' : '电脑上的工具跑完，全行和各支行的数会自己到这里')}</main>`;
  if (!D.家.includes(数家)) 数家 = '全行';
  const 板 = D.板 || [], 第 = 板.findIndex(p => p.名 === 数页), 签条 = 板.length ? `<div class="dn" data-x="dn">${['总览', ...板.map(p => p.名)].map((x, i) => `<button data-a="数页" data-v="${esc(x)}" class="${i === 第 + 1 ? 'on' : ''}">${esc(x)}</button>`).join('')}</div>` : '';
  if (第 >= 0) { const [主, 体] = 板页(D, 第); return `<div class="hero dh dp"><div class="r1"><h1>数据</h1>${主 ? `<span class="as">截至 ${+主.slice(0, 2)}月${+主.slice(3)}日</span>` : ''}</div>${签条}</div><main class="body">${话条(v)}${体}</main>`; }
  if (!指们.includes(数指) && !更的(D, 数指)) 数指 = '余额';
  const 全指 = [...指们, ...(D.更 || []).map(x => x.键)], 露 = 多开 || 全指.indexOf(数指) > 5 ? 全指 : 全指.slice(0, 6);
  const k = 指标(D, 数家, 数指), 柱 = 数指 === '净增', i = D.家.indexOf(数家);
  const 例 = 数指 === '专项' ? '<i class="s0"></i>时点余额<i class="s1"></i>年日均' : 柱 ? '每月余额变动，含处置' : '';
  return `<div class="hero dh"><div class="r1"><h1>数据</h1><div class="who"><button class="ib" data-a="数翻" data-v="-1" aria-label="上一家">${图('左', 20, 2.2)}</button><button class="nm" data-a="数选">${esc(数家)}${图('下', 16, 2.4)}</button><button class="ib" data-a="数翻" data-v="1" aria-label="下一家">${图('右', 20, 2.2)}</button></div></div>${签条}</div>
    <main class="body">${话条(v)}<section class="card mn"><div class="kn"><small>${k.名}${k.日 ? `<em>截至 ${月日(k.日)}</em>` : ''}</small><b>${k.大[0]}<i>${k.大[1]}</i></b></div>
      ${k.格.length ? `<div class="k3">${k.格.map(([t, x, 坏, 注]) => `<div><small>${t}</small><b class="${坏 ? 'o' : ''}">${x.replace(/ ([亿万户]|个百分点)$/, '<i>$1</i>')}</b><em>${注}</em></div>`).join('')}</div>` : ''}
      ${走势(D, 数家, 数指)}
      <div class="cf">${柱 ? `<span class="le">${例}</span>` : `<div class="rg">${Object.keys(段们).map(x => `<button data-a="数段" data-v="${x}" class="${数段 === x ? 'on' : ''}">${x}</button>`).join('')}</div><span class="le">${例}</span>`}<button class="dl" data-a="数细">明细${图('右', 15, 2.2)}</button></div></section>
    <div class="kt">${露.map(x => { const y = 指标(D, 数家, x); return `<button data-a="数指" data-v="${x}" class="${x === 数指 ? 'on' : ''}" aria-pressed="${x === 数指}"><small>${y.名}</small><b>${y.大[0]}<i>${y.大[1].replace('元', '')}</i></b><em class="${y.行[1] ? 'c-bad' : ''}">${y.行[0]}</em></button>`; }).join('')}</div>${全指.length > 6 && 全指.indexOf(数指) < 6 ? `<button class="more k6" data-a="数多">${多开 ? '收起' : `另外 ${全指.length - 6} 个指标`}${图(多开 ? '上' : '下', 16, 2.2)}</button>` : ''}
      ${D.缺.length ? `<div class="note">${图('警', 18)}<span>${D.缺.join('、')}这次没取到，电脑上跑完对应的工具就补上</span></div>` : ''}${支体(D, 数家)}${榜(D, v)}
      <p class="hint">${esc(D.注)}</p></main>`;
}
function 问家(D) { 纸(头('看哪一家') + `<div class="pick">${D.家.map(b => `<button type="button" data-a="数家" data-v="${esc(b)}" class="${b === 数家 ? 'on' : ''}">${esc(b)}</button>`).join('')}</div>`, () => false); }
function 问细(D) {
  const g = 更的(D, 数指), 率 = g ? g.型 === '率' : 数指 === '不良率', 柱 = 数指 === '净增', 点 = 点们(D, 数家, 数指).slice().reverse(), 写 = v => 率 ? 千(v, 2) + '%' : (柱 ? 正负(v) : 负(v)) + 千(v, 0), 差字 = v => 率 ? 正负(+v.toFixed(2)) + 千(v, 2) : 正负(Math.round(v)) + 千(v, 0);
  纸(头(`${数家}　${柱 ? '每月余额变动' : g ? g.名 : 指标(D, 数家, 数指).名}`, 率 ? '变化的单位是百分点' : g && g.型 === '户' ? '单位：户' : '单位：万元' + (柱 ? '，含处置' : '')) + `<table class="tb"><tr><th>${柱 ? '月份' : '日期'}</th><th>${柱 ? '变动' : 数指 === '专项' ? '时点余额' : '数'}</th>${柱 ? '' : `<th>${数指 === '专项' ? '年日均' : '比上一份'}</th>`}</tr>${点.map((p, i) => `<tr><td>${柱 ? p.短 + (p.未完 ? `，到 ${短日(p.日)}` : '') : p.日.slice(2)}</td><td>${写(p.值[0])}</td>${柱 ? '' : `<td>${数指 === '专项' ? 写(p.值[1]) : 点[i + 1] ? 差字(p.值[0] - 点[i + 1].值[0]) : ''}</td>`}</tr>`).join('')}</table><div class="foot one"><button type="button" class="btn" data-a="收">关闭</button></div>`, () => false);
}
function 数点(a, b) {
  const v = 后端.看(), D = v.数; if (!D) return;
  if (a === '数指') 数指 = b.dataset.v;
  else if (a === '数多') 多开 = !多开;
  else if (a === '数页') { 数页 = b.dataset.v; 后端.震(0); 画(); scrollTo(0, 0); $('.pg').classList.add('fresh'); const n = $('.dn .on'), c = $('.dn'); if (n) c.scrollTo({left: n.offsetLeft - (c.clientWidth - n.offsetWidth) / 2, behavior: 'smooth'}); return; }
  else if (a === '数段') 数段 = b.dataset.v;
  else if (a === '榜项') 榜项[数指] = +b.dataset.v;
  else if (a === '数排') 后端.设('数排', v.设.数排 === '高低' ? '支行' : '高低');
  else if (a === '数翻') 数家 = D.家[(D.家.indexOf(数家) + +b.dataset.v + D.家.length) % D.家.length];
  else if (a === '数家') { 数家 = b.dataset.v; 收层('纸'); }
  else if (a === '数选') return 问家(D);
  else if (a === '数细') return 问细(D);
  后端.震(0); 画(); if (a === '数指' || a === '数家') scrollTo({top: 0, behavior: 'smooth'});      // 先画完再滚，不然会被打断
}
const 回总 = () => { 数页 = '总览'; const n = $('.dn'); if (n) n.scrollLeft = 0; };      // 页签跟着回到最左边
const 到数 = () => { while (收层()); 回总(); if (页 !== '数据') 换页('数据'); 后端.读(数号); 画(); };
