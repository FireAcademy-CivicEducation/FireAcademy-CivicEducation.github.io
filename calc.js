// 엑셀 수식 계산기와 표시 형식(기존 실적관리앱에서 옮김)
const XC=(()=>{
const colName = c => { let s = ""; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; };
const colNum = s => { let n = 0; for (const ch of s.toUpperCase()) n = n * 26 + ch.charCodeAt(0) - 64; return n; };
const parseAddr = a => { const m = /^\$?([A-Z]{1,3})\$?(\d+)$/i.exec(a); return m ? { c: colNum(m[1]), r: +m[2] } : null; };
const EPOCH = Date.UTC(1899, 11, 30);
const toSerial = d => (d.getTime() - EPOCH) / 86400000;
const fromSerial = n => new Date(EPOCH + Math.round(n * 86400000));
const isErr = v => v && typeof v === "object" && v.err;
const ERR = e => ({ err: e });
const FX = (() => {
  const RE = /\s+|("(?:[^"]|"")*")|(#(?:N\/A|VALUE!|REF!|DIV\/0!|NUM!|NAME\?|NULL!))|((?:'(?:[^']|'')+'|[^\s!'(),+\-*/^&=<>":;{}]+)!)?(\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?|\$?[A-Z]{1,3}:\$?[A-Z]{1,3})(?![A-Za-z0-9_(])|(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\.\d+)|([A-Za-z_][A-Za-z0-9_.]*)(?=\s*\()|(TRUE|FALSE)(?![A-Za-z0-9_])|(<>|<=|>=|[-+*/^&=<>(),%:;])/iy;
  function tokenize(src) {
    const out = []; RE.lastIndex = 0; let i = 0;
    while (i < src.length) {
      RE.lastIndex = i; const m = RE.exec(src);
      if (!m || m.index !== i) { out.push({ t: "bad", v: src.slice(i) }); break; }
      i = RE.lastIndex;
      if (m[1]) out.push({ t: "str", v: m[1].slice(1, -1).replace(/""/g, '"') });
      else if (m[2]) out.push({ t: "err", v: m[2] });
      else if (m[4]) out.push({ t: "ref", sheet: m[3] ? m[3].slice(0, -1).replace(/^'|'$/g, "").replace(/''/g, "'") : null, v: m[4].replace(/\$/g, "").toUpperCase(), raw: m[0] });
      else if (m[5]) out.push({ t: "num", v: parseFloat(m[5]) });
      else if (m[6]) out.push({ t: "fn", v: m[6].toUpperCase().replace(/^_XLFN\./, "") });
      else if (m[7]) out.push({ t: "bool", v: m[7].toUpperCase() === "TRUE" });
      else if (m[8]) out.push({ t: "op", v: m[8] === ";" ? "," : m[8] });
    }
    return out;
  }
  function parse(src) {
    const tk = tokenize(src); let p = 0;
    const peek = () => tk[p], next = () => tk[p++];
    const isOp = (v) => tk[p] && tk[p].t === "op" && tk[p].v === v;
    function cmp() { let l = cat(); while (tk[p] && tk[p].t === "op" && ["=", "<>", "<", ">", "<=", ">="].includes(tk[p].v)) { const o = next().v; l = { k: "bin", o, l, r: cat() }; } return l; }
    function cat() { let l = add(); while (isOp("&")) { next(); l = { k: "bin", o: "&", l, r: add() }; } return l; }
    function add() { let l = mul(); while (isOp("+") || isOp("-")) { const o = next().v; l = { k: "bin", o, l, r: mul() }; } return l; }
    function mul() { let l = pow(); while (isOp("*") || isOp("/")) { const o = next().v; l = { k: "bin", o, l, r: pow() }; } return l; }
    function pow() { let l = un(); while (isOp("^")) { next(); l = { k: "bin", o: "^", l, r: un() }; } return l; }
    function un() { if (isOp("-")) { next(); return { k: "neg", e: un() }; } if (isOp("+")) { next(); return un(); } let e = prim(); while (isOp("%")) { next(); e = { k: "pct", e }; } return e; }
    function prim() {
      const t = next(); if (!t) throw 0;
      if (t.t === "num") return { k: "num", v: t.v };
      if (t.t === "str") return { k: "str", v: t.v };
      if (t.t === "bool") return { k: "bool", v: t.v };
      if (t.t === "err") return { k: "errv", v: t.v };
      if (t.t === "ref") return { k: "ref", sheet: t.sheet, v: t.v };
      if (t.t === "fn") { next(); const args = []; if (!isOp(")")) { do { if (isOp(",") || isOp(")")) args.push({ k: "blank" }); else args.push(cmp()); } while (isOp(",") && next()); } if (!isOp(")")) throw 0; next(); return { k: "fn", n: t.v, args }; }
      if (t.t === "op" && t.v === "(") { const e = cmp(); if (!isOp(")")) throw 0; next(); return e; }
      throw 0;
    }
    try { const e = cmp(); if (p < tk.length) return { k: "errv", v: "#NAME?" }; return e; } catch (e) { return { k: "errv", v: "#NAME?" }; }
  }
  const cache = new Map();
  const ast = f => { if (!cache.has(f)) { if (cache.size > 5000) cache.clear(); cache.set(f, parse(f)); } return cache.get(f); };
  /* 참조 옮기기(행·열 넣기/지우기) */
  function shift(formula, curSheet, target, axis, at, n) {
    let out = "", i = 0; RE.lastIndex = 0;
    while (i < formula.length) {
      RE.lastIndex = i; const m = RE.exec(formula); if (!m || m.index !== i) { out += formula.slice(i); break; }
      i = RE.lastIndex;
      if (m[4]) {
        const sheet = m[3] ? m[3].slice(0, -1).replace(/^'|'$/g, "").replace(/''/g, "'") : curSheet;
        if (sheet !== target) { out += m[0]; continue; }
        const mv = part => part.replace(/(\$?)([A-Z]{1,3})(\$?)(\d+)?/gi, (all, d1, col, d2, row) => {
          if (axis === "r" && row) { let r = +row; if (r >= at) { r += n; if (n < 0 && r < at) r = at; } return d1 + col + d2 + Math.max(1, r); }
          if (axis === "c") { let c = colNum(col); if (c >= at) { c += n; if (n < 0 && c < at) c = at; } return d1 + colName(Math.max(1, c)) + d2 + (row || ""); }
          return all;
        });
        out += (m[3] || "") + m[4].split(":").map(mv).join(":");
      } else out += m[0];
    }
    return out;
  }
  return { ast, shift };
})();

/* 워크북 계산기: ExcelJS 워크북의 수식을 계산해 결과를 담는다 */
function makeCalc(wb) {
  const memo = new Map(), busy = new Set();
  const wsOf = name => name ? wb.getWorksheet(name) : null;
  function raw(ws, r, c) {
    const cell = ws.findCell(r, c); if (!cell) return null;
    return cellVal(ws, cell, r, c);
  }
  function cellVal(ws, cell, r, c) {
    const v = cell.value;
    if (v == null) return null;
    if (typeof v === "number" || typeof v === "string" || typeof v === "boolean") return v;
    if (v instanceof Date) return toSerial(v);
    if (v.formula || v.sharedFormula) return evalCell(ws, cell, r, c);
    if (v.richText) return v.richText.map(x => x.text).join("");
    if (v.text != null) return typeof v.text === "string" ? v.text : (v.text.richText ? v.text.richText.map(x => x.text).join("") : String(v.text));
    if (v.error) return ERR(v.error);
    return null;
  }
  function evalCell(ws, cell, r, c) {
    const key = ws.name + "!" + r + "," + c;
    if (memo.has(key)) return memo.get(key);
    if (busy.has(key)) return 0;
    busy.add(key);
    let f; try { f = cell.formula; } catch (e) { f = null; }
    let res = f ? ev(FX.ast(f), ws) : null;
    if (res && res.range) res = rangeVals(res)[0] ?? null;
    if (res == null) res = 0;
    busy.delete(key); memo.set(key, res); return res;
  }
  function refRange(node, ws) {
    const sh = node.sheet ? wsOf(node.sheet) : ws; if (!sh) return ERR("#REF!");
    const [a, b] = node.v.split(":");
    if (/^[A-Z]+$/.test(a)) { const c1 = colNum(a), c2 = colNum(b); return { range: true, ws: sh, r1: 1, c1: Math.min(c1, c2), r2: Math.max(1, sh.rowCount), c2: Math.max(c1, c2) }; }
    const p = parseAddr(a), q = b ? parseAddr(b) : p;
    return { range: true, ws: sh, r1: Math.min(p.r, q.r), c1: Math.min(p.c, q.c), r2: Math.max(p.r, q.r), c2: Math.max(p.c, q.c) };
  }
  function rangeVals(rg) { const out = []; const r2 = Math.min(rg.r2, Math.max(rg.r1, rg.ws.rowCount)); for (let r = rg.r1; r <= r2; r++) for (let c = rg.c1; c <= rg.c2; c++) out.push(raw(rg.ws, r, c)); return out; }
  const num = v => { if (isErr(v)) throw v; if (v == null || v === "") return 0; if (typeof v === "boolean") return v ? 1 : 0; if (typeof v === "number") return v; const n = Number(String(v).replace(/,/g, "")); if (isNaN(n)) throw ERR("#VALUE!"); return n; };
  const str = v => { if (isErr(v)) throw v; if (v == null) return ""; if (typeof v === "boolean") return v ? "TRUE" : "FALSE"; if (typeof v === "number") return String(+v.toPrecision(15)); return String(v); };
  const bool = v => { if (isErr(v)) throw v; if (typeof v === "string") { if (/^true$/i.test(v)) return true; if (/^false$/i.test(v)) return false; throw ERR("#VALUE!"); } return !!v; };
  const scalar = v => (v && v.range) ? (rangeVals(v)[0] ?? null) : v;
  function flat(args, ws) { const out = []; for (const a of args) { const v = ev(a, ws); if (v && v.range) out.push(...rangeVals(v).map(x => ({ v: x, ref: true }))); else out.push({ v, ref: false }); } return out; }
  function nums(args, ws) { const o = []; for (const { v, ref } of flat(args, ws)) { if (isErr(v)) throw v; if (ref) { if (typeof v === "number") o.push(v); } else if (v != null && v !== "") o.push(num(v)); } return o; }
  function crit(cv) {
    if (typeof cv === "number") return v => (typeof v === "number" ? v : Number(v)) === cv;
    const s = str(cv); const m = /^(<=|>=|<>|<|>|=)?(.*)$/.exec(s); const op = m[1] || "=", rhs = m[2];
    const rn = rhs !== "" && !isNaN(Number(rhs)) ? Number(rhs) : null;
    const wild = /[*?]/.test(rhs) ? new RegExp("^" + rhs.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i") : null;
    return v => {
      if (isErr(v)) return false;
      if (rn != null && typeof v === "number") { return op === "=" ? v === rn : op === "<>" ? v !== rn : op === "<" ? v < rn : op === ">" ? v > rn : op === "<=" ? v <= rn : v >= rn; }
      const vs = v == null ? "" : str(v);
      if (op === "=") return wild ? wild.test(vs) : vs.toLowerCase() === rhs.toLowerCase();
      if (op === "<>") return wild ? !wild.test(vs) : vs.toLowerCase() !== rhs.toLowerCase();
      if (rn != null) return false;
      const c = vs.localeCompare(rhs); return op === "<" ? c < 0 : op === ">" ? c > 0 : op === "<=" ? c <= 0 : c >= 0;
    };
  }
  function cmpv(a, b) { if (typeof a === "number" && typeof b === "number") return a - b; if (a == null) a = typeof b === "number" ? 0 : ""; if (b == null) b = typeof a === "number" ? 0 : ""; if (typeof a === "number" && typeof b !== "number") return -1; if (typeof b === "number" && typeof a !== "number") return 1; return str(a).toLowerCase().localeCompare(str(b).toLowerCase()); }
  const round = (x, d) => { const k = Math.pow(10, d); return Math.round((x + Math.sign(x) * 1e-12) * k) / k; };
  function timeval(s) { const m = /^\s*(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM|오전|오후)?\s*$/i.exec(str(s)); if (!m) throw ERR("#VALUE!"); let h = +m[1]; const ap = (m[4] || "").toUpperCase(); if ((ap === "PM" || ap === "오후") && h < 12) h += 12; if ((ap === "AM" || ap === "오전") && h === 12) h = 0; return (h * 3600 + +m[2] * 60 + +(m[3] || 0)) / 86400; }
  const F = {
    SUM: (a, ws) => nums(a, ws).reduce((x, y) => x + y, 0),
    AVERAGE: (a, ws) => { const n = nums(a, ws); if (!n.length) throw ERR("#DIV/0!"); return n.reduce((x, y) => x + y, 0) / n.length; },
    MIN: (a, ws) => { const n = nums(a, ws); return n.length ? Math.min(...n) : 0; },
    MAX: (a, ws) => { const n = nums(a, ws); return n.length ? Math.max(...n) : 0; },
    COUNT: (a, ws) => flat(a, ws).filter(x => typeof x.v === "number").length,
    COUNTA: (a, ws) => flat(a, ws).filter(x => x.v != null && x.v !== "").length,
    COUNTBLANK: (a, ws) => flat(a, ws).filter(x => x.v == null || x.v === "").length,
    COUNTIF: (a, ws) => { const rg = ev(a[0], ws); const t = crit(scalar(ev(a[1], ws))); return (rg.range ? rangeVals(rg) : [rg]).filter(t).length; },
    SUMIF: (a, ws) => { const rg = ev(a[0], ws); const t = crit(scalar(ev(a[1], ws))); const sr = a[2] ? ev(a[2], ws) : rg; const cv = rg.range ? rangeVals(rg) : [rg]; const sv = sr.range ? rangeVals({ ...sr, r2: sr.r1 + (rg.r2 - rg.r1), c2: sr.c1 + (rg.c2 - rg.c1) }) : [sr]; let s = 0; cv.forEach((v, i) => { if (t(v) && typeof sv[i] === "number") s += sv[i]; }); return s; },
    COUNTIFS: (a, ws) => { let ok = null; for (let i = 0; i < a.length; i += 2) { const vs = rangeVals(ev(a[i], ws)); const t = crit(scalar(ev(a[i + 1], ws))); ok = vs.map((v, k) => (ok ? ok[k] : true) && t(v)); } return ok ? ok.filter(Boolean).length : 0; },
    SUMIFS: (a, ws) => { const sv = rangeVals(ev(a[0], ws)); let ok = sv.map(() => true); for (let i = 1; i < a.length; i += 2) { const vs = rangeVals(ev(a[i], ws)); const t = crit(scalar(ev(a[i + 1], ws))); ok = ok.map((o, k) => o && t(vs[k])); } return sv.reduce((s, v, k) => s + (ok[k] && typeof v === "number" ? v : 0), 0); },
    AVERAGEIF: (a, ws) => { const s = F.SUMIF(a, ws); const rg = ev(a[0], ws); const t = crit(scalar(ev(a[1], ws))); const n = rangeVals(rg).filter(t).length; if (!n) throw ERR("#DIV/0!"); return s / n; },
    ROUND: (a, ws) => round(num(scalar(ev(a[0], ws))), a[1] ? num(scalar(ev(a[1], ws))) : 0),
    ROUNDUP: (a, ws) => { const x = num(scalar(ev(a[0], ws))), k = Math.pow(10, a[1] ? num(scalar(ev(a[1], ws))) : 0); return Math.sign(x) * Math.ceil(Math.abs(x) * k - 1e-9) / k; },
    ROUNDDOWN: (a, ws) => { const x = num(scalar(ev(a[0], ws))), k = Math.pow(10, a[1] ? num(scalar(ev(a[1], ws))) : 0); return Math.sign(x) * Math.floor(Math.abs(x) * k + 1e-9) / k; },
    INT: (a, ws) => Math.floor(num(scalar(ev(a[0], ws)))),
    ABS: (a, ws) => Math.abs(num(scalar(ev(a[0], ws)))),
    MOD: (a, ws) => { const x = num(scalar(ev(a[0], ws))), y = num(scalar(ev(a[1], ws))); if (!y) throw ERR("#DIV/0!"); return x - y * Math.floor(x / y); },
    N: (a, ws) => { const v = scalar(ev(a[0], ws)); return typeof v === "number" ? v : typeof v === "boolean" ? +v : 0; },
    IF: (a, ws) => bool(scalar(ev(a[0], ws))) ? (a[1] ? scalar(ev(a[1], ws)) : true) : (a[2] ? scalar(ev(a[2], ws)) : false),
    IFERROR: (a, ws) => { try { const v = scalar(ev(a[0], ws)); if (isErr(v)) return scalar(ev(a[1], ws)); return v; } catch (e) { return scalar(ev(a[1], ws)); } },
    AND: (a, ws) => flat(a, ws).every(x => x.v == null || bool(x.v)),
    OR: (a, ws) => flat(a, ws).some(x => x.v != null && bool(x.v)),
    NOT: (a, ws) => !bool(scalar(ev(a[0], ws))),
    ISBLANK: (a, ws) => { const v = scalar(ev(a[0], ws)); return v == null || v === ""; },
    ISNUMBER: (a, ws) => typeof scalar(ev(a[0], ws)) === "number",
    LEFT: (a, ws) => str(scalar(ev(a[0], ws))).slice(0, a[1] ? num(scalar(ev(a[1], ws))) : 1),
    RIGHT: (a, ws) => { const s = str(scalar(ev(a[0], ws))); const n = a[1] ? num(scalar(ev(a[1], ws))) : 1; return n <= 0 ? "" : s.slice(-n); },
    MID: (a, ws) => { const s = str(scalar(ev(a[0], ws))); const st = num(scalar(ev(a[1], ws))); return s.substr(st - 1, num(scalar(ev(a[2], ws)))); },
    LEN: (a, ws) => str(scalar(ev(a[0], ws))).length,
    FIND: (a, ws) => { const f = str(scalar(ev(a[0], ws))), s = str(scalar(ev(a[1], ws))); const k = s.indexOf(f, a[2] ? num(scalar(ev(a[2], ws))) - 1 : 0); if (k < 0) throw ERR("#VALUE!"); return k + 1; },
    SEARCH: (a, ws) => { const f = str(scalar(ev(a[0], ws))).toLowerCase(), s = str(scalar(ev(a[1], ws))).toLowerCase(); const k = s.indexOf(f); if (k < 0) throw ERR("#VALUE!"); return k + 1; },
    TRIM: (a, ws) => str(scalar(ev(a[0], ws))).trim().replace(/\s+/g, " "),
    UPPER: (a, ws) => str(scalar(ev(a[0], ws))).toUpperCase(),
    LOWER: (a, ws) => str(scalar(ev(a[0], ws))).toLowerCase(),
    SUBSTITUTE: (a, ws) => str(scalar(ev(a[0], ws))).split(str(scalar(ev(a[1], ws)))).join(str(scalar(ev(a[2], ws)))),
    CONCATENATE: (a, ws) => a.map(x => str(scalar(ev(x, ws)))).join(""),
    CONCAT: (a, ws) => flat(a, ws).map(x => str(x.v)).join(""),
    TEXTJOIN: (a, ws) => { const d = str(scalar(ev(a[0], ws))); const skip = bool(scalar(ev(a[1], ws))); return flat(a.slice(2), ws).map(x => str(x.v)).filter(x => !skip || x !== "").join(d); },
    VALUE: (a, ws) => num(scalar(ev(a[0], ws))),
    TEXT: (a, ws) => fmtValue(scalar(ev(a[0], ws)), str(scalar(ev(a[1], ws)))),
    TIMEVALUE: (a, ws) => timeval(scalar(ev(a[0], ws))),
    TIME: (a, ws) => (num(scalar(ev(a[0], ws))) * 3600 + num(scalar(ev(a[1], ws))) * 60 + num(scalar(ev(a[2], ws)))) / 86400,
    HOUR: (a, ws) => Math.floor((num(scalar(ev(a[0], ws))) % 1) * 24 + 1e-9),
    MINUTE: (a, ws) => Math.floor(((num(scalar(ev(a[0], ws))) % 1) * 1440 + 1e-9) % 60),
    DATE: (a, ws) => toSerial(new Date(Date.UTC(num(scalar(ev(a[0], ws))), num(scalar(ev(a[1], ws))) - 1, num(scalar(ev(a[2], ws)))))),
    YEAR: (a, ws) => fromSerial(num(scalar(ev(a[0], ws)))).getUTCFullYear(),
    MONTH: (a, ws) => fromSerial(num(scalar(ev(a[0], ws)))).getUTCMonth() + 1,
    DAY: (a, ws) => fromSerial(num(scalar(ev(a[0], ws)))).getUTCDate(),
    WEEKDAY: (a, ws) => fromSerial(num(scalar(ev(a[0], ws)))).getUTCDay() + 1,
    TODAY: () => { const d = new Date(); return toSerial(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))); },
    NOW: () => { const d = new Date(); return toSerial(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()))); },
    ROW: (a, ws) => { const r = a[0] ? ev(a[0], ws) : null; return r && r.range ? r.r1 : 0; },
    COLUMN: (a, ws) => { const r = a[0] ? ev(a[0], ws) : null; return r && r.range ? r.c1 : 0; },
    RANK: (a, ws) => { const x = num(scalar(ev(a[0], ws))); const vs = rangeVals(ev(a[1], ws)).filter(v => typeof v === "number"); const asc = a[2] && num(scalar(ev(a[2], ws))); return 1 + vs.filter(v => asc ? v < x : v > x).length; },
    VLOOKUP: (a, ws) => { const key = scalar(ev(a[0], ws)); const rg = ev(a[1], ws); const ci = num(scalar(ev(a[2], ws))); const exact = a[3] ? !bool(scalar(ev(a[3], ws))) : false; for (let r = rg.r1; r <= Math.min(rg.r2, rg.ws.rowCount); r++) { const v = raw(rg.ws, r, rg.c1); if (exact ? cmpv(v, key) === 0 : cmpv(v, key) === 0) return raw(rg.ws, r, rg.c1 + ci - 1); } throw ERR("#N/A"); },
    INDEX: (a, ws) => { const rg = ev(a[0], ws); const r = num(scalar(ev(a[1], ws))); const c = a[2] ? num(scalar(ev(a[2], ws))) : 1; return raw(rg.ws, rg.r1 + (r || 1) - 1, rg.c1 + (c || 1) - 1); },
    MATCH: (a, ws) => { const key = scalar(ev(a[0], ws)); const vs = rangeVals(ev(a[1], ws)); const k = vs.findIndex(v => cmpv(v, key) === 0); if (k < 0) throw ERR("#N/A"); return k + 1; }
  };
  function ev(n, ws) {
    try {
      switch (n.k) {
        case "num": case "str": case "bool": return n.v;
        case "blank": return null;
        case "errv": return ERR(n.v);
        case "ref": { const rg = refRange(n, ws); if (isErr(rg)) return rg; if (rg.r1 === rg.r2 && rg.c1 === rg.c2 && !n.v.includes(":")) return raw(rg.ws, rg.r1, rg.c1); return rg; }
        case "neg": return -num(scalar(ev(n.e, ws)));
        case "pct": return num(scalar(ev(n.e, ws))) / 100;
        case "fn": { const f = F[n.n]; if (!f) return ERR("#NAME?"); const v = f(n.args, ws); return v; }
        case "bin": {
          const a = scalar(ev(n.l, ws)), b = scalar(ev(n.r, ws));
          if (isErr(a)) return a; if (isErr(b)) return b;
          switch (n.o) {
            case "+": return num(a) + num(b); case "-": return num(a) - num(b); case "*": return num(a) * num(b);
            case "/": { const d = num(b); if (!d) return ERR("#DIV/0!"); return num(a) / d; }
            case "^": return Math.pow(num(a), num(b)); case "&": return str(a) + str(b);
            case "=": return cmpv(a, b) === 0; case "<>": return cmpv(a, b) !== 0; case "<": return cmpv(a, b) < 0; case ">": return cmpv(a, b) > 0; case "<=": return cmpv(a, b) <= 0; case ">=": return cmpv(a, b) >= 0;
          }
        }
      }
    } catch (e) { if (isErr(e)) return e; return ERR("#VALUE!"); }
    return null;
  }
  return {
    value(ws, r, c) { return raw(ws, r, c); },
    /* 모든 수식 계산 후 결과를 셀에 기록(엑셀에서 열었을 때도 값이 보이게) */
    commit() {
      for (const ws of wb.worksheets) ws.eachRow({ includeEmpty: false }, (row, r) => row.eachCell({ includeEmpty: false }, (cell, c) => {
        const v = cell.value; if (!v || typeof v !== "object" || !(v.formula || v.sharedFormula)) return;
        let f; try { f = cell.formula; } catch (e) { f = null; } if (!f) return;
        const res = evalCell(ws, cell, r, c);
        cell.value = { formula: f, result: isErr(res) ? { error: res.err } : res };
      }));
    }
  };
}

/* 표시 형식 */
function fmtValue(v, fmt) {
  if (v == null) return "";
  if (isErr(v)) return v.err;
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "string") return v;
  fmt = fmt || "General";
  const f = fmt.split(";")[0].replace(/\[[^\]]*\]/g, "").replace(/\\/g, "").replace(/"([^"]*)"/g, "$1");
  if (/[yd]/i.test(f) || /m{1,2}[^a-z]*d/i.test(f) || /^h+:mm/i.test(f) || /^mm?:ss/i.test(f)) {
    const d = fromSerial(v); const p = n => String(n).padStart(2, "0");
    return f.replace(/yyyy|yy|mm|m|dd|d|hh|h|ss|AM\/PM|aaa|ddd/gi, t => {
      const tl = t.toLowerCase();
      if (tl === "yyyy") return d.getUTCFullYear(); if (tl === "yy") return String(d.getUTCFullYear()).slice(2);
      if (tl === "mm") return /h/i.test(f) && !/[yd]/i.test(f) ? p(d.getUTCMinutes()) : p(d.getUTCMonth() + 1);
      if (tl === "m") return d.getUTCMonth() + 1; if (tl === "dd") return p(d.getUTCDate()); if (tl === "d") return d.getUTCDate();
      if (tl === "hh") return p(d.getUTCHours()); if (tl === "h") return d.getUTCHours(); if (tl === "ss") return p(d.getUTCSeconds());
      if (tl === "aaa" || tl === "ddd") return "일월화수목금토"[d.getUTCDay()];
      return t;
    });
  }
  if (/%/.test(f)) { const dec = ((f.split(".")[1] || "").match(/0/g) || []).length; return (v * 100).toFixed(dec) + "%"; }
  if (/[0#]/.test(f)) {
    const dec = ((f.split(".")[1] || "").match(/[0#]/g) || []).length; const comma = /,/.test(f);
    let s = Math.abs(v).toFixed(dec); if (comma) { const [i, d] = s.split("."); s = i.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (d ? "." + d : ""); }
    const pre = (f.match(/^[^0#,.]*/) || [""])[0], post = (f.match(/[^0#,.]*$/) || [""])[0];
    return (v < 0 ? "-" : "") + pre + s + post;
  }
  if (Number.isInteger(v)) return String(v);
  return String(+v.toPrecision(10));
}
return {colName,colNum,parseAddr,toSerial,fromSerial,isErr,FX,makeCalc,fmtValue}})();
if(typeof module!=='undefined')module.exports=XC;
