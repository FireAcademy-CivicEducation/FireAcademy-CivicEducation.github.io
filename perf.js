// 교육 실적, 접수대장, 이수증을 계산하고 파일로 만드는 곳. 화면과 저장을 모른다(시험/perf.test.js로 확인)
// 관리대장·대장 엑셀의 칸 순서와 서식, 이수증 양식은 기존 실적관리앱에서 그대로 옮겼다
(function(root){
  const node = typeof module !== "undefined" && module.exports;
  const M = node ? require("./model.js") : root.M;
  const {colName, fromSerial, makeCalc} = node ? require("./calc.js") : XC;
  const AGES = ["노인", "성인", "고등학생", "중학생", "초등학생"], FIRST = 6, Z = () => [0, 0, 0, 0, 0];
  const pad = n => String(n).padStart(2, "0"), sum = a => (a || []).reduce((x, y) => x + (Number(y) || 0), 0);
  const RT = /(\d{1,2})\s*[:시]\s*(\d{2})?\s*분?\s*[~\-–～]\s*(\d{1,2})\s*[:시]\s*(\d{2})?/;
  const hoursOf = t => { const m = RT.exec(t || ""); if (!m) { const n = parseFloat(t); return /^\s*\d+(\.\d+)?\s*(시간|h)?\s*$/i.test(t || "") ? n : 0; } const a = +m[1] * 60 + +(m[2] || 0), b = +m[3] * 60 + +(m[4] || 0); return b > a ? Math.round((b - a) / 60 * 100) / 100 : 0; };
  const normTime = t => { const m = RT.exec(t || ""); return m ? `${pad(m[1])}:${pad(m[2] || 0)}~${pad(m[3])}:${pad(m[4] || 0)}` : (t || "").trim(); };
  const dstr = v => { if (v instanceof Date) return `${v.getUTCFullYear()}-${pad(v.getUTCMonth() + 1)}-${pad(v.getUTCDate())}`; if (typeof v === "number") return dstr(fromSerial(v)); const m = /(\d{4})\s*[-./]\s*(\d{1,2})\s*[-./]\s*(\d{1,2})/.exec(String(v || "")); return m ? `${m[1]}-${pad(m[2])}-${pad(m[3])}` : ""; };
  const meta = wb => { try { return JSON.parse(wb.description || "{}"); } catch (e) { return {}; } };
  const RANK_RE = /^(소방정감|소방준감|소방감|소방정|소방령|소방경|소방위|소방장|소방교|소방사|주무관|행정\S{0,4}|시설\S{0,4})\s+/;
  const RANK_ORDER = ["소방정감", "소방감", "소방준감", "소방정", "소방령", "소방경", "소방위", "소방장", "소방교", "소방사"];
  const COURSES = M.CNAMES;
  const WHO = ["일반시민", "소방안전관리자", "물류창고 관계자", "의용소방대"], WAYS = ["유선", "공문", "꿈길", "인천통합예약시스템", "신청서", "기타"];
  const RULE = "소방기관 안전체험교육 안전관리에 관한 규정", ORG = ["", ""];
  const OWN = "assistant-ledger:personal", OLD = "citizen-ledger:personal";
  const splitInst = t => String(t || "").split(/[,·/、]\s*|\s{2,}/).map(s => s.trim()).filter(Boolean);
  const bare = s => s.replace(RANK_RE, "").trim(), instNames = t => splitInst(t).map(bare).filter(Boolean);
  const toggleInst = (t, n) => { const a = splitInst(t), i = a.findIndex(x => bare(x) === n); i < 0 ? a.push(n) : a.splice(i, 1); return a.join(", "); };
  function rankMap(recs, mt) { const m = { ...((mt && mt.ranks) || {}) }; recs.forEach(x => splitInst(x.inst).forEach(s => { const r = RANK_RE.exec(s); if (r && bare(s)) m[bare(s)] = r[1]; })); return m; }
  const hasRrn = v => /\d{6}\s*-?\s*[1-8]\d{6}(?!\d)/.test(String(v || ""));
  const phone = v => { const d = String(v || "").replace(/\D/g, ""); return /^02\d{7,8}$/.test(d) ? d.replace(/^(02)(\d{3,4})(\d{4})$/, "$1-$2-$3") : /^0\d{9,10}$/.test(d) ? d.replace(/^(0\d{2})(\d{3,4})(\d{4})$/, "$1-$2-$3") : String(v || "").trim(); };
  // 2010-01-02, 2010. 1. 2., 2010년 1월 2일, 20100102를 2010-01-02로. 없는 날과 앞날은 빈 글
  function birth(v, T = M.today()) { const t = String(v || "").trim(), m = /^(\d{4})(\d{2})(\d{2})$/.exec(t) || /^(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*[.일]?$/.exec(t); if (!m) return ""; const s = `${m[1]}-${pad(m[2])}-${pad(m[3])}`, d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return dstr(d) === s && s <= T && +m[1] >= 1900 ? s : ""; }
  const dot = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ""); return m ? `${m[1]}. ${+m[2]}. ${+m[3]}.` : ""; };
  const sOf = l => l.s || (l.h != null ? pad(l.h) + ":00" : ""), when = x => x.date ? `${dot(x.date)}(${M.wd(x.date)})${sOf(x) ? ` ${sOf(x)}${x.e ? ` ~ ${x.e}` : ""}` : ""}` : "";
  const unWhen = t => { const d = dstr(t), m = /(\d{1,2}:\d{2})(?:\s*~\s*(\d{1,2}:\d{2}))?/.exec(String(t || "").replace(/^[^)]*\)/, "")); return { date: d, s: m ? m[1].padStart(5, "0") : "", e: m && m[2] ? m[2].padStart(5, "0") : "" }; };
  const no = c => `제${c.year}-${c.seq}호`;
  // 함께 진행한 교육에 딸린 접수. 인원과 횟수는 주인 교육에서만 센다
  const isSub = (L, l) => { if (!l.with || l.with === l.id) return false; const o = L.find(x => x.id === l.with); return !!o && !o.with; };
  const recOf = l => { const m = l.m || Z(), f = l.f || Z(), u = l.u || Z(); return { id: l.id, date: l.date, name: l.course || "", time: l.e ? `${sOf(l)}~${l.e}` : "", m, f, u, x: Math.max(0, (+l.done || 0) - sum(m) - sum(f) - sum(u)), inst: l.inst || "", note: l.note || "", course: l.cname || "", who: l.who || "" }; };
  const recs = (L, y) => L.filter(l => l.done != null && !isSub(L, l) && (!y || l.date.slice(0, 4) === String(y))).map(recOf).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.time < b.time ? -1 : 1);
  const all = x => sum(x.m) + sum(x.f) + sum(x.u) + (x.x || 0);
  function stat(rs) {
    const T = xs => ({ n: xs.length, m: sum(xs.map(x => sum(x.m))), f: sum(xs.map(x => sum(x.f))), u: sum(xs.map(x => sum(x.u))), x: sum(xs.map(x => x.x)), all: sum(xs.map(all)), h: Math.round(sum(xs.map(x => hoursOf(x.time))) * 100) / 100 });
    const by = (keys, f) => [...new Set(rs.flatMap(keys))].map(nm => { const xs = rs.filter(x => keys(x).includes(nm)); return { nm, xs, ...T(xs), ...(f ? f(xs) : {}) }; }).sort((a, b) => !a.nm - !b.nm || b.n - a.n || a.nm.localeCompare(b.nm));
    const mo = x => +x.date.slice(5, 7), mon = [...Array(12)].map((_, i) => T(rs.filter(x => mo(x) === i + 1)));
    return { ...T(rs), mon, age: AGES.map((nm, k) => ({ nm, m: sum(rs.map(x => x.m[k])), f: sum(rs.map(x => x.f[k])), u: sum(rs.map(x => x.u[k])) })), name: by(x => [x.name]), who: by(x => [x.who]), inst: by(x => [...new Set(instNames(x.inst))], xs => ({ mon: [...Array(12)].map((_, i) => xs.filter(x => mo(x) === i + 1).length) })) };
  }
  const nextSeq = (L, y, skip) => Math.max(0, ...L.filter(l => l.id !== skip && l.seq && (l.rcvAt || "").slice(0, 4) === String(y)).map(l => +l.seq)) + 1;
  const nextNo = (C, y) => Math.max(0, ...C.filter(c => c.year === +y).map(c => +c.seq)) + 1;
  /* 내부강의 실적 시트: 기관 '교수요원 등 내부강의 실적' 월별 시트와 같은 칸 순서(A~H)로 월별·교관별 정리 */
  function buildLecture(wb, mt, recs, R) {
    const old = wb.getWorksheet("내부강의 실적"); if (old) wb.removeWorksheet(old.id);
    const lx = wb.addWorksheet("내부강의 실적", { views: [{ state: "frozen", ySplit: 2 }], pageSetup: { paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    [7, 8, 8, 9, 30, 30, 9, 12].forEach((w, i) => lx.getColumn(i + 1).width = w);
    const F = { name: "맑은 고딕", size: 10 };
    lx.mergeCells("A1:H1"); lx.getCell("A1").value = `${mt.year}년 내부강의 실적, 기관 관리대장 옮겨넣기용`; lx.getCell("A1").font = { ...F, size: 14, bold: true }; lx.getCell("A1").alignment = { horizontal: "center" }; lx.getRow(1).height = 24;
    lx.mergeCells("A2:H2"); lx.getCell("A2").value = "※ 달마다 본인 칸의 E~H열(과정명·과목명·강의시간·비고)을 복사해 ‘교수요원 등 내부강의 실적’ 해당 월 시트의 같은 사람 칸에 ‘값 붙여넣기’ 하세요. 과정명은 실적입력 시트 V열에서 고칠 수 있습니다.";
    lx.getCell("A2").font = { ...F, size: 9, color: { argb: "FF555555" } }; lx.getCell("A2").alignment = { wrapText: true, vertical: "middle" }; lx.getRow(2).height = 30;
    const ranks = rankMap(recs, mt); const course0 = (mt && mt.course) || COURSES[0];
    const team = /시민체험팀/.test(mt.org2 || "") || !mt.org2 ? "시민\n체험팀" : String(mt.org2).split(/\s+/).pop();
    const center = String(mt.org2 || "").split(/\s+/)[0].replace(/^(..)(..)(?:강화)?(센터)$/, "$1\n$2\n$3");
    const rk = n => { const i = RANK_ORDER.indexOf(ranks[n] || ""); return i < 0 ? 99 : i; };
    const cellS = (r, c, v, o = {}) => { const x = lx.getCell(r, c); if (v !== undefined) x.value = v; x.font = { ...F, bold: !!o.bold }; x.border = box; x.alignment = { horizontal: o.left ? "left" : "center", vertical: "middle", wrapText: true }; if (o.fill) x.fill = { type: "pattern", pattern: "solid", fgColor: { argb: o.fill } }; if (o.fmt) x.numFmt = o.fmt; return x; };
    let row = 4; let any = false;
    for (let mo = 1; mo <= 12; mo++) {
      const list = recs.map((x, i) => ({ x, r: FIRST + i })).filter(o => +((o.x.date || "").slice(5, 7)) === mo);
      if (!list.length) continue; any = true;
      const names = [...new Set(list.flatMap(o => instNames(o.x.inst)))].sort((a, b) => rk(a) - rk(b) || a.localeCompare(b));
      const last = new Date(mt.year, mo, 0).getDate();
      lx.mergeCells(row, 1, row, 5); lx.getCell(row, 1).value = `${mo}월`; lx.getCell(row, 1).font = { ...F, size: 12, bold: true };
      lx.mergeCells(row, 6, row, 8); lx.getCell(row, 6).value = `기간 : ${mt.year}. ${mo}. 1. ~ ${mt.year}. ${mo}. ${last}.`; lx.getCell(row, 6).alignment = { horizontal: "right" }; lx.getCell(row, 6).font = F; row++;
      lx.mergeCells(row, 1, row, 2); ["소속", null, "계급", "성명", "과정명", "과목명", "강의시간", "비 고"].forEach((v, k) => cellS(row, k + 1, v === null ? undefined : v, { bold: true, fill: "FFE2EFDA" })); row++;
      if (!names.length) { lx.mergeCells(row, 1, row, 8); cellS(row, 1, "(운영교관이 입력된 실적이 없습니다)"); row += 2; continue; }
      const top = row; const subs = [];
      for (const nm of names) {
        const mine = list.filter(o => instNames(o.x.inst).includes(nm)).sort((a, b) => (a.x.date || "").localeCompare(b.x.date || ""));
        const b0 = row;
        for (const o of mine) {
          const [, mm, dd] = o.x.date.split("-").map(Number);
          cellS(row, 5, o.x.course || course0, { left: true }); cellS(row, 6, o.x.name || "", { left: true });
          cellS(row, 7, { formula: `실적입력!E${o.r}` }, { fmt: "General" }); cellS(row, 8, `${mm}. ${dd}.`); row++;
        }
        lx.mergeCells(row, 5, row, 6); cellS(row, 5, "소 계", { bold: true, fill: "FFFFF2CC" }); cellS(row, 6, undefined, { fill: "FFFFF2CC" });
        cellS(row, 7, { formula: `SUM(G${b0}:G${row - 1})` }, { bold: true, fill: "FFFFF2CC", fmt: "General" }); cellS(row, 8, "", { fill: "FFFFF2CC" }); subs.push(row);
        lx.mergeCells(b0, 3, row, 3); lx.mergeCells(b0, 4, row, 4); cellS(b0, 3, ranks[nm] || ""); cellS(b0, 4, nm);
        for (let r2 = b0 + 1; r2 <= row; r2++) { cellS(r2, 3); cellS(r2, 4); }
        row++;
      }
      lx.mergeCells(top, 1, row - 1, 1); lx.mergeCells(top, 2, row - 1, 2); cellS(top, 1, center); cellS(top, 2, team);
      for (let r2 = top + 1; r2 < row; r2++) { cellS(r2, 1); cellS(r2, 2); }
      lx.mergeCells(row, 1, row, 6); cellS(row, 1, `${mo}월 합계`, { bold: true, fill: "FFDCE9F7" }); for (let c = 2; c <= 6; c++) cellS(row, c, undefined, { fill: "FFDCE9F7" });
      cellS(row, 7, { formula: subs.map(r2 => `G${r2}`).join("+") }, { bold: true, fill: "FFDCE9F7", fmt: "General" }); cellS(row, 8, "", { fill: "FFDCE9F7" });
      row += 2;
    }
    if (!any) { lx.mergeCells(row, 1, row, 8); lx.getCell(row, 1).value = "(입력된 실적이 없습니다)"; }
    void R;
  }
  const cellv = (ws, r, c, res) => { const cell = ws.findCell(r, c); if (!cell) return null; const v = cell.value; if (v && typeof v === "object" && !(v instanceof Date)) { if (v.formula || v.sharedFormula) return res && v.result != null && typeof v.result !== "object" ? v.result : null; if (v.richText) return v.richText.map(x => x.text).join(""); if (v.text != null) return String(v.text); return null; } return v; };
  function read(wb) {
    const ws = wb.getWorksheet("실적입력"); if (!ws) return null;
    const out = [], txt = (r, c) => String(cellv(ws, r, c) ?? "").trim(), n = (r, c) => Math.max(0, Math.round(Number(cellv(ws, r, c, c !== 18)) || 0));
    for (let r = FIRST; r <= ws.rowCount; r++) {
      const date = dstr(cellv(ws, r, 2)), name = txt(r, 3), tv = cellv(ws, r, 4), time = normTime(String(tv ?? ""));
      const m = AGES.map((_, k) => n(r, 6 + k)), f = AGES.map((_, k) => n(r, 12 + k)), u = AGES.map((_, k) => n(r, 23 + k)), t = n(r, 18);
      if (!date && !name && !time && !sum(m) && !sum(f) && !sum(u) && !t) continue;
      out.push({ row: r, id: txt(r, 30), date, name, time, m, f, u, x: Math.max(0, t - sum(m) - sum(f) - sum(u)), inst: txt(r, 19), note: txt(r, 20), course: txt(r, 22), who: txt(r, 29) });
    }
    return out;
  }
  const same = (a, b) => ["date", "name", "time", "inst", "note", "course", "who", "x"].every(k => (a[k] || "") === (b[k] || "")) && ["m", "f", "u"].every(k => a[k].join() === b[k].join());
  // 엑셀 관리대장과 앱의 실적을 견준다. year가 있으면 그 해만
  function compare(rs, L, year) {
    const mine = recs(L, year), used = new Set(), o = { upd: [], add: [], miss: [], bad: [], same: 0 };
    for (const r of rs) {
      const t = RT.exec(r.time);
      if (!r.date || !r.name || !all(r) || r.time && !t || [r.who, r.note, r.name, r.inst, r.course].some(M.isPrivate)) { o.bad.push(r); continue; }
      let l = r.id && L.find(l => l.id === r.id && !used.has(l.id)); const was = l && recOf(l);
      if (!l) { const tw = mine.find(q => !used.has(q.id) && same(q, r)); if (tw) { used.add(tw.id); o.same++; continue; } }
      const d = x => { const s = t ? r.time.slice(0, 5) : l ? sOf(x) : "", c = { ...x, date: r.date, course: r.name, s, h: s ? +s.slice(0, 2) : x.h ?? 9, e: t ? r.time.slice(6) : "", m: r.m, f: r.f, u: r.u, done: all(r), inst: r.inst, note: r.note, cname: r.course, who: r.who }; return c; };
      if (l) { used.add(l.id); if (l.done != null && same(was, r)) o.same++; else o.upd.push({ id: l.id, d: d(l) }); }
      else o.add.push(d({ place: "", group: "", count: all(r), ok: true, score: null, names: [] }));
    }
    // 해를 알 수 없거나 읽은 실적이 없으면 지울 것을 내놓지 않는다. 빠진 칸이 있어 넣지 않은 줄의 원래 실적도 지우지 않는다
    const keep = new Set(o.bad.map(r => r.id)), safe = year && rs.some(r => !o.bad.includes(r)) && o.bad.every(r => r.id);
    o.miss = safe ? mine.filter(q => !used.has(q.id) && !keep.has(q.id)).map(q => q.id) : []; return o;
  }
  const thin = { style: "thin", color: { argb: "FF7F8C8D" } }; const box = { top: thin, left: thin, bottom: thin, right: thin };
  function build(wb, mt, recs) {
    for (const nm of ["실적입력", "통계"]) { const w = wb.getWorksheet(nm); if (w) wb.removeWorksheet(w.id); }
    wb.keywords = "workroom:perf"; wb.description = JSON.stringify(mt); wb.title = `${mt.year}년 교육 실적 관리대장`;
    recs = [...recs].sort((a, b) => (a.date || "9").localeCompare(b.date || "9"));
    const ws = wb.addWorksheet("실적입력", { views: [{ state: "frozen", ySplit: 5, xSplit: 3 }], pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 } });
    const COLS = [...Array.from({ length: 20 }, (_, i) => i + 1), 22, 23, 24, 25, 26, 27, 28, 29];
    const widths = [5, 15, 26, 14, 7, 6, 6, 8, 8, 8, 7, 6, 6, 8, 8, 8, 7, 8, 16, 14, 5, 18, 6, 6, 8, 8, 8, 7, 18];
    widths.forEach((w, i) => ws.getColumn(i + 1).width = w); ws.getColumn(21).hidden = true; ws.getColumn(30).width = 14; ws.getColumn(30).hidden = true; ws.getCell(3, 30).value = "앱 번호";
    ws.mergeCells("A1:T1"); const t = ws.getCell("A1"); t.value = `${mt.year}년 교육 실적 관리대장`; t.font = { name: "맑은 고딕", size: 16, bold: true }; t.alignment = { horizontal: "center", vertical: "middle" }; ws.getRow(1).height = 30;
    ws.mergeCells("A2:T2"); const o = ws.getCell("A2"); o.value = [mt.org1, mt.org2].filter(Boolean).join(" "); o.alignment = { horizontal: "right" }; o.font = { name: "맑은 고딕", size: 10, color: { argb: "FF555555" } };
    const H = [["A", "No"], ["B", "일자"], ["C", "교육명"], ["D", "교육시간"], ["E", "시간(h)"], ["R", "총계"], ["S", "운영교관"], ["T", "비고"], ["U", "월"], ["V", "과정명\n(내부강의)"], ["AC", "교육대상자"]];
    for (const [c, l] of H) { ws.mergeCells(`${c}3:${c}4`); ws.getCell(`${c}3`).value = l; }
    ws.mergeCells("F3:K3"); ws.getCell("F3").value = "남"; ws.mergeCells("L3:Q3"); ws.getCell("L3").value = "여"; ws.mergeCells("W3:AB3"); ws.getCell("W3").value = "성별 미구분 (남녀 모름)";
    AGES.concat("계").forEach((a, k) => { ws.getCell(4, 6 + k).value = a; ws.getCell(4, 12 + k).value = a; ws.getCell(4, 23 + k).value = a; });
    for (let r = 3; r <= 4; r++) for (const c of COLS) { const cell = ws.getCell(r, c); cell.font = { name: "맑은 고딕", bold: true, size: 10 }; cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true }; cell.border = box; cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: c >= 6 && c <= 11 ? "FFDCE9F7" : c >= 12 && c <= 17 ? "FFFBE3EA" : c >= 23 && c <= 28 ? "FFEDE7F6" : "FFE2EFDA" } }; }
    ws.getRow(3).height = 20; ws.getRow(4).height = 20;
    const n = recs.length + 10; const last = FIRST + n - 1;
    ws.mergeCells("A5:D5"); ws.getCell("A5").value = "합계";
    ws.getCell("E5").value = { formula: `SUM(E${FIRST}:E${last})` };
    for (const c of [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 23, 24, 25, 26, 27, 28]) ws.getCell(5, c).value = { formula: `SUM(${colName(c)}${FIRST}:${colName(c)}${last})` };
    for (const c of COLS) { const cell = ws.getCell(5, c); cell.font = { name: "맑은 고딕", bold: true, size: 10 }; cell.alignment = { horizontal: "center", vertical: "middle" }; cell.border = box; cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFF2CC" } }; if (c === 5) cell.numFmt = "0.0"; else if (c > 5) cell.numFmt = "#,##0"; }
    for (let i = 0; i < n; i++) {
      const r = FIRST + i, x = recs[i];
      if (x) {
        ws.getCell(r, 1).value = i + 1;
        if (x.date) { const [y, mo, d] = x.date.split("-").map(Number); ws.getCell(r, 2).value = new Date(Date.UTC(y, mo - 1, d)); }
        ws.getCell(r, 3).value = x.name || null; ws.getCell(r, 4).value = normTime(x.time) || null;
        x.m.forEach((v, k) => ws.getCell(r, 6 + k).value = v || null); x.f.forEach((v, k) => ws.getCell(r, 12 + k).value = v || null); (x.u || []).forEach((v, k) => ws.getCell(r, 23 + k).value = v || null);
        ws.getCell(r, 19).value = x.inst || null; ws.getCell(r, 20).value = x.note || null; ws.getCell(r, 22).value = x.course || null; ws.getCell(r, 29).value = x.who || null; ws.getCell(r, 30).value = x.id || null;
      } else ws.getCell(r, 1).value = { formula: `IF(COUNTA(B${r}:D${r})=0,"",ROW()-${FIRST - 1})` };
      ws.getCell(r, 5).value = { formula: `IFERROR(ROUND((TIMEVALUE(TRIM(MID(D${r},FIND("~",D${r})+1,10)))-TIMEVALUE(TRIM(LEFT(D${r},FIND("~",D${r})-1))))*24,2),"")` };
      ws.getCell(r, 11).value = { formula: `IF(COUNT(F${r}:J${r})=0,"",SUM(F${r}:J${r}))` };
      ws.getCell(r, 17).value = { formula: `IF(COUNT(L${r}:P${r})=0,"",SUM(L${r}:P${r}))` };
      ws.getCell(r, 28).value = { formula: `IF(COUNT(W${r}:AA${r})=0,"",SUM(W${r}:AA${r}))` };
      ws.getCell(r, 18).value = { formula: `IF(COUNT(F${r}:J${r},L${r}:P${r},W${r}:AA${r})=0,"",SUM(F${r}:J${r},L${r}:P${r},W${r}:AA${r}))` };
      if (x && x.x) { ws.getCell(r, 18).value = sum(x.m) + sum(x.f) + sum(x.u) + x.x; ws.getCell(r, 18).note = `연령대를 적지 않은 ${x.x}명이 들어 있습니다.`; }
      ws.getCell(r, 21).value = { formula: `IF(B${r}="","",MONTH(B${r}))` };
      for (const c of COLS) { const cell = ws.getCell(r, c); cell.border = box; cell.font = { name: "맑은 고딕", size: 10, bold: c === 11 || c === 17 || c === 18 || c === 28 }; cell.alignment = { horizontal: c === 3 || c === 19 || c === 20 || c === 29 ? "left" : "center", vertical: "middle", wrapText: c === 3 || c === 19 || c === 29 }; if (c === 11 || c === 17 || c === 18 || c === 28) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF4F6F8" } }; }
      ws.getCell(r, 2).numFmt = "yyyy-mm-dd(aaa)"; ws.getCell(r, 5).numFmt = "0.0";
    }
    /* 통계 시트 */
    const sx = wb.addWorksheet("통계", { pageSetup: { paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    [16, 11, 10, 10, 10, 10, 12].forEach((w, i) => sx.getColumn(i + 1).width = w);
    sx.mergeCells("A1:F1"); sx.getCell("A1").value = `${mt.year}년 교육 실적 통계`; sx.getCell("A1").font = { name: "맑은 고딕", size: 16, bold: true }; sx.getCell("A1").alignment = { horizontal: "center" }; sx.getRow(1).height = 28;
    const R = (c) => `실적입력!$${c}$${FIRST}:$${c}$${last}`;
    let row = 3;
    const section = (title, heads) => { sx.getCell(row, 1).value = title; sx.getCell(row, 1).font = { name: "맑은 고딕", bold: true, size: 12 }; row++; heads.forEach((hd, k) => { const c = sx.getCell(row, k + 1); c.value = hd; c.font = { name: "맑은 고딕", bold: true, size: 10 }; c.alignment = { horizontal: "center", vertical: "middle" }; c.border = box; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2EFDA" } }; }); row++; };
    const line = (vals, total) => { vals.forEach((v, k) => { const c = sx.getCell(row, k + 1); c.value = v; c.border = box; c.alignment = { horizontal: "center", vertical: "middle" }; c.font = { name: "맑은 고딕", size: 10, bold: !!total }; if (k > 0) c.numFmt = k === vals.length - 1 && vals.length === 6 ? "0.0" : "#,##0"; if (total) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFF2CC" } }; }); row++; };
    const hfmt = c => { sx.getCell(row - 1, c).numFmt = "0.0"; };
    section("1. 월별 실적", ["월", "교육횟수", "남", "여", "미구분", "계", "교육시간(h)"]);
    const m0 = row;
    for (let mo = 1; mo <= 12; mo++) { const r = row; line([`${mo}월`, { formula: `COUNTIF(${R("U")},${mo})` }, { formula: `SUMIF(${R("U")},${mo},${R("K")})` }, { formula: `SUMIF(${R("U")},${mo},${R("Q")})` }, { formula: `SUMIF(${R("U")},${mo},${R("AB")})` }, { formula: `SUMIF(${R("U")},${mo},${R("R")})` }, { formula: `SUMIF(${R("U")},${mo},${R("E")})` }]); hfmt(7); }
    line(["합계", ...["B", "C", "D", "E", "F", "G"].map(c => ({ formula: `SUM(${c}${m0}:${c}${row - 1})` }))], true); hfmt(7);
    sx.getCell(row, 1).value = "※ 미구분 = 남녀를 모르고 총 인원만 아는 경우 (실적입력 W~AA열)"; sx.getCell(row, 1).font = { name: "맑은 고딕", size: 9, color: { argb: "FF666666" } }; row++;
    row++; if (recs.some(x => x.x)) { sx.getCell(row - 1, 1).value = "※ 계에는 연령대를 적지 않은 인원도 들어 있어 남·여·미구분의 합과 다를 수 있습니다"; sx.getCell(row - 1, 1).font = { name: "맑은 고딕", size: 9, color: { argb: "FF666666" } }; row++; } section("2. 성별·연령대별 인원", ["연령대", "남", "여", "미구분", "계"]);
    const a0 = row;
    AGES.forEach((a, k) => { const r = row; line([a, { formula: `SUM(${R(colName(6 + k))})` }, { formula: `SUM(${R(colName(12 + k))})` }, { formula: `SUM(${R(colName(23 + k))})` }, { formula: `B${r}+C${r}+D${r}` }]); });
    line(["계", ...["B", "C", "D", "E"].map(c => ({ formula: `SUM(${c}${a0}:${c}${row - 1})` }))], true);
    row++; section("3. 교육명별 실적", ["교육명", "교육횟수", "인원", "교육시간(h)"]);
    const names = [...new Set(recs.map(x => x.name).filter(Boolean))].sort((a, b) => recs.filter(x => x.name === b).length - recs.filter(x => x.name === a).length);
    const n0 = row;
    for (const nm of names) line([nm, { formula: `COUNTIF(${R("C")},A${row})` }, { formula: `SUMIF(${R("C")},A${row},${R("R")})` }, { formula: `SUMIF(${R("C")},A${row},${R("E")})` }]);
    if (names.length) line(["합계", ...["B", "C", "D"].map(c => ({ formula: `SUM(${c}${n0}:${c}${row - 1})` }))], true); else line(["(입력된 실적 없음)", "", "", ""]);
    row++; section("4. 운영교관별 실적", ["운영교관", "운영횟수", "교육시간(h)", "남", "여", "미구분", "계"]);
    const instKey = x => instNames(x.inst);
    const insts = [...new Set(recs.flatMap(instKey))].sort((a, b) => recs.filter(x => instKey(x).includes(b)).length - recs.filter(x => instKey(x).includes(a)).length || a.localeCompare(b));
    const W = nm => `"*"&$A${nm}&"*"`;
    const i0 = row;
    for (const nm of insts) { const r = row; line([nm, { formula: `COUNTIF(${R("S")},${W(r)})` }, { formula: `SUMIF(${R("S")},${W(r)},${R("E")})` }, { formula: `SUMIF(${R("S")},${W(r)},${R("K")})` }, { formula: `SUMIF(${R("S")},${W(r)},${R("Q")})` }, { formula: `SUMIF(${R("S")},${W(r)},${R("AB")})` }, { formula: `SUMIF(${R("S")},${W(r)},${R("R")})` }]); sx.getCell(r, 3).numFmt = "0.0"; sx.getCell(r, 6).numFmt = "#,##0"; }
    if (insts.length) { sx.getCell(row, 1).value = "※ 한 교육에 교관이 여럿이면 각 교관에게 모두 집계됩니다."; sx.getCell(row, 1).font = { name: "맑은 고딕", size: 9, color: { argb: "FF666666" } }; row++; }
    else line(["(입력된 실적 없음)", "", "", "", "", "", ""]);
    row++; section("5. 운영교관별 월별 운영횟수", ["운영교관", ...Array.from({ length: 12 }, (_, k) => `${k + 1}월`), "계"]);
    for (let c = 7; c <= 14; c++) sx.getColumn(c).width = 7;
    const j0 = row;
    for (const nm of insts) { const r = row; line([nm, ...Array.from({ length: 12 }, (_, k) => ({ formula: `COUNTIFS(${R("S")},${W(r)},${R("U")},${k + 1})` })), { formula: `SUM(B${r}:M${r})` }]); }
    if (insts.length) line(["합계(교육 건수)", ...Array.from({ length: 12 }, (_, k) => ({ formula: `COUNTIF(${R("U")},${k + 1})` })), { formula: `SUM(B${row}:M${row})` }], true);
    else line(["(입력된 실적 없음)", ...new Array(13).fill("")]);
    row++; section("6. 교육대상자별 실적", ["교육대상자", "교육횟수", "교육시간(h)", "남", "여", "미구분", "계"]);
    const whos = [...new Set(recs.map(x => x.who).filter(Boolean))].sort((a, b) => recs.filter(x => x.who === b).length - recs.filter(x => x.who === a).length || a.localeCompare(b));
    const t1 = m0 + 12, w0 = row, part = (col, src) => ({ formula: `SUMIF(${R("AC")},$A${row},${R(src)})` });
    for (const nm of whos) { const r = row; line([nm, { formula: `COUNTIF(${R("AC")},$A${r})` }, part("C", "E"), part("D", "K"), part("E", "Q"), part("F", "AB"), part("G", "R")]); sx.getCell(r, 3).numFmt = "0.0"; sx.getCell(r, 6).numFmt = "#,##0"; }
    if (recs.some(x => !x.who)) { const r = row, rest = (col, total) => ({ formula: r > w0 ? `${total}${t1}-SUM(${col}${w0}:${col}${r - 1})` : `${total}${t1}` }); line(["(미입력)", rest("B", "B"), rest("C", "G"), rest("D", "C"), rest("E", "D"), rest("F", "E"), rest("G", "F")]); sx.getCell(r, 3).numFmt = "0.0"; sx.getCell(r, 6).numFmt = "#,##0"; }
    if (recs.length) { const r = row; line(["합계", ...["B", "C", "D", "E", "F", "G"].map(c => ({ formula: `SUM(${c}${w0}:${c}${r - 1})` }))], true); sx.getCell(r, 3).numFmt = "0.0"; sx.getCell(r, 6).numFmt = "#,##0"; }
    else line(["(입력된 실적 없음)", "", "", "", "", "", ""]);
    void i0; void j0;
    buildLecture(wb, mt, recs, R);
    // 실적입력·통계를 맨 앞으로
    const order = ["실적입력", "통계", "내부강의 실적"]; let k = 0;
    for (const w of [...wb.worksheets].sort((a, b) => (order.indexOf(a.name) + 1 || 99) - (order.indexOf(b.name) + 1 || 99))) w.orderNo = k++;
    return wb;
  }
  // 접수·관리대장(별지 제2호)과 이수증 발급대장(별지 제3호). part: r 접수만, c 이수증만, 없으면 둘 다와 되살리기 자료
  const target = (l, loc) => l.group || (loc.get(l.id) || {}).contact || "개인";
  function ledger(XL, { L, C, loc, year, part }) {
    const wb = new XL.Workbook(); wb.creator = "비서 앱"; wb.keywords = OWN;
    const line = { style: "thin", color: { argb: "FF000000" } }, B = { top: line, left: line, bottom: line, right: line }, lo = x => loc.get(x.id) || {}, F = "맑은 고딕";
    const row = (ws, r, vals, head) => vals.forEach((v, i) => { const c = ws.getCell(r, i + 1); if (v !== undefined) c.value = v; c.border = B; c.alignment = { horizontal: "center", vertical: "middle", wrapText: true }; c.font = { name: F, size: 10, bold: !!head }; });
    const sheet = (name, widths, form, title, land) => { const ws = wb.addWorksheet(name, { pageSetup: { paperSize: 9, orientation: land ? "landscape" : "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: .5, right: .5, top: .6, bottom: .6, header: .3, footer: .3 } } }); ws.columns = widths.map(w => ({ width: w }));
      const put = (r, t, size, al) => { ws.mergeCells(r, 1, r, widths.length); const c = ws.getCell(r, 1); c.value = t; c.font = { name: F, size, bold: size > 12 }; c.alignment = { horizontal: al, vertical: "middle" }; }; put(1, form, 9, "left"); put(2, title, 16, "center"); ws.getRow(2).height = 34; return ws; };
    if (part !== "c") {
      const a = sheet("접수·관리대장", [7, 15, 24, 8, 12, 16, 32, 18, 20, 22], `■ ${RULE} [별지 제2호 서식]`, `안전체험교육 접수ㆍ관리대장 (${year}년)`, true);
      row(a, 4, ["연번", "접수일시", "체험신청", undefined, "연락처", undefined, "체험일시", "비고", "접수 방법", "체험내용"], true); row(a, 5, [undefined, undefined, "대상명", "인원", "이름", "전화", undefined, undefined, undefined, undefined], true);
      ["A4:A5", "B4:B5", "C4:D4", "E4:F4", "G4:G5", "H4:H5", "I4:I5", "J4:J5"].forEach(m => a.mergeCells(m)); a.pageSetup.printTitlesRow = "4:5";
      L.filter(l => l.seq && l.rcvAt.slice(0, 4) === String(year)).sort((x, y) => x.seq - y.seq).forEach((l, i) => row(a, 6 + i, [l.seq, dot(l.rcvAt), target(l, loc), l.count, lo(l).contact || "", lo(l).phone || "", when(l), lo(l).note || "", l.way || "", l.course || ""]));
    }
    if (part !== "r") {
      const b = sheet("이수증 발급대장", [10, 14, 15, 17, 32, 14, 14], `■ ${RULE} [별지 제3호 서식]`, `안전체험교육 이수증 발급대장 (${year}년)`);
      const cs = C.filter(c => c.year === +year).sort((x, y) => x.seq - y.seq), by = new Map(); cs.forEach(c => { if (!by.has(c.lesson)) by.set(c.lesson, []); by.get(c.lesson).push(c); });
      let n = 4, k = 0; const sub = t => { b.mergeCells(n, 1, n, 7); const c = b.getCell(n, 1); c.value = t; c.font = { name: F, size: 11, bold: true }; n++; };
      for (const [id, list] of by) {
        if (k++) b.getRow(n - 1).addPageBreak(); const r = L.find(x => x.id === id) || {}, l = lo(list[0]);
        sub("■ 체험교육 개요"); row(b, n, ["체험내용", l.course || r.course || "", undefined, "체험일시", when(l.date ? l : r), "체험인원", r.count ? `${r.count}명` : ""]); b.mergeCells(n, 2, n, 3); b.getRow(n).height = 30; n++;
        row(b, n, ["체험대상", r.id ? target(r, loc) : "", undefined, "강사 1", l.inst1 || "", "강사 2", l.inst2 || ""]); b.mergeCells(n, 2, n, 3); b.getRow(n).height = 30; n += 2;
        sub("■ 체험교육 이수자 명단"); row(b, n, ["연번", "성명", "생년월일", "연락처", "E-mail", "개인정보수집\n동의여부", "확인"], true); b.getRow(n).height = 30; n++;
        list.forEach((c, i) => { const v = lo(c); row(b, n++, [i + 1, v.name || "", dot(v.birth), v.phone || "", v.email || "", v.consent || "", ""]); }); n += 2;
      }
      const d = sheet("발급번호 목록", [16, 16, 14, 28, 34], "이수증 발급번호를 찾아보는 목록", `이수증 발급번호 목록 (${year}년)`); row(d, 4, ["발급번호", "발급일", "성명", "교육과정", "교육일시"], true);
      cs.forEach((c, i) => { const v = lo(c), r = L.find(x => x.id === c.lesson) || {}; row(d, 5 + i, [no(c), dot(c.issuedOn), v.name || "", v.course || r.course || "", when(v.date ? v : r)]); });
    }
    if (!part) { const z = wb.addWorksheet("되살리기자료", { state: "hidden" }); z.addRow([OWN, 1]); for (const v of loc.values()) z.addRow([v.id, JSON.stringify(v)]); }
    return wb;
  }
  // 받은 엑셀이 무엇인지 알아낸다. perf 관리대장, own 이 앱의 대장, old 기존 앱의 대장, '' 그 밖
  function sniff(wb) {
    if (wb.getWorksheet("실적입력")) return { kind: "perf", year: +meta(wb).year || 0, recs: read(wb) };
    const z = wb.worksheets.find(w => [OWN, OLD].includes(w.getCell(1, 1).value)), mark = z ? z.getCell(1, 1).value : wb.keywords;
    if (mark !== OWN && mark !== OLD) return { kind: "" };
    const loc = [], o = { kind: mark === OWN ? "own" : "old", loc, rec: [], cert: [] };
    if (z) z.eachRow((row, i) => { if (i > 1) try { const v = JSON.parse(String(row.getCell(2).value)); if (v && typeof v.id === "string") loc.push(v); } catch (e) {} });
    const a = wb.getWorksheet("접수·관리대장"), d = wb.getWorksheet("발급번호 목록"), t = (ws, r, c) => String(cellv(ws, r, c) ?? "").trim();
    if (a) for (let r = 6; r <= a.rowCount; r++) if (+t(a, r, 1)) o.rec.push({ seq: +t(a, r, 1), rcvAt: dstr(t(a, r, 2)), target: t(a, r, 3), count: +t(a, r, 4) || 0, contact: t(a, r, 5), phone: t(a, r, 6), ...unWhen(t(a, r, 7)), note: t(a, r, 8), way: t(a, r, 9), course: t(a, r, 10) });
    if (d) for (let r = 5; r <= d.rowCount; r++) { const m = /제(\d{4})-(\d+)호/.exec(t(d, r, 1)); if (m) o.cert.push({ year: +m[1], seq: +m[2], issuedOn: dstr(t(d, r, 2)), name: t(d, r, 3), course: t(d, r, 4), ...unWhen(t(d, r, 5)) }); }
    return o;
  }
  // 기존 앱의 접수·이수증 대장을 옮길 내용. 실적으로 먼저 옮긴 교육이 있으면 거기에 접수 내용을 붙인다
  function fromOld(o, L, C, id, now) {
    const ops = [], put = (c, i, d) => ops.push({ c, id: i, d }), ls = L.map(l => ({ ...l })), out = { ops, rec: 0, cert: 0, skip: 0, renum: 0, lost: 0 }, bySlot = r => ls.filter(l => l.date === r.date && sOf(l) === r.s);
    const cOf = r => { const c = o.cert.find(c => c.date === r.date && c.s === r.s && c.course); return c ? c.course : ""; };
    for (const r of o.rec) {
      if (!r.rcvAt || !r.date) { out.lost++; continue; } const y = r.rcvAt.slice(0, 4), person = r.contact ? r.target === r.contact || r.target === "개인" : r.target === "개인";
      if (ls.some(l => l.seq === r.seq && l.rcvAt === r.rcvAt && l.date === r.date)) { out.skip++; continue; }
      let seq = r.seq; if (ls.some(l => l.seq === seq && (l.rcvAt || "").slice(0, 4) === y)) { seq = nextSeq(ls, y); out.renum++; }
      const slot = bySlot(r), host = r.s && slot.find(l => !l.seq && !isSub(ls, l) && (!l.group || l.group === r.target)), add = { seq, rcvAt: r.rcvAt, way: WAYS.includes(r.way) ? r.way : "", group: person ? "" : r.target, names: [], count: r.count || 1 };
      let d; if (host) { d = Object.assign(host, add, host.e || !r.e ? {} : { e: r.e }); }
      else { const main = r.s && slot.find(l => l.done != null && !isSub(ls, l)); d = { id: id(), date: r.date, s: r.s, h: r.s ? +r.s.slice(0, 2) : 9, e: r.e, course: r.course || cOf(r) || "교육 이름 없음", place: "", ok: true, done: null, score: null, ...(main ? { with: main.id } : {}), ...add }; ls.push(d); }
      const { id: i, ...rest } = d; put("lessons", i, rest); if (r.contact || r.phone || r.note) put("_loc", i, { type: "receipt", contact: r.contact, phone: phone(r.phone), note: r.note, updatedAt: now }); out.rec++;
    }
    for (const c of o.cert) {
      if (C.some(x => x.year === c.year && x.seq === c.seq)) { out.skip++; continue; }
      const v = o.loc.find(v => v.type === "cert" && v.name === c.name && v.date === c.date && (v.course || "") === c.course && !v.used); if (v) v.used = 1;
      const l = ls.find(l => l.date === c.date && sOf(l) === c.s && l.seq) || ls.find(l => l.date === c.date && sOf(l) === c.s), i = v ? v.id : id();
      put("certs", i, { year: c.year, seq: c.seq, issuedOn: c.issuedOn, lesson: l ? l.id : "" }); if (v) { const { id: _, used, files, ...rest } = v; put("_loc", i, { ...rest, files: [] }); } else out.lost++; out.cert++;
    }
    return out;
  }
  // 이 앱의 대장으로 되살리기: 기록이 남아 있는 것만, 더 새 것만
  function restore(o, L, C, loc) { const ids = new Set([...L, ...C].filter(x => !x.purged).map(x => x.id)), r = { ops: [], same: 0, skip: 0 }; for (const v of o.loc) { if (!ids.has(v.id)) { r.skip++; continue; } const c = loc.get(v.id); if (c && (c.updatedAt || "") >= (v.updatedAt || "")) { r.same++; continue; } const { id, ...d } = v; r.ops.push({ c: "_loc", id, d }); } return r; }
  // 압축하지 않고 담는 zip(hwpx의 mimetype 규칙과 같음)
  const crc = (() => { const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }); return u => { let c = ~0; for (const b of u) c = T[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; }; })();
  function zip(files) {
    const enc = new TextEncoder(), out = [], dir = [], d = new Date(), time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, date = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate(); let off = 0;
    const rec = (sig, f) => { const b = new DataView(new ArrayBuffer(f.reduce((n, [s]) => n + s, 4))); b.setUint32(0, sig, true); let p = 4; for (const [s, v] of f) { s === 2 ? b.setUint16(p, v, true) : b.setUint32(p, v, true); p += s; } return new Uint8Array(b.buffer); };
    for (const [name, data] of files) { const n = enc.encode(name), u = typeof data === "string" ? enc.encode(data) : data, c = [[2, 20], [2, n.length === name.length ? 0 : 0x800], [2, 0], [2, time], [2, date], [4, crc(u)], [4, u.length], [4, u.length], [2, n.length], [2, 0]], h = rec(0x04034b50, c); out.push(h, n, u); dir.push(rec(0x02014b50, [[2, 20], ...c, [2, 0], [2, 0], [2, 0], [4, 0], [4, off]]), n); off += h.length + n.length + u.length; }
    const size = dir.reduce((s, x) => s + x.length, 0), a = [...out, ...dir, rec(0x06054b50, [[2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, off], [2, 0]])], r = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let p = 0; for (const x of a) { r.set(x, p); p += x.length; } return r;
  }
  const xml = s => String(s ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), kd = s => { const [y, m, d] = s.split("-").map(Number); return `${y}년  ${m}월  ${d}일`; };
  function hwpx(TPL, cs, loc) {
    const val = c => { const l = loc.get(c.id); return { no: `제  ${c.year} -  ${c.seq}  호`, name: l.name, birth: kd(l.birth), course: l.course, when: when(l), hours: `${l.hours}시간`, place: l.place, issued: kd(c.issuedOn) }; };
    const pages = cs.map((c, i) => { const v = val(c); return TPL.page.replace("{{sec}}", () => i ? "" : TPL.sec).replace('pageBreak="0"', `pageBreak="${i ? 1 : 0}"`).replace("{{tbl}}", String(1978136253 + i)).replace(/\{\{(\w+)\}\}/g, (_, k) => xml(v[k])); });
    const txt = cs.map(c => { const v = val(c); return [v.no, "이 수 증", `성명 ${v.name}`, `생년월일 ${v.birth}`, `교육과정 ${v.course}`, `교육일시 ${v.when}`, `이수시간 ${v.hours}`, `교육장소 ${v.place}`, v.issued, ORG[0] + "장"].join("\r\n"); }).join("\r\n\r\n");
    return zip(TPL.files.map(([n, d]) => [n, n === "Contents/section0.xml" ? TPL.head + pages.join("") + "</hs:sec>" : n === "Preview/PrvText.txt" ? txt : d]));
  }
  const safe = s => s.replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
  const certName = (cs, loc) => safe(`이수증 ${cs[0].year}-${cs[0].seq}${cs.length > 1 ? `~${cs[cs.length - 1].seq} (${cs.length}명)` : ` ${(loc.get(cs[0].id) || {}).name || ""}`}`) + ".hwpx";
  // 엑셀에서 복사한 명단(성명, 생년월일, 연락처, E-mail)
  const people = t => t.replace(/\r/g, "").split("\n").filter(x => x.trim()).map(x => { const v = x.split("\t").map(s => s.trim()); return { name: v[0] || "", birth: v[1] || "", phone: phone(v[2]), email: v[3] || "" }; });
  const bytes = async (XL, wb) => { makeCalc(wb).commit(); return new Uint8Array(await wb.xlsx.writeBuffer()); };
  const perfBook = (XL, y, rs, set = {}) => { const wb = new XL.Workbook(); wb.creator = "비서 앱"; return build(wb, { year: +y, org1: set.org1 ?? ORG[0], org2: set.org2 ?? ORG[1], ranks: set.ranks || {} }, rs); };
  root.P = { AGES, Z, COURSES, WHO, WAYS, PLACE: "", fill: x => { const o = (x || {}).org || []; ORG[0] = o[0] || ""; ORG[1] = o[1] || ""; root.P.PLACE = (x || {}).place || ""; }, ORG, OWN, OLD, RULE, RANK_ORDER, sum, all, hoursOf, normTime, dstr, splitInst, instNames, bare, toggleInst, rankMap, hasRrn, phone, birth, dot, sOf, when, unWhen, no, isSub, recOf, recs, stat, nextSeq, nextNo, read, compare, build, ledger, target, sniff, fromOld, restore, crc, zip, hwpx, safe, certName, people, bytes, perfBook };
  if (node) module.exports = root.P;
})(typeof window !== "undefined" ? window : globalThis);
