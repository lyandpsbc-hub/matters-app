'use strict';
/* 事项联动 · 「数据」页里的各页：电脑上展示台的每一块照样搬过来。
   一块里是几种现成的样式（kpis 大数字、table 表、bars 横条、tiers 色块、note 说明、tag 标签），送来什么画什么；
   电脑上加了新的一块，这里不用改。表在手机上放不下：第一列钉住、左右划，点一行从底下升起来看整行 */
const 表们 = {}, 表态 = {}, 注态 = {};      // 表们＝画过的表，点行的时候用；表态＝排序、展没展开
const 数值 = v => { if (v == null || v === '' || typeof v === 'boolean') return null; const n = typeof v === 'number' ? v : Number(String(v).replace(/[,，]/g, '')); return isFinite(n) ? n : null; };
/* 粗＝表里用，一百以上不留小数；细＝点开看，照原表留两位 */
function 值字(n, 样 = 'wan', 带号 = false, 粗 = false) {
  if (Math.abs(n) < 5e-10) n = 0;
  const 号 = 带号 ? 正负(n) : 负(n);
  if (样 === 'int') return 号 + 千(Math.round(n));
  if (样 === 'pct') return 号 + 千(n * 100, 1) + '%';
  if (样 === 'num3') return 号 + 千(n, 3);
  if (!粗) return 号 + 千(n, 2);
  return Math.abs(n) >= 100 ? 号 + 千(n) : 号 + Math.abs(n).toLocaleString('zh-CN', {maximumFractionDigits: 1});
}
const 格类 = (c, n) => c.signed ? (n < 0 ? 'c-bad' : n > 0 ? 'c-g' : '') : c.tone === 'rate' ? (n < .8 ? 'c-bad' : n < 1 ? 'c-warn' : 'c-g') : '';
const 签 = (t, 色 = '') => `<span class="lb ${esc(色)}">${esc(t)}</span>`;

function 件(w, 号) {
  if (w.type === 'kpis') return `${w.title ? `<h4>${esc(w.title)}</h4>` : ''}<div class="ks">${(w.items || []).map(大数).join('')}</div>`;
  if (w.type === 'table') { 表们[号] = w; return 表(w, 号); }
  if (w.type === 'bars') return `${w.title ? `<h4>${esc(w.title)}</h4>` : ''}<div class="bs">${(w.items || []).map(b => `<div><span>${连(b.label)}</span><b>${esc(b.text || '')}</b>${b.sub ? `<small>${连(b.sub)}</small>` : ''}<svg width="100%" height="8" aria-hidden="true"><rect class="t0" width="100%" height="8" rx="4"/><rect class="${esc(b.tone || '')}" width="${Math.max(.6, Math.min(100, (数值(b.value) || 0) * 100)).toFixed(1)}%" height="8" rx="4"/></svg></div>`).join('')}</div>${w.note ? 注([w.note], 号) : ''}`;
  if (w.type === 'tiers') { const i = w.items || []; return `${w.title ? `<h4>${esc(w.title)}</h4>` : ''}<div class="ts">${i.map(t => `<button type="button" class="${esc(t.tone || '')}" data-a="释" data-v="${esc(t.title || '')}"><b>${esc(t.label)}</b><small>${esc(t.sub || '')}</small></button>`).join('')}</div>${(w.legend || []).length ? `<div class="lg">${w.legend.map(l => `<span><i class="${esc(l.tone || '')}"></i>${esc(l.text)}<b>${i.filter(x => x.tone === l.tone).length}</b></span>`).join('')}</div>` : ''}`; }
  if (w.type === 'note') return (w.lines || []).length ? (w.title ? `<h4>${esc(w.title)}</h4>` : '') + 注(w.lines, 号) : '';
  if (w.type === 'tag') return `<div>${签(w.text, w.tone)}</div>`;
  return '';
}
function 大数(k) {
  const n = 数值(k.value), 大 = n != null && (k.fmt || 'wan') === 'wan' && k.unit === '万元' && Math.abs(n) >= 1e5, 号 = k.signed ? 正负 : 负;
  const 字 = n == null ? esc(k.value ?? '—') : 大 ? 号(n) + 千(n / 1e4, 2) : 值字(n, k.fmt, k.signed), 位 = n == null ? '' : 大 ? '亿元' : k.unit || '';
  const 色 = k.signed && n != null ? (n < 0 ? 'bad' : n > 0 ? 'ok' : '') : k.tone || '', 注们 = [...(大 ? [千(n, 2) + ' 万元'] : []), ...(Array.isArray(k.sub) ? k.sub : [k.sub])].filter(s => s && !(大 && /^约 [\d.,-]+ 亿元$/.test(s)));
  const 内 = `<small>${连(k.label)}${k.hint ? 图('知', 13, 2) : ''}</small><b>${字}<i>${esc(位)}</i></b>${注们.map(s => `<em>${连(s)}</em>`).join('')}`;
  return k.hint ? `<button type="button" class="k ${esc(色)}" data-a="释" data-v="${esc(k.hint)}">${内}</button>` : `<div class="k ${esc(色)}">${内}</div>`;
}
/* 说明长了先露两行，点一下全展开 */
function 注(行, 号) { const 长 = 行.join('').length > 88, 开 = 注态[号]; return `<div class="nt ${长 && !开 ? 'cut' : ''}" ${长 ? `data-a="注开" data-v="${esc(号)}"` : ''}>${行.map(l => `<p>${esc(l)}</p>`).join('')}</div>`; }

function 格子(c, r, 宽) {
  const v = r[c.key];
  if (c.fmt === 'text') return `<td class="tx${String(v ?? '').length > 9 ? ' lo' : ''}">${esc(v ?? '')}</td>`;
  if (c.fmt === 'tag') return `<td class="tx">${v ? 签(v, (c.tags || {})[v]) : ''}</td>`;
  const n = 数值(v); if (n == null) return `<td class="nil">${typeof v === 'string' && v ? esc(v) : '—'}</td>`;
  return `<td class="${n ? 格类(c, n) : 'nil'}">${值字(n, c.fmt, c.signed, true)}${宽 && 宽[c.key] ? `<svg width="100%" height="3" aria-hidden="true"><rect class="${n < 0 ? 'ng' : 's'}" width="${(Math.abs(n) / 宽[c.key] * 100).toFixed(1)}%" height="3" rx="1.5"/></svg>` : ''}</td>`;
}
/* 列名怎么排。电脑上一行放得下的列名，手机上放不下，让它自己折会掉下来一个字，所以在这里定好从哪儿断：
   ① 「甲·笔」后面紧跟着同一件事的金额 → 并成两层，上面写一次名字，下面分「笔｜万元」
   ② 「乙·笔」→ 单位放第二行；带括号的，括号放第二行；「其中……」太长的，「其中」单放一行
   ③ 还放不下的照电脑送来的「断」断，没有的从中间断 */
/* 长词从哪儿断，由电脑送来（D.断，「甲乙|丙丁」这样写）。手机系统不带中文分词，浏览器自带的那个在手机上是一个字一个字切的，不能用 */
const 断号 = '\u0001'; let 断表 = [], 断源 = null;
const 认断 = D => { if (D.断 !== 断源) { 断源 = D.断; 断表 = (D.断 || []).map(x => [x.replaceAll('|', ''), x.replaceAll('|', 断号)]); } };
const 宽字 = s => [...s].reduce((n, c) => n + (c.charCodeAt(0) < 256 ? .55 : 1), 0);
const 是钱 = c => !c.fmt || c.fmt === 'wan';
function 断名(s) {
  let m = /^(.+)·(.{1,2})$/.exec(s); if (m) return [m[1], m[2]];
  m = /^(.+?)[（(](.+)[）)]$/.exec(s); if (m) return [m[1], `(${m[2]})`];
  if (宽字(s) <= 6.7) return [s];
  if (/^其中.{3,}/.test(s)) return ['其中', s.slice(2)];
  const 送 = 断表.find(x => x[0] === s); if (送) return 送[1].split(断号);
  const 中 = Math.ceil(s.length / 2); return [s.slice(0, 中), s.slice(中)];
}
/* 哪两列是一件事的笔数和金额：{第几列: [合起来叫什么, 单位]} */
function 成对(列) {
  const 对 = {};
  for (let i = 1; i < 列.length - 1; i++) {
    const m = /^(.+)·(.{1,2})$/.exec(列[i].label), 后 = 列[i + 1]; if (!m || !是钱(后)) continue;
    const 名 = 后.label.replace(/金额$/, ''); if (名.startsWith(m[1]) || 名.endsWith(m[1])) 对[i] = [名, m[2]];
  }
  return 对;
}
function 表头(列) {
  const 对 = 成对(列), 两层 = Object.keys(对).length > 0, 末 = 列.length - 1; let 上 = '', 下 = '';
  for (let i = 0; i <= 末; i++) {
    const c = 列[i], z = i === 末 ? ' z' : '', 跨 = 两层 ? ' rowspan="2"' : '';
    if (对[i]) { const zz = i + 1 === 末 ? ' z' : ''; 上 += `<th class="g${zz}" colspan="2" scope="colgroup"><span>${esc(对[i][0])}</span></th>`; 下 += `<th scope="col">${esc(对[i][1])}</th><th class="${zz}" scope="col">万元</th>`; i++; continue; }
    if (!i) { 上 += `<th class="a"${跨} scope="col">${esc(c.label)}</th>`; continue; }
    const 行 = 两层 && 是钱(c) ? [c.label, '万元'] : 断名(c.label);
    上 += `<th class="${c.fmt === 'text' || c.fmt === 'tag' ? 'l' : ''}${z}"${跨} scope="col">${行.map(esc).join('<br>')}</th>`;
  }
  return `<thead${两层 ? ' class="two"' : ''}><tr>${上}</tr>${两层 ? `<tr>${下}</tr>` : ''}</thead>`;
}
/* 小字和名字折行（样式里配 keep-all，只在标点、空格和这里给的地方断）：数字和单位不拆开；
   七个字以内的词不断；更长的照电脑送来的断，没送的两个字两个字断，最后至少留两个字 */
function 连(s) {
  s = String(s).replace(/([\d%]) (?=[万亿笔户天分家个])/g, '$1\u00a0').replace(/([》」）])(?=[\u4e00-\u9fff]$)/, '$1\u2060');
  for (const [整, 断] of 断表) if (s.includes(整)) s = s.replaceAll(整, 断);
  s = s.replace(/[\u4e00-\u9fff]{8,}/g, m => m.replace(/..(?=...?)/g, '$&' + 断号));
  return esc(s).replaceAll(断号, '<wbr>');
}

function 表(w, 号) {
  const s = 表态[号] || (表态[号] = {排: 0, 全: false}), 列 = w.columns || [], 首 = 列[0], 法 = (w.sorts || [])[s.排];
  let 行 = (w.rows || []).map((r, i) => [r, i]);
  if (法) 行.sort(([a], [b]) => { const x = 数值(a[法.key]), y = 数值(b[法.key]); return x == null || y == null ? (x == null) - (y == null) : 法.desc ? y - x : x - y; });
  const 全 = 行.length; if (w.top && !s.全) 行 = 行.slice(0, w.top);
  const 宽 = {}; for (const c of 列) if (c.bar) 宽[c.key] = Math.max(0, ...行.map(([r]) => Math.abs(数值(r[c.key]) || 0)));
  const 排 = (r, 类, 址, 子 = 0, 条 = null) => `<tr class="${类}" data-a="表行" data-v="${esc(址)}"><th class="a" scope="row">${连(r[首.key] ?? '')}${子 ? `<small>${子} 项</small>` : ''}</th>${列.slice(1).map(c => 格子(c, r, 条)).join('')}</tr>`;
  const 体 = 行.map(([r, i]) => { const 子 = r.children || []; return 排(r, '', `${号}|${i}`, w.fold ? 子.length : 0, 宽) + (w.fold ? '' : 子.map((x, j) => 排(x, 'ch', `${号}|${i}|${j}`)).join('')); }).join('');
  const 长名 = 行.some(([r]) => String(r[首.key] ?? '').length > 5);
  return `${w.title ? `<h4>${esc(w.title)}</h4>` : ''}${(w.sorts || []).length > 1 ? `<div class="so" data-x="${esc(号)}s">${w.sorts.map((x, i) => `<button type="button" data-a="表排" data-v="${esc(号)}|${i}" class="${i === s.排 ? 'on' : ''}">${esc(x.label)}</button>`).join('')}</div>` : ''}
    <div class="tw${长名 ? ' ln' : ''}" data-x="${esc(号)}"><table>${表头(列)}<tbody>${体}</tbody>${w.total ? `<tfoot>${排(w.total, '', `${号}|t`)}</tfoot>` : ''}</table></div>
    ${w.top && 全 > w.top ? `<button type="button" class="more" data-a="表全" data-v="${esc(号)}">${s.全 ? `收起，只看前 ${w.top} 个` : `展开全部 ${全} 个`}</button>` : ''}${w.note ? 注([w.note], 号 + 'n') : ''}`;
}
/* 点一行：整行的数一条条列出来，照原表留两位小数；底下有分项的接着列 */
function 行细(址) {
  const [号, i, j] = 址.split('|'), w = 表们[号]; if (!w) return;
  const 上 = i === 't' ? w.total : w.rows[+i], r = j == null ? 上 : 上.children[+j], [首, ...列] = w.columns, 子 = r.children || [], 名 = c => c.label.startsWith('其中'), 对 = 成对(w.columns);
  let h = `<dl class="kv">${列.map((c, k) => { const v = r[c.key], n = c.fmt === 'text' || c.fmt === 'tag' ? null : 数值(v); return `<div class="${名(c) ? 'in1' : ''}${n == null && String(v ?? '').length > 14 ? ' up' : ''}"><dt>${esc(对[k + 1] ? 对[k + 1].join('·') : c.label)}</dt><dd class="${n ? 格类(c, n) : ''}">${c.fmt === 'tag' && v ? 签(v, (c.tags || {})[v]) : n != null ? 值字(n, c.fmt, c.signed) : esc(v == null || v === '' ? '—' : v)}</dd></div>`; }).join('')}</dl>`;
  if (子.length) { const z = 号 + '子'; delete 表态[z]; 表们[z] = {columns: [{...首, label: '分开看'}, ...w.columns.slice(1)], rows: 子, 上: [w.上, r[首.key]].filter(Boolean).join(' · ')}; h += `<div class="card pn sub">${表(表们[z], z)}</div>`; }
  const 万 = w.columns.some(c => !c.fmt || c.fmt === 'wan'); 纸(头(r[首.key] ?? '', [j == null ? w.上 : 上[首.key], 万 ? '金额单位：万元' : ''].filter(Boolean).join('　')) + h + '<div class="foot one"><button type="button" class="btn" data-a="收">关上</button></div>', () => false);
}

const 月日短 = s => s ? s.split('-').map(Number).join('-') : '';
/* 一块：标题、哪天的数、里面几样 */
const 块 = (x, 件们, 号, 主) => `<section class="card pn"><header><h3>${esc(x.题)}</h3>${x.旧 ? 签('还不是最新台账', 'warn') : x.截 && x.截 !== 主 ? `<small>截至 ${esc(月日短(x.截))}</small>` : ''}</header>${x.坏 || !件们.length ? '<p class="non">这一块电脑上暂时没有数</p>' : 件们.map((w, i) => 件(w, `${号}-${i}`)).join('')}</section>`;
/* 展示台的一页 */
function 板页(D, i) {
  认断(D);
  const p = D.板[i], 数 = {}; p.块.forEach(x => { if (x.截) 数[x.截] = (数[x.截] || 0) + 1; }); const 主 = Object.keys(数).sort((a, b) => 数[b] - 数[a])[0] || '';
  const 有表 = p.块.some(x => x.件.some(w => w.type === 'table'));
  return [主, `${有表 ? '<p class="hint tp">表左右划着看，点一行看整行</p>' : ''}${p.块.map((x, k) => 块(x, x.件, `b${i}-${k}`, 主)).join('')}<p class="hint">${esc(p.述 || '')}</p>`];
}
/* 选了一家支行：先盯的数，再是这家的几块 */
function 支体(D, 家) {
  认断(D);
  const Z = D.支; if (!Z || 家 === '全行') return ''; const 盯 = Z.盯[家] || [], 主 = D.日.slice(5);
  return `${盯.length ? `<div class="sec">先盯的数</div><ul class="card dg">${盯.map(([色, t]) => `<li><i class="${esc(色)}"></i>${esc(t)}</li>`).join('')}</ul>` : ''}<div class="sec">${esc(家)}的几块数</div>${Z.块.map((x, k) => 块(x, x.件[家] || [], `z${k}`, 主)).join('')}`;
}
function 板点(a, v) {
  if (a === '释') { if (v) 说(v, {久: 9000}); return; }
  if (a === '表行') return 行细(v);
  if (a === '注开') { 注态[v] = !注态[v]; const n = document.querySelector(`#dlg.on [data-a="注开"]`); if (n) n.classList.toggle('cut', !注态[v]); }
  else { const [号, i] = v.split('|'), s = 表态[号]; if (!s) return; if (a === '表排') s.排 = +i; else s.全 = !s.全; }
  后端.震(0); 画();
}
