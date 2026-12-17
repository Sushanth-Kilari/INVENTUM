/**
 * Collects INVENTUM registrations into a Google Sheet.
 *
 * Set up once (about 5 minutes):
 *  1. sheets.new -> name it "INVENTUM registrations" -> Extensions -> Apps Script.
 *  2. Replace everything there with this file, then Save.
 *  3. Deploy -> New deployment -> type "Web app". Execute as: Me. Who has access: Anyone.
 *  4. Authorise, copy the web app URL (ends in /exec).
 *  5. In src/config/festData.js set   registration.endpoint: 'that URL'
 *  6. Build, deploy, send one test entry, check the sheet, delete the test row.
 *
 * Keep the sheet private: it holds students' phone numbers and emails.
 * The form collects entries only. It takes no payment, so tick the "Paid" column by hand.
 */
const HEADERS = ['Time', 'Name', 'Roll number', 'Year & section', 'Phone', 'Email', 'CSI', 'Fee', 'Events', 'Paid'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);
    if (!d.name || !d.roll || !d.phone) return reply({ ok: false });

    lock.waitLock(20000); // one row at a time when many people submit together
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);
    sheet.appendRow([
      new Date(), clean(d.name), clean(d.roll), clean(d.year), clean(d.phone), clean(d.email),
      clean(d.kind), Number(d.fee) || '', clean([].concat(d.events || []).join(', ')), '',
    ]);
    return reply({ ok: true });
  } catch (err) {
    console.error(err);
    return reply({ ok: false });
  } finally {
    lock.releaseLock();
  }
}

// typed text must stay text: a leading = + - @ would otherwise run as a formula
function clean(v) {
  const s = String(v == null ? '' : v).slice(0, 300);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
