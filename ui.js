'use strict';
/* 有数 · 界面
   只管显示和点击。数据从「后端」来：网页版是 link.js，安卓版是 native.js，两边给的东西一样：
     后端.看()          {开了, 态, 队, 闻, 网, 错话, 设, 数}　数＝经营数，「数据」页在 data.js
     后端.点(令, 延)    点一下；延＝晚几毫秒再发，这段时间里能撤
     后端.撤(号)  .刷()  .读(编号)  .锁()  .清()  .设(名, 值)  .去(哪)  .震(轻重) */
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const p2 = n => String(n).padStart(2, '0');
const 日 = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const 加天 = n => { const d = new Date(); d.setDate(d.getDate() + n); return 日(d); };
const 解日 = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const 周字 = '日一二三四五六', 周 = d => '周' + 周字[d.getDay()];
const 时分 = t => { const d = new Date(t); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const 月日 = s => { const d = 解日(s); return `${d.getMonth() + 1}月${d.getDate()}日`; };
const 差 = 期 => { if (!期) return null; const n = new Date(); return Math.round((解日(期) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); };
const 近日 = s => { const n = 差(s); return n === 0 ? '今天' : n === 1 ? '明天' : n === 2 ? '后天' : `${月日(s)} ${周(解日(s))}`; };
const 期话 = n => n == null ? '没定期限' : n < 0 ? `过期 ${-n} 天` : n === 0 ? '今天到期' : n === 1 ? '明天到期' : `还有 ${n} 天`;
const 期色 = n => n == null ? '' : n < 0 ? 'bad' : n <= 2 ? 'warn' : '';
const 格色 = {收到: 'ok', 免报: 'ok', 没填完: 'warn', 空表: 'warn', 口头回复: 'info'};
const 齐 = g => g.状态 === '收到' || g.状态 === '免报';
const 源名 = s => ({聊天: '聊定的事', 自动: '自动归集'}[s] || s);
const 悬 = q => q.况 === '待发' || q.况 === '已发';

let 页 = '今天', 看着 = null;                        // 看着＝打开着的那件事的编号
let 痕月 = 0;                                        // 0＝这个月，1＝上个月
let 筛 = '全部', 选日 = null, 支看 = '支行', 搜 = null;   // 搜＝null 没在搜
let 上画 = '', 上细 = '', 手 = false, 欠画 = false;    // 手＝手指正拖着，先不重画
const 滚 = {};

/* ================================================================ 数：先按我点的显示，等电脑回话 */
function 现(v = 后端.看()) {
  const s = JSON.parse(JSON.stringify({进行: v.态.进行, 已结: v.态.已结}));
  for (const q of v.队.filter(悬)) {
    const c = q.令, d = [...s.进行, ...s.已结].find(x => x.编号 === c.编号 && x.认 === c.认);
    if (c.做 === '落') { s.进行.push({编号: q.号, 新: true, 等: true, 标题: c.标题, 期限: c.期限 || null, 提醒: c.提醒 || null, 提前: c.提前 || 0, 要点: c.要点 || '', 类别: '待办', 谁办: '', 记录: [], 状态: '进行中'}); continue; }
    if (!d) continue;
    d.等 = true;
    if (c.做 === '办结') { d.状态 = '办结'; d.结于 = `${日(new Date(c.于))} ${时分(c.于)}`; s.进行 = s.进行.filter(x => x !== d); if (!s.已结.includes(d)) s.已结.unshift(d); }
    else if (c.做 === '重开') { d.状态 = '进行中'; s.已结 = s.已结.filter(x => x !== d); if (!s.进行.includes(d)) s.进行.push(d); }
    else if (c.做 === '改期') { d.期限 = c.期限 || null; if ('提醒' in c) d.提醒 = c.提醒 || null; }
    else if (c.做 === '提醒') { d.提醒 = c.提醒 || null; d.提前 = c.提前 || 0; if (d.提醒 && !d.期限) d.期限 = d.提醒.slice(0, 10); }
    else if (c.做 === '记') d.记录.unshift({时间: `${日(new Date(c.于)).slice(5)} ${时分(c.于)}`, 来源: '手机', 内容: c.内容, 等: true});
    else if (c.做 === '标' && d.回执) { const g = d.回执.格.find(x => x.支行 === c.支行); if (g) { g.状态 = c.状态 === '清除' ? '没见到' : c.状态; g.说明 = c.说明 || ''; g.等 = true; } }
  }
  s.进行.sort((a, b) => (a.期限 || '9999').localeCompare(b.期限 || '9999') || (a.新 ? 1 : 0) - (b.新 ? 1 : 0) || a.编号 - b.编号);
  return s;
}
/* 工作留痕：做完的事一行一条，跟要办的分开。先按我点的显示 */
function 现痕(v) {
  let 条 = (v.态 && v.态.痕 || []).slice();
  for (const q of v.队.filter(悬)) {
    if (q.令.做 === '留') 条.unshift({序号: q.号, 日: q.令.日, 内容: q.令.内容, 类: '', 来源: '手机', 等: true});
    else if (q.令.做 === '抹') 条 = 条.filter(x => x.序号 !== q.令.序号);
  }
  return 条.sort((a, b) => b.日.localeCompare(a.日));
}
/* 到点提醒：提醒＝事情的时刻「2026-12-26 15:00」，提前＝早几分钟响 */
const 点刻 = s => { const [d, t] = s.split(' '), x = 解日(d), [h, m] = t.split(':'); x.setHours(+h, +m, 0, 0); return x.getTime(); };
const 没响 = d => !!d.提醒 && d.状态 === '进行中' && 点刻(d.提醒) - (d.提前 || 0) * 6e4 > Date.now();
const 点话 = d => `${近日(d.提醒.slice(0, 10))} ${d.提醒.slice(11)}`;
const 挪点 = (d, 期) => { if (!d.提醒 || !期 || 期 === d.期限 || d.提醒.slice(0, 10) !== d.期限 || !没响(d)) return d.提醒 || ''; const x = 期 + d.提醒.slice(10); return 点刻(x) - (d.提前 || 0) * 6e4 > Date.now() ? x : ''; };      // 期限挪了一天，当天几点响的跟着挪
const 铃 = (d, 组 = '') => 没响(d) ? `<span class="c-g bel">${图('钟', 14, 2.1)}${d.提醒.slice(0, 10) === d.期限 && 组 !== '带日' ? d.提醒.slice(11) : 点话(d)}</span>` : '';
function 找(no) { const v = 后端.看(); if (!v.态) return null; const s = 现(v); return [...s.进行, ...s.已结].find(d => String(d.编号) === String(no)); }
const 没读 = (v, no) => v.闻.some(x => !x.读 && String(x.编号) === String(no));
const 电脑久 = v => !!v.态 && Date.now() - v.态.更新于 > (v.态.心跳 + 150) * 1000;
const 叫 = c => ({办结: '办结', 重开: '重新打开', 改期: c.期限 ? `期限改到 ${近日(c.期限)}` : '去掉期限', 提醒: c.提醒 ? `提醒定在 ${点话(c)}` : '不提醒了', 留: `工作留痕：${c.内容}`, 抹: '去掉一条工作留痕', 记: `记一笔：${c.内容}`, 落: '新增一件', 标: `${c.支行}：${c.状态 === '清除' ? '去掉标记' : c.状态}${c.说明 ? '，' + c.说明 : ''}`}[c.做] || c.做);
const 题 = (v, c) => c.做 === '留' || c.做 === '抹' ? (c.做 === '抹' ? c.内容 : 近日(c.日)) : c.标题 || (v.态 && [...v.态.进行, ...v.态.已结].find(x => x.编号 === c.编号) || {}).标题 || `${c.编号} 号`;
/* 记录里的「期限：2026-12-30 → 2026-12-29」换成好读的 */
const 顺 = s => String(s).replace(/期限：(\S+) → (\S+)/, (_, a, b) => { const f = x => /^\d{4}-\d\d-\d\d$/.test(x) ? 近日(x) : '不定期限'; return `期限从${f(a)}改到${f(b)}`; });

/* 从一句话里认日子：明天、周五、下周三、12月30日、30号、3天后、月底 */
function 认期(s) {
  const n = new Date(), 今 = new Date(n.getFullYear(), n.getMonth(), n.getDate()), 出 = (d, w) => ({期限: 日(d), 词: w});
  const 移 = k => { const d = new Date(今); d.setDate(d.getDate() + k); return d; };
  let m;
  if ((m = /大后天/.exec(s))) return 出(移(3), m[0]);
  if ((m = /后天/.exec(s))) return 出(移(2), m[0]);
  if ((m = /明天|明早|明晚|明日/.exec(s))) return 出(移(1), m[0]);
  if ((m = /今天|今晚|今日|下班前/.exec(s))) return 出(今, m[0]);
  if ((m = /(下下|下|这|本)?(?:周|星期|礼拜)([一二三四五六日天])/.exec(s))) {
    const w = '一二三四五六日'.indexOf(m[2] === '天' ? '日' : m[2]), 现 = (今.getDay() + 6) % 7;
    let k = w - 现 + (m[1] === '下' ? 7 : m[1] === '下下' ? 14 : 0);
    if (!m[1] && k < 0) k += 7;
    return k < 0 ? null : 出(移(k), m[0]);
  }
  if ((m = /(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?/.exec(s)) && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= 31) {
    const d = new Date(今.getFullYear(), m[1] - 1, +m[2]); if (d < 今) d.setFullYear(d.getFullYear() + 1);
    return d.getDate() === +m[2] ? 出(d, m[0]) : null;
  }
  if ((m = /(?:^|[^\d月第])(\d{1,2})\s*[日号](?!楼|线|文|店|门|房|院)/.exec(s)) && +m[1] >= 1 && +m[1] <= 31) {
    let d = new Date(今.getFullYear(), 今.getMonth(), +m[1]); if (d < 今) d = new Date(今.getFullYear(), 今.getMonth() + 1, +m[1]);
    return d.getDate() === +m[1] ? 出(d, m[1] + '号') : null;
  }
  if ((m = /(\d{1,2}|[一两二三四五六七八九十])\s*天(?:后|内|之内|以内)/.exec(s))) return 出(移(+m[1] || {一: 1, 两: 2, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10}[m[1]]), m[0]);
  if ((m = /月底/.exec(s))) return 出(new Date(今.getFullYear(), 今.getMonth() + 1, 0), m[0]);
  if ((m = /年底/.exec(s))) return 出(new Date(今.getFullYear(), 11, 31), m[0]);
  return null;
}

/* 从一句话里认钟点：下午3点、三点半、9:30、半小时后。没说上午下午的，1 点到 6 点当下午（跟电脑上一套认法） */
const 认数 = x => { if (/^\d+$/.test(x)) return +x; const 表 = {零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9}, i = x.indexOf('十'); return i >= 0 ? (i ? 表[x[0]] : 1) * 10 + (表[x[i + 1]] || 0) : [...x].reduce((n, k) => n * 10 + 表[k], 0); };
const 点式1 = /(凌晨|清晨|清早|早上|早晨|上午|中午|正午|下午|午后|傍晚|晚上|晚间|夜里|半夜|明早|明晚|今早|今晚|早|晚)?\s*(?<!\d)(\d{1,2})\s*[:：]\s*([0-5]\d)(?!\d)/, 点式2 = /(凌晨|清晨|清早|早上|早晨|上午|中午|正午|下午|午后|傍晚|晚上|晚间|夜里|半夜|明早|明晚|今早|今晚|早|晚)?\s*(?<![\d第])(\d{1,2}|[零〇一二两三四五六七八九十]{1,3})\s*(?:点钟|点整|点|时(?!候|间|段|限|期|常|效))\s*(?:(半)|(一刻|三刻)|(\d{1,2}|[零〇一二两三四五六七八九十]{1,3})\s*分?(?!天|个|家|件|户|笔|号|月|万|人))?/;
function 认点(s) {
  let m = 点式1.exec(s), 时, 分;
  if (m) { 时 = +m[2]; 分 = +m[3]; }
  else { m = 点式2.exec(s); if (!m || /^[建意评儿子]/.test(s.slice(m.index + m[0].length))) return null; 时 = 认数(m[2]); 分 = m[3] ? 30 : m[4] ? {一刻: 15, 三刻: 45}[m[4]] : m[5] ? 认数(m[5]) : 0; }
  if (时 > 24 || 分 > 59) return null;
  const 段 = m[1] || '';
  if (时 < 12 && (/下午|午后|傍晚|晚/.test(段) || /[中正]午/.test(段) && 时 < 6 || !段 && 时 >= 1 && 时 <= 6 && m[2][0] !== '0')) 时 += 12; else if (时 === 12 && /凌晨|半夜|夜里/.test(段)) 时 = 0;
  return `${p2(时 % 24)}:${p2(分)}`;
}
/* 一句话 → {期限, 提醒, 提前}；没说的留空 */
function 认话(s) {
  const 前 = /提前\s*(半|\d{1,3}|[一二两三四五六七八九十]{1,3})\s*个?\s*(分钟|分|小时|钟头)/.exec(s), 提前 = 前 ? (前[1] === '半' ? .5 : 认数(前[1])) * (前[2][0] === '分' ? 1 : 60) : 0;
  if (前) s = s.replace(前[0], '');
  const 后 = /(半|\d{1,3}|[一二两三四五六七八九十]{1,3})\s*个?\s*(半)?\s*(分钟|小时|钟头)\s*(?:之?后|以后)/.exec(s);
  if (后) { const t = new Date(Date.now() + ((后[1] === '半' ? 30 : 认数(后[1]) * (后[3] === '分钟' ? 1 : 60)) + (后[2] ? 30 : 0)) * 6e4); return {期限: 日(t), 提醒: `${日(t)} ${时分(t)}`, 提前: 0}; }
  const 期 = 认期(s), 点 = 认点(s);
  if (!点) return {期限: 期 ? 期.期限 : '', 提醒: '', 提前: 0};
  let d = 期 ? 期.期限 : 日(); if (!期 && 点刻(`${d} ${点}`) <= Date.now()) d = 加天(1);
  return 点刻(`${d} ${点}`) - 提前 * 6e4 > Date.now() ? {期限: d, 提醒: `${d} ${点}`, 提前} : {期限: d, 提醒: '', 提前: 0};
}

/* ================================================================ 一块一块 */
const 段 = k => `<span class="seg">${k.格.map(g => `<i class="${格色[g.状态] || ''}"></i>`).join('')}</span>`;
const 差谁 = k => { const x = k.格.filter(g => !齐(g)).map(g => g.支行); return x.length ? `<em>还差</em> ${esc(x.slice(0, 5).join('、'))}${x.length > 5 ? ` 等 ${x.length} 家` : ''}` : '<span class="c-g">都交齐了</span>'; };
const 空 = (i, t, s, 钮 = '') => `<div class="empty"><i>${图(i, 34, 1.7)}</i><h2>${t}</h2>${s}${钮}</div>`;
function 环(k, 大 = 76) {
  const r = 大 / 2 - 4.5, c = 2 * Math.PI * r, 比 = k.应收 ? k.收到 / k.应收 : 0;
  return `<span class="ring"><svg width="${大}" height="${大}"><circle cx="${大 / 2}" cy="${大 / 2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="7"/>${比 ? `<circle cx="${大 / 2}" cy="${大 / 2}" r="${r}" fill="none" stroke="var(--g)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(c * 比).toFixed(1)} ${c.toFixed(1)}"/>` : ''}</svg><b>${k.收到}<small>/${k.应收}</small></b></span>`;
}
const 亮 = t => { let s = esc(t); if (搜) s = s.split(esc(搜)).join(`<mark>${esc(搜)}</mark>`); return s; };
function 行(v, d, 组 = '') {
  const n = 差(d.期限), k = d.回执, 结 = d.状态 !== '进行中', 料 = [];
  if (结) 料.push(`<span>${d.结于 ? 近日(d.结于.slice(0, 10)) + ' ' : ''}${esc(d.状态)}</span>`);
  else if (n != null && n < 0) 料.push(`<span class="c-bad">${期话(n)}</span>`);
  else if (n != null && !(组 === '今天' || 组 === '明天')) 料.push(`<span class="${n <= 2 ? 'c-warn' : ''}">${近日(d.期限)}</span>`);
  if (没响(d)) 料.push(铃(d));
  if (d.等) 料.push('<span class="c-b">等电脑记下</span>');
  料.push(`<span>${esc(d.类别)}</span>`);
  if (d.谁办) 料.push(`<span>${esc(d.谁办)}</span>`);
  const 近 = !结 && !k && d.记录.find(x => !/^(期限：|提醒定在|不提醒了|办结|重新打开|落|新增|建|要点|材料|标题：)/.test(x.内容));
  return `<div class="sw" data-no="${esc(d.编号)}">${结 || d.新 ? '' : `<div class="ac"><button data-a="改期" data-no="${esc(d.编号)}">${图('期')}改期限</button><button data-a="记" data-no="${esc(d.编号)}">${图('记')}记一笔</button></div>`}
    <div class="row">${结 ? `<span class="ck on"><i>${图('勾', 15, 3)}</i></span>` : `<button class="ck ${期色(n)}" data-a="勾" data-no="${esc(d.编号)}" aria-label="办结" ${d.新 ? 'disabled' : ''}><i>${图('勾', 15, 3)}</i></button>`}
    <button class="bd" data-a="看" data-no="${esc(d.编号)}"><h3><span>${亮(d.标题)}</span>${没读(v, d.编号) ? '<i aria-label="有变化"></i>' : ''}</h3><div class="mt">${料.join('')}</div>
      ${k ? `<div class="bar">${段(k)}<b>${k.收到}<small>/${k.应收} 家</small></b></div>${结 ? '' : `<div class="miss">${差谁(k)}</div>`}` : ''}
      ${近 ? `<div class="last">${图('记', 15)}<span>${esc(近.内容)}</span></div>` : ''}</button></div></div>`;
}
const 话条 = v => v.网 !== 'ok' ? `<div class="note">${图(v.网 === 'off' ? '断' : '警', 18)}<span>${esc(v.错话)}</span></div>` : 电脑久(v) ? `<div class="note">${图('脑', 18)}<span>电脑没开着。你点的会存在信箱里，电脑开了自动补办</span></div>` : 后端.原生 && v.设.通知权 === false ? `<button class="note" data-a="去通知">${图('铃', 18)}<span>通知没打开，锁屏时不会响。点这里去打开</span></button>` : 后端.原生 && v.设.停过 ? `<button class="note" data-a="停过">${图('警', 18)}<span>${停话(v.设.停过)}，那段时间没有提醒。点这里看怎么避免</span></button>` : '';
/* 后台被手机停过：x＝{从, 到} */
const 停话 = x => { const 分 = Math.round((x.到 - x.从) / 6e4), 日头 = 日(new Date(x.从)) === 日() ? '' : 月日(日(new Date(x.从))) + ' '; return `${日头}${时分(x.从)} 起后台停了${分 < 90 ? ` ${分} 分钟` : ` ${Math.round(分 / 60)} 个小时`}`; };

const 联态 = v => v.网 === 'err' ? ['err', '联动停了'] : v.网 === 'off' ? ['off', '没连上网'] : 电脑久(v) ? ['off', '电脑没开'] : ['', '联动中'];
const 未看 = v => v.闻.filter(x => !x.读 && x.编号 !== 数号).length;

/* ---------------------------------------------------------------- 「今天」页的三张卡 */
function 小行(v, d) {
  const n = 差(d.期限), k = d.回执;
  return `<div class="sw it"><div class="row"><button class="ck ${期色(n)}" data-a="勾" data-no="${esc(d.编号)}" aria-label="办结" ${d.新 ? 'disabled' : ''}><i>${图('勾', 14, 3)}</i></button><button class="bd" data-a="看" data-no="${esc(d.编号)}"><h3><span>${esc(d.标题)}</span>${没读(v, d.编号) ? '<i aria-label="有变化"></i>' : ''}</h3>
    <div class="mt"><span class="${期色(n) ? 'c-' + 期色(n) : ''}">${n == null ? '没定期限' : n < 0 ? 期话(n) : 近日(d.期限)}</span>${铃(d)}${d.等 ? '<span class="c-b">等电脑记下</span>' : k ? `<span>收到 ${k.收到}/${k.应收} 家</span>` : d.谁办 ? `<span>${esc(d.谁办)}</span>` : ''}</div></button></div></div>`;
}
const 卡头 = (题, 右, a, v2 = '') => `<button class="ch0" data-a="${a}" data-v="${v2}"><h2>${题}</h2><small>${右}${图('右', 16, 2)}</small></button>`;
function 事卡(v, s) {
  const 急 = s.进行.filter(d => { const n = 差(d.期限); return n != null && n <= 0; }), 露 = 急.length ? 急.slice(0, 4) : s.进行.filter(d => d.期限).slice(0, 2), 剩 = 急.length - 露.length;
  return `<section class="card hm">${卡头(急.length ? '今天要办' : 露.length ? '接下来' : '今天要办', s.进行.length ? `全部 ${s.进行.length} 件` : '全部事项', '页', '事项')}${露.map(d => 小行(v, d)).join('') || `<p class="nil0">${s.进行.length ? '手上的事都没定期限' : '手上没有要跟的事'}</p>`}${剩 > 0 ? `<button class="more" data-a="页" data-v="事项">还有 ${剩} 件到期的${图('右', 16, 2.2)}</button>` : ''}<button class="more" data-a="加">${图('加', 17, 2.1)}加一件</button></section>`;
}
function 细线(点, W, H) {
  const xs = 点.map(p => p[0]), ys = 点.map(p => p[1]), a = xs[0], z = xs.at(-1), lo = Math.min(...ys), hi = Math.max(...ys), X = x => (3 + (x - a) / (z - a || 1) * (W - 12)).toFixed(1), Y = y => (H - 7 - (y - lo) / (hi - lo || 1) * (H - 15)).toFixed(1);
  const d = 点.map((p, i) => `${i ? 'L' : 'M'}${X(p[0])} ${Y(p[1])}`).join('');
  return `<svg class="spk" width="${W}" height="${H}" aria-hidden="true"><path class="ar" d="${d}L${X(z)} ${H}L3 ${H}z"/><path class="ln s0" d="${d}"/><circle cx="${X(z)}" cy="${Y(ys.at(-1))}" r="4.5"/></svg>`;
}
function 数卡(v) {
  const D = v.数; if (!D) return '';
  const k = 指标(D, '全行', '余额'), L = D.线.余额, 起 = D.比.余额.年初 || L.日[0], 点 = L.日.map((d, i) => [毫(d), L.值.全行[i], d]).filter(p => p[2] >= 起 && p[1] != null), W = Math.max(240, Math.min(innerWidth, 640) - 64);
  const 小 = ['净增', '不良率', '专项'].map(x => [x, 指标(D, '全行', x)]);
  return `<section class="card nm0">${卡头(`最新的数${有数(v) ? '<i class="nw">新</i>' : ''}`, `截至 ${短日(D.日)}`, '到数', '余额')}<button class="mb" data-a="到数" data-v="余额"><span class="big0">${k.大[0]}<i>${k.大[1]}</i></span><em class="${k.行[1] ? 'c-bad' : ''}">${k.行[0]}</em>${点.length > 1 ? 细线(点, W, 54) : ''}</button>
    <div class="t3">${小.map(([x, y]) => `<button data-a="到数" data-v="${x}"><small>${y.名}</small><b class="${y.坏 ? 'c-bad' : ''}">${y.大[0]}<i>${y.大[1].replace('元', '')}</i></b></button>`).join('')}</div></section>`;
}
function 支卡(v, s) {
  const 件 = s.进行.filter(d => d.回执); if (!件.length) return '';
  const 支 = v.态.支行.map(b => { const g = 件.map(d => d.回执.格.find(x => x.支行 === b)).filter(Boolean), 欠 = g.filter(x => !齐(x)); return {b, 有: g.length, 欠: 欠.length, 说: 欠.length > 0 && 欠.every(x => x.状态 === '口头回复')}; }).filter(x => x.有);
  const 没 = 支.filter(x => x.欠 && !x.说).map(x => x.b), 说 = 支.filter(x => x.说).map(x => x.b), 列 = (x, n) => esc(x.slice(0, n).join('、')) + (x.length > n ? ` 等 ${x.length} 家` : '');
  return `<section class="card">${卡头(没.length + 说.length ? '支行还没交' : '支行回执', `${件.length} 件在收`, '页', '支行')}<div class="seg">${支.map(x => `<i class="${!x.欠 ? 'ok' : x.说 ? 'info' : ''}"></i>`).join('')}</div><p class="miss">${[没.length && 列(没, 6), 说.length && `${列(说, 4)}<em> 口头回复了</em>`].filter(Boolean).join('；') || `<span class="c-g">${件.length} 件都交齐了</span>`}</p></section>`;
}

function 痕卡(v) {
  const 全 = 现痕(v), 月 = 日().slice(0, 7), 今 = 全.filter(x => x.日 === 日()), n = 全.filter(x => x.日.startsWith(月)).length;
  return `<section class="card hm hj">${卡头('工作留痕', n ? `本月 ${n} 条` : '看上个月', '页', '留痕')}${今.slice(0, 3).map(x => `<p class="hen" data-a="看痕" data-v="${esc(x.序号)}">${图('勾', 15, 2.6)}<span>${esc(x.内容)}</span></p>`).join('') || '<p class="nil0">今天做完了什么，随手记一行，月初出上个月的工作记录</p>'}${今.length > 3 ? `<button class="more" data-a="页" data-v="留痕">今天还有 ${今.length - 3} 条${图('右', 16, 2.2)}</button>` : ''}<button class="more" data-a="留">${图('记', 17, 2)}记一行</button></section>`;
}

/* ================================================================ 各页。底栏四个：今天、数据、支行、我的；事项（完整清单）和动态从「今天」进去 */
const 页们 = {
  今天(v) {
    const d0 = new Date(), 药 = 联态(v), 新 = 未看(v), s = v.态 ? 现(v) : {进行: [], 已结: []}, 数 = f => s.进行.filter(d => f(差(d.期限))).length;
    const 过 = 数(n => n != null && n < 0), 今 = 数(n => n === 0), 明 = 数(n => n === 1);
    const 总 = !v.态 ? '正在从信箱取' : [过 && `<span>过期<b>${过}</b>件</span>`, 今 && `<span>今天到期<b>${今}</b>件</span>`, 明 && `<span>明天<b>${明}</b>件</span>`].filter(Boolean).join('') || (s.进行.length ? '今明两天没有到期的' : '手上没有要跟的事');
    return `<div class="hero td"><div class="r1"><div class="date"><b>${d0.getDate()}</b><span><i>${d0.getMonth() + 1}月　星期${周字[d0.getDay()]}</i><button class="pill ${药[0]}" data-a="态"><i></i>${药[1]}</button></span></div>${v.设.制度 ? `<button class="ib" data-a="去制度" aria-label="打开制度库">${图('书', 23)}</button>` : ''}<button class="ib" data-a="搜" aria-label="搜索">${图('搜')}</button><button class="ib" data-a="页" data-v="动态" aria-label="动态${新 ? `，${新} 条没看` : ''}">${图('铃')}${新 ? `<u>${新 > 99 ? '99+' : 新}</u>` : ''}</button></div>
      <p class="sum">${总}</p></div><main class="body">${话条(v)}${v.态 ? 事卡(v, s) + 数卡(v) + 支卡(v, s) + (v.态.痕 ? 痕卡(v) : '') : v.网 === 'ok' ? '<div class="sk"></div><div class="sk"></div><div class="sk"></div>' : ''}</main>`;
  },
  事项(v) {
    const s = v.态 ? 现(v) : {进行: [], 已结: []}, 数 = f => s.进行.filter(d => f(差(d.期限))).length;
    const 过 = 数(n => n != null && n < 0), 今 = 数(n => n === 0), 明 = 数(n => n === 1);
    const 总 = !v.态 ? '正在从信箱取' : [过 && `<span class="o">过期<b>${过}</b>件</span>`, 今 && `<span>今天到期<b>${今}</b>件</span>`, 明 && `<span>明天<b>${明}</b>件</span>`].filter(Boolean).join('') || (s.进行.length ? `今明两天没有到期的，手上共<b>${s.进行.length}</b>件` : '手上没有要跟的事');
    const 带 = [...Array(7)].map((_, i) => { const x = 加天(i), d = 解日(x), c = 数(n => n === i); return `<button data-a="选日" data-v="${i}" class="${i === 0 ? 'now' : ''} ${选日 === i ? 'on' : ''}" aria-label="${月日(x)}，${c} 件"><span>${i === 0 ? '今天' : 周(d)}</span><b>${d.getDate()}</b><em>${'<i></i>'.repeat(Math.min(c, 4))}</em></button>`; }).join('');
    let 体;
    if (!v.态) 体 = v.网 === 'ok' ? '<div class="sec"></div><div class="sk"></div><div class="sk"></div><div class="sk"></div>' : 话条(v);
    else {
      const 类 = ['待办', '等回复', '督导'].filter(t => s.进行.some(d => d.类别 === t));
      if (筛 !== '全部' && 筛 !== '已办结' && !类.includes(筛)) 筛 = '全部';
      const 牌 = [['全部', s.进行.length], ...(类.length > 1 ? 类.map(t => [t, s.进行.filter(d => d.类别 === t).length]) : []), ['已办结', s.已结.length]];
      体 = `<div class="chips">${牌.map(([t, n]) => `<button class="chip ${筛 === t ? 'on' : ''}" data-a="筛" data-v="${t}">${t}<b>${n}</b></button>`).join('')}</div>${话条(v)}`;
      if (筛 === '已办结') 体 += `<div class="sec">最近两周办结的</div>` + (s.已结.map(d => 行(v, d)).join('') || 空('圈勾', '还没有办结的', '办完一件，点左边的圆圈就行'));
      else {
        const 有 = s.进行.filter(d => 筛 === '全部' || d.类别 === 筛);
        if (选日 != null) {
          const x = 有.filter(d => 差(d.期限) === 选日), 期 = 加天(选日);
          体 += `<div class="sec">${近日(期)}<small>${x.length} 件</small><button data-a="选日" data-v="${选日}">看全部</button></div>` + (x.map(d => 行(v, d, 选日 < 2 ? ['今天', '明天'][选日] : '')).join('')
            || 空('历', '这天没有到期的', '', `<button class="btn" data-a="加" data-v="${期}">${图('加', 18)}给这天加一件</button>`));
        } else {
          const 组 = [['已经过期', n => n != null && n < 0], ['今天', n => n === 0], ['明天', n => n === 1], ['一周内', n => n > 1 && n <= 7], ['往后', n => n > 7], ['没定期限', n => n == null]];
          体 += 组.map(([t, f]) => { const x = 有.filter(d => f(差(d.期限))); return x.length ? `<div class="sec ${t === '已经过期' ? 'bad' : ''}">${t}<small>${x.length} 件</small></div>${x.map(d => 行(v, d, t)).join('')}` : ''; }).join('') || 空('圈勾', '都办完了', '想起什么，点右下角加一件');
        }
      }
    }
    return `<div class="hero"><div class="r1 sb0"><button class="ib" data-a="页" data-v="今天" aria-label="返回">${图('左', 25, 2)}</button><h1>全部事项</h1><button class="ib" data-a="搜" aria-label="搜索">${图('搜')}</button></div>
      <p class="sum">${总}</p><div class="week">${带}</div></div><main class="body">${体}</main>`;
  },
  留痕(v) {
    const 全 = v.态 ? 现痕(v) : [], 月们 = [日().slice(0, 7), 日(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)).slice(0, 7)], 有 = 全.filter(x => x.日.startsWith(月们[痕月])), 组 = {};
    有.forEach(x => (组[x.日] = 组[x.日] || []).push(x));
    return `<div class="top bk0"><button class="ib" data-a="页" data-v="今天" aria-label="返回">${图('左', 25, 2)}</button><div><h1>工作留痕</h1><p>做完的工作一行一条，不算待办、不提醒</p></div></div><main><div class="two-s">${月们.map((m, i) => `<button data-a="痕月" data-v="${i}" class="${痕月 === i ? 'on' : ''}">${+m.slice(5)}月　${全.filter(x => x.日.startsWith(m)).length} 条</button>`).join('')}</div>
      ${Object.keys(组).map(d => `<div class="sec">${差(d) === 0 ? '今天' : 差(d) === -1 ? '昨天' : `${月日(d)} ${周(解日(d))}`}<small>${组[d].length} 条</small></div><div class="card hs">${组[d].map(x => `<button data-a="看痕" data-v="${esc(x.序号)}"><span>${esc(x.内容)}</span>${x.类 || x.等 ? `<small>${x.等 ? '<em class="c-b">等电脑记下</em>' : esc(x.类)}</small>` : ''}</button>`).join('')}</div>`).join('') || 空('记', 痕月 ? '上个月没有留痕' : '这个月还没有留痕', '开了会、打了电话、出了材料，点右下角记一行')}
      <p class="hint">整份工作记录在电脑上出：工作台「事项跟进」→「工作留痕」。办结的事项和出过的报表会自动写进去</p></main>`;
  },
  数据: v => 数据页(v),
  支行(v) {
    const 件 = v.态 ? 现(v).进行.filter(d => d.回执) : [], 差数 = 件.reduce((n, d) => n + d.回执.格.filter(g => !齐(g)).length, 0);
    const 顶 = `<div class="top"><div><h1>支行回执</h1><p>${!v.态 ? '正在取' : 件.length ? `${件.length} 件在收，${差数 ? `还差 ${差数} 家次` : '都交齐了'}` : '现在没有要支行交的'}</p></div></div>`;
    if (!件.length) return 顶 + `<main>${话条(v)}${v.态 ? 空('楼', '没有在收的回执', '要支行交材料的事，会按支行列在这里') : '<div class="sk"></div>'}</main>`;
    const 切 = `<div class="two-s"><button data-a="支看" data-v="支行" class="${支看 === '支行' ? 'on' : ''}">按支行看</button><button data-a="支看" data-v="事项" class="${支看 === '事项' ? 'on' : ''}">按事项看</button></div>`;
    if (支看 === '事项') return 顶 + `<main>${话条(v)}${切}${件.map(d => `<button class="card kc" data-a="看" data-no="${esc(d.编号)}">${环(d.回执)}<div><h3>${esc(d.标题)}</h3><div class="mt"><span class="${期色(差(d.期限)) ? 'c-' + 期色(差(d.期限)) : ''}">${期话(差(d.期限))}</span></div><div class="miss">${差谁(d.回执)}</div></div></button>`).join('')}</main>`;
    const 支 = v.态.支行.filter(b => 件.some(d => d.回执.格.some(g => g.支行 === b))), 块 = 支.map(b => { const g = 件.map(d => d.回执.格.find(x => x.支行 === b)).filter(Boolean); return {b, g, 欠: g.filter(x => !齐(x)).length}; });
    return 顶 + `<main>${话条(v)}${切}<div class="board">${块.map(({b, g, 欠}) => `<button class="tile ${欠 ? '' : 'fin'}" data-a="支" data-b="${esc(b)}"><h3>${esc(b)}</h3><span class="k">${欠 ? `还差<b>${欠}</b>件` : `${图('双勾', 17, 2.2)}交齐了`}</span><span class="p">${g.map(x => `<i class="${格色[x.状态] || ''}"></i>`).join('')}</span></button>`).join('')}</div>
      <div class="lg"><span><i class="ok"></i>收到</span><span><i class="warn"></i>没填完</span><span><i class="info"></i>口头回复</span><span><i></i>没见到</span></div></main>`;
  },
  动态(v) {
    const 况 = q => q.况 === '成' ? `电脑已办好：${esc(q.话)}` : q.况 === '败' ? `没办成：${esc(q.话)}` : q.况 === '已发' ? '进了信箱，等电脑来取' : '还没发出去，有网自动发';
    const 标 = q => q.况 === '成' ? ['双勾', 'g'] : q.况 === '败' ? ['警', ''] : ['钟', 'b'];
    const 时刻 = x => { const m = /^(\d\d)-(\d\d) (\d\d):(\d\d)$/.exec(x.时间 || ''); if (!m) return x.于; const n = new Date(x.于), t = new Date(n.getFullYear(), m[1] - 1, +m[2], +m[3], +m[4]).getTime(); return t > x.于 + 864e5 ? x.于 : t; };
    const 流 = [...v.队.map(q => ({于: q.令.于, no: q.令.编号, i: 标(q), 文: 叫(q.令), 副: 题(v, q.令), 又: 况(q), 坏: q.况 === '败'})),
      ...v.闻.map(x => ({于: 时刻(x), no: x.编号, i: x.编号 === 数号 ? ['数', 'g'] : /回执到了/.test(x.文) ? ['档', 'g'] : ['脑', ''], 文: 顺(x.文), 副: x.题, 新: !x.读}))].sort((a, b) => b.于 - a.于);
    let 上 = '', h = '';
    for (const x of 流) {
      const t = 日(new Date(x.于));
      if (t !== 上) { h += `${上 ? '</ul>' : ''}<div class="day">${t === 日() ? '今天' : t === 加天(-1) ? '昨天' : `${月日(t)} ${周(解日(t))}`}</div><ul class="feed">`; 上 = t; }
      h += `<li ${x.no ? `data-a="看" data-no="${esc(x.no)}"` : ''}><span class="i ${x.i[1]}">${图(x.i[0], 19)}</span><div class="m"><b>${esc(x.文)}</b><small>${esc(x.副)}</small>${x.又 ? `<small class="${x.坏 ? 'bad' : ''}">${x.又}</small>` : ''}</div><time>${时分(x.于)}${x.新 ? '<i></i>' : ''}</time></li>`;
    }
    return `<div class="top bk0"><button class="ib" data-a="页" data-v="今天" aria-label="返回">${图('左', 25, 2)}</button><div><h1>动态</h1><p>电脑上的变化，和你点的办成没有</p></div></div><main>${h ? h + '</ul>' : 空('动', '还没有动静', '支行回执到了、电脑上改了什么，都会记在这里')}</main>`;
  },
  我的(v) {
    const s = v.设 || {}, 久 = 电脑久(v), 通 = v.网 === 'ok' && !久, 等 = v.队.filter(悬).length;
    const 开关 = (i, 名, 题, 副) => `<button class="st" role="switch" aria-checked="${!!s[名]}" data-a="开关" data-v="${名}">${图(i)}<div>${题}${副 ? `<small>${副}</small>` : ''}</div><span class="tg"></span></button>`;
    const 去 = (i, a, 题, 副, 右 = '', 色 = '') => `<button class="st" data-a="${a}">${图(i)}<div>${题}${副 ? `<small>${副}</small>` : ''}</div><span class="${色}">${右}${图('右', 18)}</span></button>`;
    const 色名 = `${皮().名} · ${{自动: '跟随手机', 浅: '浅色', 深: '深色'}[s.外观 || '自动']}`;
    return `<div class="top"><h1>我的</h1></div><main>
      <section class="lk"><div class="g"><span class="n">${图('机', 25, 1.7)}</span><span class="ln ${通 ? '' : 'x'}"></span><span class="n">${图('脑', 25, 1.7)}</span></div>
        <h2>${v.网 === 'err' ? '联动停了' : v.网 === 'off' ? '手机没连上网' : 久 ? '电脑没开着' : '联动正常'}</h2><p>${v.网 !== 'ok' ? esc(v.错话) : v.态 ? `电脑 ${日(new Date(v.态.更新于)) === 日() ? '今天' : 月日(日(new Date(v.态.更新于)))} ${时分(v.态.更新于)} 更新${等 ? `，还有 ${等} 条等它来取` : '，你点的都办完了'}` : '正在从信箱取'}</p><button class="btn" data-a="刷">${图('刷', 18)}马上同步</button></section>
      ${后端.原生 ? `<div class="sec">提醒</div><div class="set">${开关('钟', '响铃', '到点提醒出声', '用闹钟的声音，手机静音也响；关了只震动')}<button class="st" data-a="去试响">${图('铃')}<div>试一下<small>点完 5 秒后响，可以先锁屏</small></div><span>${图('右', 18)}</span></button></div><div class="sec">有变化时响</div><div class="set">${开关('脑', '提变化', '电脑上有变化', '记了一笔、改了期限、新增或办结')}${开关('档', '提回执', '支行回执到了')}${开关('数', '提数', '今天的数出来了', '锁屏上不显示数字')}${开关('历', '提早报', `每天 ${esc(s.早报时间 || '08:30')} 提醒到期的`, '今天到期和已经过期的，没有就不响')}${开关('月', '夜静', '夜里不响', '22:00 到次日 7:30 只进通知栏；自己定了几点的照响')}</div>
      <div class="sec">锁屏也能响，要这三样都开着</div><div class="set">${去('铃', '去通知', '通知', '', s.通知权 ? '开着' : '去打开', s.通知权 ? 'ok' : 'bad')}${去('电', '去电池', '后台不限制耗电', '', s.电池权 ? '开着' : '去打开', s.电池权 ? 'ok' : 'bad')}${s.自启权 == null ? 去('启', '去自启', '开机自启动', '手机不告诉应用开没开，进去看一眼', '去看看') : 去('启', '去自启', '开机自启动', '', s.自启权 ? '开着' : '去打开', s.自启权 ? 'ok' : 'bad')}</div>
      <div class="sec">安全</div><div class="set">${开关('指', '指纹', '打开时验证指纹', '也可以用锁屏密码')}${开关('锁', '防截屏', '禁止截屏', '后台卡片里也看不到内容')}</div>` : ''}
      <div class="sec">其他</div><div class="set">${去('光', '外观', '外观', '', 色名)}${后端.能装 ? 去('加', '装', '放到手机桌面', '') : ''}${去('锁', '锁', '现在锁上', '')}<button class="st del" data-a="清">${图('删')}<div>这台手机不用了，清掉配对</div></button></div>
      <p class="hint">事项里的姓名、编号、车牌、金额，电脑送来之前就挡掉了，原文在电脑上看。「数据」页只有全行和支行的汇总数<br>有数 ${esc(s.版本 || '')}　内容全程加密，密码只有你知道</p></main>`;
  },
};
const 底栏 = v => { const 在 = ['事项', '动态', '留痕'].includes(页) ? '今天' : 页; return `<nav class="tabs"><div>${[['今天', '日'], ['数据', '数'], ['支行', '楼'], ['我的', '人']].map(([t, i]) => `<button data-a="页" data-v="${t}" class="${在 === t ? 'on' : ''}"><span>${图(i, 24, 在 === t ? 2.1 : 1.8)}${t === '今天' && 在 !== t && 未看(v) || t === '数据' && 有数(v) ? '<i class="d"></i>' : ''}</span>${t}</button>`).join('')}</div></nav>`; };

function 画() {
  const v = 后端.看();
  if (!v.开了) return;
  if (手) { 欠画 = true; return; }
  const 新 = `<div class="pg">${页们[页](v)}</div>${v.态 && 页 === '事项' && 筛 !== '已办结' ? `<button class="fab" data-a="加" aria-label="新增一件">${图('加', 27, 2.2)}</button>` : v.态 && 页 === '留痕' ? `<button class="fab" data-a="留" aria-label="记一行">${图('加', 27, 2.2)}</button>` : ''}${底栏(v)}`;
  if (新 !== 上画) { const c = $('.chips'), x = c && c.scrollLeft, y = scrollY, 横 = {}, 划的 = f => document.querySelectorAll('#app [data-x]').forEach(f); 划的(e => { 横[e.dataset.x] = e.scrollLeft; }); $('#app').innerHTML = 上画 = 新; const c2 = $('.chips'); if (c2 && x) c2.scrollLeft = x; 划的(e => { if (横[e.dataset.x]) e.scrollLeft = 横[e.dataset.x]; }); scrollTo(0, y); }
  后端.栏(素白() || 看着 != null || 搜 != null ? '底' : 页 === '今天' || 页 === '事项' || 页 === '数据' && v.数 ? '绿' : '底');
  画搜(v); 画细(v);
}
function 画搜(v) {
  const el = $('#find');
  if (搜 == null) { if (!el.hidden) { el.hidden = true; el.innerHTML = ''; } return; }
  if (el.hidden) { el.innerHTML = `<form><input class="in" id="qs" type="search" placeholder="搜标题、要点、经过、支行" autocomplete="off" enterkeyhint="search"><button type="button" data-a="退搜">取消</button></form><div id="qr"></div>`; el.hidden = false; $('#qs').oninput = e => { 搜 = e.target.value.trim(); 画搜(后端.看()); }; $('form', el).onsubmit = e => { e.preventDefault(); $('#qs').blur(); }; $('#qs').focus(); }
  const s = v.态 ? 现(v) : {进行: [], 已结: []}, 中 = 搜 ? [...s.进行, ...s.已结].filter(d => [d.标题, d.要点, d.谁办, d.类别, ...d.记录.map(x => x.内容), ...(d.回执 ? d.回执.格.map(g => g.支行 + g.说明) : [])].join('\n').includes(搜)) : [];
  $('#qr').innerHTML = !搜 ? 空('搜', '想找哪件', '已办结的也能搜到，最近两周的') : 中.length ? `<div class="sec">找到 ${中.length} 件</div>${中.map(d => 行(v, d)).join('')}` : 空('搜', '没找到', `没有提到「${esc(搜)}」的`);
}
function 画细(v = 后端.看()) {
  const el = $('#sheet');
  if (看着 == null || !v.态) { el.classList.remove('on'); 上细 = ''; return; }
  const d = 找(看着);
  if (!d) { 收层('细'); return; }                                  // 新增的办成后换了正式编号
  const n = 差(d.期限), k = d.回执, 结 = d.状态 !== '进行中', 动 = !结 && !d.新, y = el.scrollTop, 开着 = el.classList.contains('on');
  const 数 = k && [['收到', 'ok', k.格.filter(齐).length], ['没填完', 'warn', k.格.filter(g => 格色[g.状态] === 'warn').length], ['口头回复', 'info', k.格.filter(g => g.状态 === '口头回复').length], ['没见到', '', k.格.filter(g => !格色[g.状态]).length]];
  const 新 = `<div class="nav"><button class="ib" data-a="回" aria-label="返回">${图('左', 26, 2)}</button><h1>${esc(d.标题)}</h1><span class="ib"></span></div>
    <main><div class="dt"><div class="tags">${结 ? `<span class="tag g">${图('勾', 15, 2.6)}${esc(d.状态)}</span>` : `<span class="tag ${期色(n)}">${图('钟', 15, 2.1)}${期话(n)}</span>`}<span class="tag">${esc(d.类别)}</span>${d.谁办 ? `<span class="tag">${esc(d.谁办)}</span>` : ''}${d.新 ? '' : `<span class="tag">${esc(d.编号)} 号</span>`}${d.等 ? '<span class="tag b">等电脑记下</span>' : ''}</div><h2>${esc(d.标题)}</h2></div>
      ${话条(v)}
      <div class="facts">${动 ? '<button class="f" data-a="改期">' : '<div>'}<small>期限</small><b>${d.期限 ? (n >= 0 && n <= 2 ? `${近日(d.期限)} ${解日(d.期限).getMonth() + 1}-${解日(d.期限).getDate()}` : 近日(d.期限)) : '没定'}${动 ? 图('右', 18) : ''}</b>${动 ? '</button>' : '</div>'}${动 ? '<button class="f" data-a="响">' : '<div>'}<small>提醒${没响(d) && d.提前 ? ` · 提前 ${d.提前} 分钟` : d.提醒 && !没响(d) ? ' · 响过了' : ''}</small><b class="${没响(d) || !d.提醒 ? '' : 'pst'}">${d.提醒 ? 点话(d).replace(/ 周./, '') : '不提醒'}${动 ? 图('右', 18) : ''}</b>${动 ? '</button>' : '</div>'}</div>
      ${d.要点 ? `<div class="card pt"><h4>要点</h4><p>${esc(d.要点)}</p></div>` : ''}
      ${k ? `<div class="card"><div class="rc">${环(k, 84)}<ul>${数.map(([t, c, x]) => `<li><i class="${c}"></i>${t}<b>${x}</b></li>`).join('')}</ul></div><div class="grid">${k.格.map(g => `<button class="cell ${格色[g.状态] || ''}" data-a="格" data-b="${esc(g.支行)}" ${动 ? '' : 'disabled'}><b>${esc(g.支行)}${齐(g) ? 图('勾', 16, 2.8) : ''}</b><span>${g.等 ? '等电脑记下' : g.状态 === '口头回复' && g.说明 ? esc(g.说明) : esc(g.状态) + (g.共 && !齐(g) && g.状态 !== '没见到' ? ` ${g.填了}/${g.共}` : '')}</span></button>`).join('')}</div></div>` : ''}
      ${d.记录.length ? `<div class="sec">经过</div><div class="card"><ul class="tl">${d.记录.map(x => `<li>${esc(顺(x.内容))}<small>${esc(x.时间)}　${esc(源名(x.来源))}${x.等 ? '　等电脑记下' : ''}</small></li>`).join('')}</ul></div>` : ''}</main>
    ${d.新 ? '' : `<div class="acts"><div>${结 ? `<button class="btn" data-a="重开">${图('重', 18)}重新打开</button>` : `<button class="say" data-a="记">${图('记', 19)}记一笔</button><button class="sq" data-a="改期" aria-label="改期限">${图('期', 21)}</button><button class="btn pri" data-a="办结">办结</button>`}</div></div>`}`;
  if (新 !== 上细) { el.innerHTML = 上细 = 新; el.scrollTop = 开着 ? y : 0; 顶字(); }
  el.classList.add('on');
}
const 顶字 = () => { const n = $('#sheet .nav'); if (n) n.classList.toggle('st2', $('#sheet').scrollTop > 76); };

/* ================================================================ 一层一层：详情、搜索、底下升起来的。返回键总是关最上面那层 */
const 层 = []; let 略 = 0;
const 推 = () => { if (后端.原生) return; if (略) return setTimeout(推, 40); history.pushState({层: 1}, ''); };
const 开层 = (名, 关) => { const i = 层.findIndex(x => x.名 === 名); if (i >= 0) { 层[i].关 = 关; return; } 层.push({名, 关}); document.body.classList.add('lockscroll'); 推(); };
function 收层(名, 自己退 = false) {
  const i = 名 ? 层.findIndex(x => x.名 === 名) : 层.length - 1;
  if (i < 0) return false;
  const x = 层.splice(i, 1)[0];
  if (!层.length) document.body.classList.remove('lockscroll');
  if (!自己退 && !后端.原生) { 略++; history.back(); }
  x.关(); return true;
}
addEventListener('popstate', () => { if (略) { 略--; return; } 收层(null, true); });
window.appBack = () => { if (收层()) return true; if (页 === '数据' && 数页 !== '总览') { 回总(); 画(); scrollTo(0, 0); return true; } if (页 === '数据' && 数家 !== '全行') { 数家 = '全行'; 画(); return true; } if (页 !== '今天' && 后端.看().开了) { 换页('今天'); return true; } return false; };
function 看(no) { 看着 = no; 后端.读(no); 开层('细', () => { 看着 = null; 画(); }); 画(); }
function 换页(p) { if (p === 页) { scrollTo({top: 0, behavior: 'smooth'}); if (p === '事项' && 选日 != null) { 选日 = null; 画(); } return; } 滚[页] = scrollY; 页 = p; 上画 = ''; 画(); scrollTo(0, 滚[p] || 0); $('.pg').classList.add('fresh'); }

let 交 = null;
function 纸(html, 提交) {                       // 底下升起来的一张
  const el = $('#dlg'), 早 = el.classList.contains('on'); $('#toast').classList.remove('on');
  el.innerHTML = `<form autocomplete="off">${html}</form>`; 交 = 提交; el.style.transform = '';
  const f = () => { el.classList.add('on'); $('#mask').classList.add('on'); const i = $('[data-f]', el); if (i) { i.focus({preventScroll: true}); if (i.value) i.setSelectionRange(i.value.length, i.value.length); } };      // 先露出来再聚焦，藏着的时候聚不上，键盘就不弹
  if (早) f(); else { el.scrollTop = 0; requestAnimationFrame(() => requestAnimationFrame(f)); }
  开层('纸', () => { 交 = null; el.style.transform = ''; el.classList.remove('on'); $('#mask').classList.remove('on'); if (document.activeElement) document.activeElement.blur(); });
}
const 头 = (t, s = '') => `<div class="hd"><h2>${esc(t)}</h2>${s ? `<p>${esc(s)}</p>` : ''}</div>`;
const 脚 = (钮, 类 = 'pri', 不 = '取消') => `<div class="foot"><button type="button" class="btn" data-a="收">${不}</button><button type="submit" class="btn ${类}">${钮}</button></div>`;
$('#mask').onclick = () => 收层('纸');
$('#dlg').addEventListener('submit', e => { e.preventDefault(); if (!交) return; const 话 = 交(Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, v.trim()]))); if (typeof 话 === 'string') return 说(话, {坏: true}); if (话 !== false) 收层('纸'); });

/* 选日子：上面几个常用的，下面一张月历 */
let 历态 = null;
function 历画() {
  const {年, 月, 选} = 历态, 首 = new Date(年, 月, 1), 空格 = (首.getDay() + 6) % 7, 天 = new Date(年, 月 + 1, 0).getDate(), 今 = 日(), v = 后端.看();
  const 忙 = new Set(v.态 ? 现(v).进行.map(d => d.期限).filter(Boolean) : []), 早 = 年 * 12 + 月 <= new Date().getFullYear() * 12 + new Date().getMonth();
  const 五 = (() => { const k = (5 - new Date().getDay() + 7) % 7; return 加天(k); })(), 下一 = 加天((8 - (new Date().getDay() || 7)) || 7);
  const 快 = [['今天', 加天(0)], ['明天', 加天(1)], ...(差(五) > 1 ? [['周五', 五]] : []), ...(差(下一) > 1 ? [['下周一', 下一]] : []), ['不定期限', '']];
  $('#cal').innerHTML = `<div class="qk">${快.map(([t, x]) => `<button type="button" data-a="挑" data-v="${x}" class="${选 === x ? 'on' : ''}">${t}</button>`).join('')}</div>
    <div class="cal"><div class="h"><b>${年}年${月 + 1}月</b><button type="button" class="ib" data-a="翻" data-v="-1" ${早 ? 'disabled' : ''} aria-label="上个月">${图('左')}</button><button type="button" class="ib" data-a="翻" data-v="1" aria-label="下个月">${图('右')}</button></div>
    <div class="g">${[...'一二三四五六日'].map(x => `<span>${x}</span>`).join('')}${'<span></span>'.repeat(空格)}${[...Array(天)].map((_, i) => { const x = 日(new Date(年, 月, i + 1)); return `<button type="button" data-a="挑" data-v="${x}" class="${x === 今 ? 't' : ''} ${x === 选 ? 'on' : ''}" ${x < 今 ? 'disabled' : ''}>${i + 1}${忙.has(x) ? '<i></i>' : ''}</button>`; }).join('')}</div></div>`;
  const 钮 = $('#dlg [type=submit]'); if (钮 && 历态.钮) 钮.textContent = 历态.钮(选);
}
function 选期(选, 钮) { const d = 选 && 差(选) >= 0 ? 解日(选) : new Date(); 历态 = {年: d.getFullYear(), 月: d.getMonth(), 选: 选 || '', 钮}; 历画(); }

/* ---------------------------------------------------------------- 几张纸 */
function 问记(d) { 纸(头('记一笔', d.标题) + `<textarea class="ta" name="内容" maxlength="400" placeholder="比如：问过了，说周五交" data-f></textarea>${脚('记下')}`, f => { if (!f.内容) return '还没写内容'; 后端.点({做: '记', 编号: d.编号, 认: d.认, 内容: f.内容}); 后端.震(1); 说('记下了，正在发给电脑'); }); }
function 问期(d) {
  纸(头('改期限', d.标题) + `<div id="cal"></div>${脚('改')}`, () => { const x = 历态.选 || null; if (x === (d.期限 || null)) return '期限没变'; const 点 = 挪点(d, x), 挪 = 点 !== (d.提醒 || ''), 号 = 后端.点({做: '改期', 编号: d.编号, 认: d.认, 期限: x || '', ...(挪 ? {提醒: 点, 提前: 点 ? d.提前 || 0 : 0} : {})}, 4500); 后端.震(1); 说((x ? `期限改到${近日(x)}` : '期限去掉了') + (!挪 ? '' : 点 ? `，${点.slice(11)} 提醒也跟着挪` : '，提醒的点已经过了，不响了'), {撤: 号}); });
  选期(d.期限, x => x ? `改到${近日(x)}` : '不定期限');
}
function 问结(d) {
  const 缺 = d.回执 ? d.回执.格.filter(g => !齐(g)) : [];
  纸(头('办结', d.标题) + `${缺.length ? `<div class="note">${图('警', 18)}<span>还差 ${缺.length} 家没交：${esc(缺.slice(0, 6).map(g => g.支行).join('、'))}${缺.length > 6 ? ' 等' : ''}</span></div>` : ''}<div class="qk"></div><input class="in" name="说明" maxlength="150" placeholder="办结说明，可以不写">${脚(缺.length ? '仍然办结' : '办结')}`, f => { 结(d, f.说明); });
}
function 结(d, 说明 = '') { const 号 = 后端.点({做: '办结', 编号: d.编号, 认: d.认, 说明}, 4500); 后端.震(2); 收层('细'); 说(`办结了「${d.标题}」`, {撤: 号}); }
/* 选几点响：上面挑哪天，中间拨钟点，下面选早几分钟。el＝放在哪；变＝拨一下告诉一声 */
let 响态 = null;
function 响画(el, 初, 变) {
  const 今 = Date.now(), 整 = new Date(Math.ceil((今 + 9e5) / 18e5) * 18e5), 用 = 初.提醒 && 点刻(初.提醒) > 今 ? 初.提醒 : 初.期限 && 差(初.期限) > 0 ? `${初.期限} 09:00` : `${日(整)} ${时分(整)}`;
  响态 = {日: 用.slice(0, 10), 时: +用.slice(11, 13), 分: +用.slice(14), 提前: 初.提前 || 0};
  const 天 = [...Array(30)].map((_, i) => 加天(i)); if (差(响态.日) >= 30) 天.push(响态.日);
  const 分们 = [...Array(12)].map((_, i) => i * 5); if (响态.分 % 5) { 分们.push(响态.分); 分们.sort((a, b) => a - b); }
  const 早们 = [[0, '到点响'], [10, '提前 10 分'], [30, '提前 30 分']]; if (响态.提前 && !早们.some(x => x[0] === 响态.提前)) 早们[1] = [响态.提前, `提前 ${响态.提前} 分`];
  el.innerHTML = `<div class="dys" data-x="dys">${天.map(x => `<button type="button" data-v="${x}"><small>${差(x) === 0 ? '今天' : 差(x) === 1 ? '明天' : 周(解日(x))}</small><b>${解日(x).getDate()}</b><i>${解日(x).getDate() === 1 || 差(x) >= 30 ? 解日(x).getMonth() + 1 + '月' : ''}</i></button>`).join('')}</div>
    <div class="whs"><div class="whl" data-k="时" tabindex="0" role="listbox" aria-label="几点">${[...Array(24)].map((_, i) => `<b data-v="${i}">${p2(i)}</b>`).join('')}</div><u>:</u><div class="whl" data-k="分" tabindex="0" role="listbox" aria-label="几分">${分们.map(i => `<b data-v="${i}">${p2(i)}</b>`).join('')}</div></div>
    <div class="tri">${早们.map(([v, t]) => `<button type="button" data-e="${v}">${t}</button>`).join('')}</div>`;
  const 亮 = 说 => { el.querySelectorAll('.dys button').forEach(x => x.classList.toggle('on', x.dataset.v === 响态.日)); el.querySelectorAll('.tri button').forEach(x => x.classList.toggle('on', +x.dataset.e === 响态.提前)); el.querySelectorAll('.whl').forEach(w => w.querySelectorAll('b').forEach(x => x.classList.toggle('on', +x.dataset.v === 响态[w.dataset.k]))); if (说) 变(响值()); };
  el.querySelectorAll('.whl').forEach(w => {
    const 项 = [...w.children], 对 = 顺滑 => w.scrollTo({top: 项.findIndex(x => +x.dataset.v === 响态[w.dataset.k]) * 44, behavior: 顺滑 ? 'smooth' : 'instant'});
    对(); let 等 = 0;
    w.addEventListener('scroll', () => { cancelAnimationFrame(等); 等 = requestAnimationFrame(() => { const x = 项[Math.max(0, Math.min(项.length - 1, Math.round(w.scrollTop / 44)))], n = +x.dataset.v; if (n === 响态[w.dataset.k]) return; 响态[w.dataset.k] = n; 后端.震(0); 亮(true); }); }, {passive: true});
    w.onclick = e => { const b = e.target.closest('b'); if (b) { 响态[w.dataset.k] = +b.dataset.v; 亮(true); 对(true); } };
    w.onkeydown = e => { const k = {ArrowUp: -1, ArrowDown: 1}[e.key]; if (!k) return; e.preventDefault(); const i = 项.findIndex(x => +x.dataset.v === 响态[w.dataset.k]) + k; if (项[i]) { 响态[w.dataset.k] = +项[i].dataset.v; 亮(true); 对(); } };
  });
  $('.dys', el).onclick = e => { const b = e.target.closest('button'); if (b) { 响态.日 = b.dataset.v; 后端.震(0); 亮(true); } };
  $('.tri', el).onclick = e => { const b = e.target.closest('button'); if (b) { 响态.提前 = +b.dataset.e; 后端.震(0); 亮(true); } };
  亮(); const 在 = $('.dys .on', el); if (在) $('.dys', el).scrollLeft = 在.offsetLeft - 60;
  变(响值());
}
const 响值 = () => { const 提醒 = `${响态.日} ${p2(响态.时)}:${p2(响态.分)}`; return {提醒, 提前: 响态.提前, 过: 点刻(提醒) - 响态.提前 * 6e4 <= Date.now()}; };
const 网注 = () => 后端.原生 ? '' : '<p class="hint">网页版只管定时间，自己不会响。装了「有数」应用的手机到点响，电脑开着也会弹</p>';
function 问响(d) {
  纸(头('几点提醒', d.标题) + `<div id="rng"></div>${网注()}<div class="foot"><button type="button" class="btn" data-a="${d.提醒 ? '不响' : '收'}" data-no="${esc(d.编号)}">${d.提醒 ? '不提醒' : '取消'}</button><button type="submit" class="btn pri"></button></div>`, () => {
    const x = 响值(); if (x.过) return '这个点已经过了，往后拨一拨';
    if (x.提醒 === d.提醒 && x.提前 === (d.提前 || 0)) return; 后端.点({做: '提醒', 编号: d.编号, 认: d.认, 提醒: x.提醒, 提前: x.提前}); 后端.震(1); 说(`定好了，${点话(x)}${x.提前 ? ` 提前 ${x.提前} 分钟` : ''}响`);
  });
  响画($('#rng'), d, x => { const b = $('#dlg [type=submit]'); b.textContent = x.过 ? '这个点已经过了' : `${点话(x).replace(/ 周./, '')} 响`; b.disabled = x.过; });
}
function 问留(日0 = '') {
  let 选 = 日0 || 日();
  纸(头('记一行工作留痕', '做完了什么，月初写进上个月的工作记录') + `<textarea class="ta" name="内容" maxlength="300" placeholder="比如：开完碰头会，定下周三前交材料" data-f></textarea><div class="qk" id="hd">${[0, -1, -2, -3, -4, -5, -6].map(n => { const x = 加天(n); return `<button type="button" data-v="${x}">${n === 0 ? '今天' : n === -1 ? '昨天' : 周(解日(x)) + ' ' + 解日(x).getDate() + '日'}</button>`; }).join('')}</div>${脚('记下')}`, f => {
    if (!f.内容) return '先写做了什么'; 后端.点({做: '留', 内容: f.内容.replace(/\s*\n\s*/g, '；'), 日: 选}); 后端.震(1); 说('记进工作留痕了');
  });
  const 亮 = () => $('#hd').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === 选)); 亮();
  $('#hd').onclick = e => { const b = e.target.closest('button'); if (b) { 选 = b.dataset.v; 后端.震(0); 亮(); } };
}
function 看痕(序) {
  const x = 现痕(后端.看()).find(y => String(y.序号) === 序); if (!x) return;
  纸(头(差(x.日) === 0 ? '今天' : `${月日(x.日)} ${周(解日(x.日))}`, [x.类, x.来源 === '手机' ? '手机上记的' : x.来源 === '工作台' ? '电脑上记的' : ''].filter(Boolean).join('　')) + `<p class="hw">${esc(x.内容)}</p><div class="foot ${x.等 ? 'one' : ''}">${x.等 ? '' : '<button type="submit" class="btn red">去掉</button>'}<button type="button" class="btn" data-a="收">关闭</button></div>`, () => { 后端.点({做: '抹', 序号: x.序号, 认: x.认, 内容: x.内容}); 后端.震(1); 说('去掉了'); });
}
function 问加(期 = '') {
  let 手选 = !!期, 有点 = false, 响 = {提醒: '', 提前: 0}, 手响 = false, 开 = '';      // 手选、手响＝自己点过的，就不再跟着打的字变；开＝底下正摊着哪一块
  纸(`<div class="hd"></div><textarea class="big" name="标题" maxlength="80" rows="2" placeholder="要跟什么事？比如：明天下午3点去交材料" data-f></textarea><div id="more"></div><div class="addf"><button type="button" class="lb" id="lb"></button><button type="button" class="lb" id="xb"></button><button type="button" class="lb" id="pt">要点</button></div><div id="cal"></div><div id="rng"></div><button class="btn pri ful" type="submit">${图('发', 18)}落一件</button>`, f => {
    if (!f.标题) return '先写是什么事';
    if (响.提醒 && 点刻(响.提醒) - 响.提前 * 6e4 <= Date.now()) return '提醒的点已经过了，往后拨一拨';
    后端.点({做: '落', 标题: f.标题.replace(/\s*\n\s*/g, ' '), 期限: 期 || 响.提醒.slice(0, 10), 要点: f.要点 || '', ...(响.提醒 ? 响 : {})}); 后端.震(1); 说(响.提醒 ? `加好了，${点话(响)}${响.提前 ? ` 提前 ${响.提前} 分钟` : ''}响` : '加好了，正在发给电脑');
    if (页 === '事项' && 筛 !== '全部') { 筛 = '全部'; 画(); }
  });
  const lb = $('#lb'), xb = $('#xb'), 标 = () => {
    lb.innerHTML = 图('历', 18) + (期 ? 近日(期).replace(/ 周./, '') : '期限'); lb.classList.toggle('on', !!期);
    xb.innerHTML = 图('钟', 18) + (响.提醒 ? (响.提醒.slice(0, 10) === 期 ? '' : 近日(响.提醒.slice(0, 10)).replace(/ 周./, '') + ' ') + 响.提醒.slice(11) + (响.提前 ? ` 早${响.提前}分` : '') : '提醒'); xb.classList.toggle('on', !!响.提醒);
  };
  const 摊 = k => { const 原 = 开; 开 = 原 === k ? '' : k; $('#cal').innerHTML = ''; $('#rng').innerHTML = ''; if (开) document.activeElement.blur(); return !!开; };
  标();
  $('#dlg textarea').oninput = e => { const x = 认话(e.target.value); if (!手选) 期 = x.期限; if (!手响) { 响 = x.提醒 ? {提醒: 手选 && 期 ? 期 + x.提醒.slice(10) : x.提醒, 提前: x.提前} : {提醒: '', 提前: 0}; if (响.提醒 && 点刻(响.提醒) <= Date.now()) 响 = {提醒: '', 提前: 0}; } 标(); };
  $('#dlg textarea').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#dlg form').requestSubmit(); } };
  $('#pt').onclick = () => { if (!有点) { 有点 = true; $('#more').innerHTML = '<textarea class="ta" name="要点" maxlength="300" placeholder="要点，可以不写"></textarea>'; $('#pt').classList.add('on'); } $('#more textarea').focus(); };
  lb.onclick = () => { if (!摊('历')) return; 选期(期); $('#cal').onclick = e => { const b = e.target.closest('[data-a=挑]'); if (!b) return; 手选 = true; if (响.提醒 && b.dataset.v && 响.提醒.slice(0, 10) === 期) 响.提醒 = b.dataset.v + 响.提醒.slice(10); 期 = b.dataset.v; 标(); }; };
  xb.onclick = () => {
    if (!摊('响')) return;
    const 块 = $('#rng'); 块.innerHTML = `<div id="rn2"></div><button type="button" class="more" id="rno">不提醒</button>${网注()}`;
    响画($('#rn2'), {...响, 期限: 期}, x => { 手响 = true; if (!手选 && (!期 || 期 === 响.提醒.slice(0, 10))) 期 = x.提醒.slice(0, 10); 响 = {提醒: x.提醒, 提前: x.提前}; 标(); });
    $('#rno').onclick = () => { 响 = {提醒: '', 提前: 0}; 手响 = true; 标(); 摊('响'); };
  };
}
function 问格(d, 支) {
  const g = d.回执.格.find(x => x.支行 === 支);
  if (齐(g)) return 说(`${支}已经${g.状态}了`);
  纸(头(支, `${d.标题}　现在：${g.状态}`) + `<input class="in" name="说明" maxlength="300" placeholder="口头怎么说的，比如：说周五交" value="${esc(g.状态 === '口头回复' ? g.说明 : '')}" data-f><div class="qk">${['说今天交', '说明天交', '说周五交', '在催网点'].map(t => `<button type="button" data-a="填" data-v="${t}">${t}</button>`).join('')}</div>${g.状态 === '口头回复' ? `<div class="foot"><button type="button" class="btn red" data-a="去标" data-no="${esc(d.编号)}" data-b="${esc(支)}">去掉标记</button><button class="btn pri" type="submit">记口头回复</button></div>` : 脚('记口头回复')}`,
    f => { 后端.点({做: '标', 编号: d.编号, 认: d.认, 支行: 支, 状态: '口头回复', 说明: f.说明}); 后端.震(1); 说(`${支}的口头回复记下了`); });
}
function 看支(支) {
  const x = 现().进行.filter(d => d.回执).map(d => ({d, g: d.回执.格.find(g => g.支行 === 支)})).filter(x => x.g);
  纸(头(支, `${x.length} 件在收，${x.some(y => !齐(y.g)) ? `还差 ${x.filter(y => !齐(y.g)).length} 件` : '都交齐了'}`) + `<ul class="bl">${x.map(({d, g}) => `<li><div data-a="支到" data-no="${esc(d.编号)}">${esc(d.标题)}<small class="${格色[g.状态] === 'ok' ? 'c-g' : 格色[g.状态] === 'warn' ? 'c-warn' : 格色[g.状态] === 'info' ? 'c-b' : ''}">${esc(g.状态)}${g.共 && 格色[g.状态] === 'warn' ? ` ${g.填了}/${g.共}` : ''}${g.说明 && !齐(g) ? '：' + esc(g.说明) : ''}　${期话(差(d.期限))}</small></div>${齐(g) ? '' : `<button type="button" class="sm" data-a="支记" data-no="${esc(d.编号)}" data-b="${esc(支)}">记回复</button>`}</li>`).join('')}</ul><div class="foot one"><button type="button" class="btn" data-a="收">关闭</button></div>`, () => false);
}

/* ================================================================ 提示 */
let 说钟, 横钟;
function 说(t, {坏 = false, 撤 = null, 久 = 0} = {}) {
  const el = $('#toast'); clearTimeout(说钟);
  el.innerHTML = `<span>${esc(t)}</span>${撤 ? `<button data-a="撤" data-v="${esc(撤)}">撤销</button>` : ''}`;
  el.className = 'snk on' + (坏 ? ' bad' : ''); 说钟 = setTimeout(() => el.className = 'snk', 久 || (撤 ? 4300 : 坏 ? 5000 : 2400));
}
function 来消息(新) {                       // 电脑上有变化：从顶上落下来一条，点它就打开那件事
  if (!新.length) return;
  if (页 === '数据' && 新.some(x => x.编号 === 数号)) 后端.读(数号);
  const x = 新[0], 一 = new Set(新.map(y => String(y.编号))).size === 1, el = $('#ban'); clearTimeout(横钟);
  el.innerHTML = `<i>${图(x.编号 === 数号 ? '数' : /回执到了/.test(x.文) ? '档' : '脑', 21)}</i><div><b>${新.length === 1 ? esc(顺(x.文)) : `电脑上有 ${新.length} 处变化`}</b><small>${esc(一 ? x.题 : [...new Set(新.map(y => y.题))].join('、'))}</small></div>`;
  el.dataset.no = 一 ? x.编号 : ''; el.className = 'ban on'; 后端.震(1); 横钟 = setTimeout(() => el.className = 'ban', 6000);
}
{ let y = 0; $('#ban').addEventListener('touchstart', e => y = e.touches[0].clientY, {passive: true}); $('#ban').addEventListener('touchmove', e => { if (e.touches[0].clientY < y - 14) $('#ban').className = 'ban'; }, {passive: true}); }      // 往上一推就收走
$('#ban').onclick = () => { const no = $('#ban').dataset.no; $('#ban').className = 'ban'; 收层('纸'); if (no === 数号) 到数(); else if (no) 看(no); else { while (收层()); if (页 !== '动态') 换页('动态'); 后端.读(); 画(); } };

/* ================================================================ 点 */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  const a = b.dataset.a, no = b.dataset.no || 看着, d = no != null && no !== '' ? 找(no) : null;
  if (a === '页') { const 去 = b.dataset.v; 换页(去); if (去 === '动态') setTimeout(() => { if (页 === '动态') { 后端.读(); 画(); } }, 1500); else if (去 === '数据' && 有数(后端.看())) { 后端.读(数号); 画(); } }
  else if (/^(数[指段排翻家选细页多]|榜项)$/.test(a)) 数点(a, b);
  else if (/^(表[行排全]|注开|释)$/.test(a)) 板点(a, b.dataset.v);
  else if (a === '态') 换页('我的');
  else if (a === '到数') { 数指 = b.dataset.v; 数家 = '全行'; 到数(); scrollTo(0, 0); }
  else if (a === '刷') { 说('正在看信箱'); await 后端.刷(); const v = 后端.看(); 说(v.网 === 'ok' ? '已经是最新的' : v.错话, {坏: v.网 !== 'ok'}); }
  else if (a === '选日') { const n = +b.dataset.v; 选日 = 选日 === n ? null : n; if (筛 === '已办结') 筛 = '全部'; 后端.震(0); 画(); }
  else if (a === '筛') { 筛 = b.dataset.v; if (筛 === '已办结') 选日 = null; 画(); }
  else if (a === '搜') { 搜 = ''; 开层('搜', () => { 搜 = null; 画(); }); 画(); }
  else if (a === '退搜') 收层('搜');
  else if (a === '看') { if (no === 数号) 到数(); else if (d) 看(d.编号); else 说('这件已经不在列表里了'); }
  else if (a === '回') 收层('细');
  else if (a === '收') 收层('纸');
  else if (a === '勾') {
    if (!d) return;
    if (d.回执 && d.回执.格.some(g => !齐(g))) return 问结(d);
    const 盒 = b.closest('.sw'); 盒.classList.add('dn'); 后端.震(2); 手 = true;
    setTimeout(() => { 盒.style.height = 盒.offsetHeight + 'px'; 盒.offsetHeight; 盒.style.height = 0; 盒.style.marginBottom = 0; 盒.style.opacity = 0; }, 330);
    setTimeout(() => { 手 = 欠画 = false; const 号 = 后端.点({做: '办结', 编号: d.编号, 认: d.认, 说明: ''}, 4500); 说(`办结了「${d.标题}」`, {撤: 号}); }, 580);
  }
  else if (a === '撤') { $('#toast').className = 'snk'; if (await 后端.撤(b.dataset.v)) { 后端.震(1); 画(); } else 说('已经发给电脑了，打开那件事再改', {坏: true}); }
  else if (a === '办结') 问结(d);
  else if (a === '重开') { 后端.点({做: '重开', 编号: d.编号, 认: d.认}); 后端.震(1); 说('重新打开了'); }
  else if (a === '改期') { 收滑(); 问期(d); }
  else if (a === '记') { 收滑(); 问记(d); }
  else if (a === '响') 问响(d);
  else if (a === '不响') { 后端.点({做: '提醒', 编号: d.编号, 认: d.认, 提醒: '', 提前: 0}); 后端.震(1); 收层('纸'); 说('不提醒了'); }
  else if (a === '留') 问留();
  else if (a === '看痕') 看痕(b.dataset.v);
  else if (a === '痕月') { 痕月 = +b.dataset.v; 画(); }
  else if (a === '去试响') { 后端.去('试响'); 说('5 秒后响，现在可以锁屏', {久: 4500}); }
  else if (a === '加') 问加(b.dataset.v || (选日 != null ? 加天(选日) : ''));
  else if (a === '格') 问格(d, b.dataset.b);
  else if (a === '填') { const i = $('#dlg .in'); i.value = b.dataset.v; }
  else if (a === '去标') { 后端.点({做: '标', 编号: d.编号, 认: d.认, 支行: b.dataset.b, 状态: '清除'}); 收层('纸'); 说('标记去掉了'); }
  else if (a === '挑') { 历态.选 = b.dataset.v; if (b.dataset.v) { const x = 解日(b.dataset.v); 历态.年 = x.getFullYear(); 历态.月 = x.getMonth(); } 后端.震(0); 历画(); }
  else if (a === '翻') { const x = new Date(历态.年, 历态.月 + +b.dataset.v, 1); 历态.年 = x.getFullYear(); 历态.月 = x.getMonth(); 历画(); }
  else if (a === '支看') { 支看 = b.dataset.v; 画(); }
  else if (a === '支') 看支(b.dataset.b);
  else if (a === '支到') { 收层('纸'); 看(d.编号); }
  else if (a === '支记') 问格(d, b.dataset.b);
  else if (a === '停过') { const v = 后端.看().设; 纸(头('手机把后台停掉了', `${停话(v.停过)}，期间电脑上的变化没有响。现在已经接上了`) + `<ol class="how"><li>打开最近任务，按住「有数」那张卡片，点<b>锁</b>的图标。锁上以后，划掉、一键清理都不会停它</li><li>「开机自启动」要开着${v.自启权 === false ? '，<b>现在是关的</b>' : ''}</li></ol>${脚('去看自启动', 'pri', '知道了')}`, () => { 后端.去('自启'); }); 后端.设('停过', ''); 画(); }
  else if (a === '开关') { const v = 后端.看().设; await 后端.设(b.dataset.v, !v[b.dataset.v]); 后端.震(0); 画(); }
  else if (a === '外观') 纸(头('外观', '点一下就换，只管这台手机') + `<div class="skn">${皮们.map(({键: k, 名: n}) => `<button type="button" data-a="换肤" data-k="皮肤" data-v="${k}"><span class="mini"><i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i><i class="e"></i><i class="f"></i></span>${n}</button>`).join('')}</div><div class="tri">${[['自动', '跟随手机'], ['浅', '浅色'], ['深', '深色']].map(([k, n]) => `<button type="button" data-a="换肤" data-k="外观" data-v="${k}">${n}</button>`).join('')}</div>`), 肤亮();
  else if (a === '换肤') { await 后端.设(b.dataset.k, b.dataset.v); 后端.震(0); 上色(); 上画 = ''; 画(); 肤亮(); }
  else if (a.startsWith('去')) 后端.去(a.slice(1));
  else if (a === '装') 后端.装();
  else if (a === '锁') 后端.锁();
  else if (a === '清') 纸(头('清掉配对？', '这台手机上的口令和缓存都会删掉，再用要重新配对。电脑上的事项不受影响。') + 脚('清掉', 'red', '先不清'), () => { 收层('纸'); 后端.清(); return false; });
  else if (a.startsWith('门')) 后端.门点(a.slice(1));
});

/* ================================================================ 手指：左滑出按钮、下拉同步、拖着关上 */
let 滑 = null, 拉 = null, 拖 = null;
const 收滑 = 除 => document.querySelectorAll('.sw.op').forEach(x => { if (x !== 除) { x.classList.remove('op'); $('.row', x).style.transform = ''; } });
const 放手 = () => { 手 = false; if (欠画) { 欠画 = false; 画(); } };
document.addEventListener('touchstart', e => {
  const t = e.touches[0], s = e.target.closest('.sw'), h = e.target.closest('.hd');
  if (e.touches.length > 1) return;
  if (!e.target.closest('.sw.op')) 收滑();
  if (s && $('.ac', s)) 滑 = {s, r: $('.row', s), x: t.clientX, y: t.clientY, 起: s.classList.contains('op') ? -148 : 0, 定: 0, 今: 0};
  if (h && h.closest('#dlg')) 拖 = {y: t.clientY, d: 0};
  if (!层.length && scrollY <= 0 && 后端.看().开了) 拉 = {x: t.clientX, y: t.clientY, d: 0};
}, {passive: true});
document.addEventListener('touchmove', e => {
  const t = e.touches[0];
  if (滑) {
    const dx = t.clientX - 滑.x, dy = t.clientY - 滑.y;
    if (!滑.定) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; 滑.定 = Math.abs(dx) > Math.abs(dy) * 1.3 && (dx < 0 || 滑.起) ? 1 : -1; if (滑.定 > 0) { 手 = true; 拉 = null; 滑.s.classList.add('mv'); } }
    if (滑.定 > 0) { let x = 滑.起 + dx; x = x > 0 ? 0 : x < -148 ? -148 + (x + 148) * .25 : x; 滑.今 = x; 滑.r.style.transform = `translateX(${x}px)`; return; }
  }
  if (拖) { 拖.d = Math.max(0, t.clientY - 拖.y); $('#dlg').classList.add('mv'); $('#dlg').style.transform = `translateY(${拖.d}px)`; return; }
  if (拉) { const d = t.clientY - 拉.y; if (d < 0 || scrollY > 0 || Math.abs(t.clientX - 拉.x) > Math.abs(d)) { if (拉.d) $('#ptr').style.transform = ''; 拉 = null; return; } 拉.d = d; const p = $('#ptr'); p.className = 'ptr'; p.style.transform = `translateY(${Math.min(d * .42, 92) - 50}px)`; p.firstElementChild.style.transform = `rotate(${d * 1.6}deg)`; }
}, {passive: true});
const 抬 = async () => {
  if (滑) { const {s, r, 定, 今} = 滑; 滑 = null; if (定 > 0) { s.classList.remove('mv'); const 开 = 今 < -62; s.classList.toggle('op', 开); r.style.transform = 开 ? 'translateX(-148px)' : ''; 放手(); } }
  if (拖) { const d = 拖.d, el = $('#dlg'); 拖 = null; el.classList.remove('mv'); el.style.transform = ''; if (d > 90) 收层('纸'); }
  if (拉) {
    const d = 拉.d, p = $('#ptr'); 拉 = null; if (!d) return;
    p.classList.add('bk'); p.firstElementChild.style.transform = '';
    if (d < 130) { p.style.transform = ''; return; }
    p.classList.add('go'); p.style.transform = 'translateY(26px)'; 后端.震(0);
    const t0 = Date.now(); await 后端.刷(); setTimeout(() => { p.classList.remove('go'); p.style.transform = ''; const v = 后端.看(); if (v.网 !== 'ok') 说(v.错话, {坏: true}); }, Math.max(0, 500 - (Date.now() - t0)));
  }
};
document.addEventListener('touchend', 抬); document.addEventListener('touchcancel', 抬);
$('#sheet').addEventListener('scroll', 顶字, {passive: true});

/* ================================================================ 深色浅色 */
const 暗 = matchMedia('(prefers-color-scheme:dark)');
/* 皮肤：加一套＝这里一行、app.css 两段令牌和一个小样、安卓 MainActivity.skin() 一支；制度库照样来一遍 */
const 皮们 = [{键: '绿', 名: '标准绿', 码: ''}, {键: '素白', 名: '素白青瓷', 码: 'w'}, {键: '玄黑', 名: '玄黑松绿', 码: 'k'}, {键: '霁蓝', 名: '霁蓝描金', 码: 'b'}];
const 皮 = () => 皮们.find(x => x.键 === (后端.看().设 || {}).皮肤) || 皮们[0], 素白 = () => 皮().码 === 'w';
function 肤亮() { const s = 后端.看().设, 现在 = {皮肤: 皮().键, 外观: s.外观 || '自动'}; for (const x of $('#dlg').querySelectorAll('[data-a="换肤"]')) { const 是 = 现在[x.dataset.k] === x.dataset.v; x.classList.toggle('on', 是); x.setAttribute('aria-pressed', 是); } }
function 上色() { const s = (后端.看().设 || {}).外观 || '自动'; document.documentElement.dataset.skin = 皮().码; document.documentElement.dataset.theme = s === '深' || s === '自动' && (后端.暗 ? 后端.暗() : 暗.matches) ? 'dark' : 'light'; }
暗.addEventListener('change', () => { 上色(); 上画 = ''; 画(); });
$('#ptr').innerHTML = 图('刷', 20, 2.2);
/* 过了零点，日期和「今天」要跟着换 */
let 今日 = 日(); setInterval(() => { if (日() !== 今日) { 今日 = 日(); 选日 = null; } 画(); }, 30000);
