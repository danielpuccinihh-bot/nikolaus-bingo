/**
 * Datenspeicher für das Alster-Nikolaus-Bingo.
 * Gehört in das Apps-Script-Projekt einer Google-Tabelle
 * (Tabelle öffnen → Erweiterungen → Apps Script).
 *
 * Alles landet als Zeile im Tabellenblatt "Daten":
 *   Zeit | Typ (state/bingo) | Person | Wert
 * state: aktuelle Kreuze einer Person als JSON, z. B. {"m":[0,3,7],"l":0}
 * bingo: Anzahl der Linien, als die Person Bingo hatte
 */

const SHEET = 'Daten';
const TYPES = ['state', 'bingo'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) {
    sh = ss.insertSheet(SHEET);
    sh.appendRow(['Zeit', 'Typ', 'Person', 'Wert']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Lesen: GET <Web-App-URL>  →  { ok: true, rows: [[zeit, typ, person, wert], ...] }
function doGet() {
  const sh = sheet_();
  const last = sh.getLastRow();
  const rows = last > 1 ? sh.getRange(2, 1, last - 1, 4).getValues() : [];
  return json_({ ok: true, rows: rows.map(r => [new Date(r[0]).getTime(), r[1], String(r[2]), String(r[3])]) });
}

// Schreiben: POST mit Text-Body {"type":"state","user":"Anna","value":"{\"m\":[1,2],\"l\":0}"}
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'kein JSON' }); }
  const type = String(d.type || '');
  const user = String(d.user || '').trim().slice(0, 20);
  let value = String(d.value || '').slice(0, 300);
  if (TYPES.indexOf(type) < 0 || !user) return json_({ ok: false, error: 'ungültig' });
  if (type === 'state') {
    try { JSON.parse(value); } catch (err) { return json_({ ok: false, error: 'kaputter Stand' }); }
  }
  if (type === 'bingo' && !/^\d{1,2}$/.test(value)) return json_({ ok: false, error: 'ungültiges Bingo' });
  // Formeln verhindern: Text, der mit = + - @ beginnt, bekommt ein Apostroph davor.
  const safe = s => (/^[=+\-@]/.test(s) ? "'" + s : s);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet_().appendRow([new Date(), type, safe(user), value]);
  } finally {
    lock.releaseLock();
  }
  return json_({ ok: true });
}
