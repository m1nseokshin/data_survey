/** @OnlyCurrentDoc 이 시트 하나만 읽고 쓴다 */
/* 설문 응답을 이 시트의 '응답' 탭에 한 줄씩 쌓는다. 이름·학번·연락처·IP는 받지 않는다.
   배포: 확장 프로그램 > Apps Script에 붙여 넣기 > 배포 > 새 배포 > 웹 앱(실행: 나, 액세스: 모든 사용자) */
const HEAD = ["받은 시각", "id", "event", "variant", "field", "year", "pre", "post", "helpful", "viewMs", "totalMs", "test", "ver"];
const OK = {
  event: ["start", "screened", "assigned", "complete"], variant: ["", "A", "B"], field: ["biz", "soc", "hum", "art", "other"],
  year: ["1", "2", "3", "4", "grad"], pre: ["", "1", "2", "3", "4", "5"], post: ["", "1", "2", "3", "4", "5"], helpful: ["", "1", "2", "3", "4", "5"],
};
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return out_({ok: true}); }
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return out_({ok: false, error: "json"}); }
  if (!/^p[0-9a-f]{16}$/.test(String(d.id))) return out_({ok: false, error: "id"});
  for (const k in OK) if (OK[k].indexOf(String(d[k] == null ? "" : d[k])) < 0) return out_({ok: false, error: k});
  const num = (v) => (isFinite(v) && v !== "" && v != null ? Math.max(0, Math.min(86400000, Math.round(Number(v)))) : "");
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return out_({ok: false, error: "busy"});
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName("응답");
    if (!sh) { sh = ss.insertSheet("응답"); sh.appendRow(HEAD); sh.setFrozenRows(1); }
    // 다시 보내기로 같은 응답이 두 번 오면 한 번만 적는다
    const n = sh.getLastRow() - 1;
    if (n > 0 && sh.getRange(2, 2, n, 2).getValues().some((r) => String(r[0]) === d.id && r[1] === d.event)) return out_({ok: true, dup: true});
    sh.appendRow([new Date(), d.id, d.event, d.variant, d.field, d.year, d.pre, d.post, d.helpful, num(d.viewMs), num(d.totalMs), d.test ? 1 : 0, String(d.ver || "").slice(0, 8).replace(/^[=+\-@]/, "")]);
    return out_({ok: true});
  } catch (err) { return out_({ok: false, error: "sheet"}); } finally { lock.releaseLock(); }
}
