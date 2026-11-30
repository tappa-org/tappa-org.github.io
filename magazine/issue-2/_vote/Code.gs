/**
 * TAPPA Quarterly, Issue 02: the Photo of the Quarter vote.
 *
 * This script lives in the Google Sheet "Photo of the Quarter- issue 2"
 * (Extensions > Apps Script). The magazine page sends each vote here:
 * a photo number (1 to 17) and a random ID the reader's browser made up.
 * Each vote is one row in the "Votes" tab. A second vote from the same
 * browser replaces the first, so every browser counts once. The "Results"
 * tab adds them up. Readers never see the counts.
 *
 * Nothing else is recorded: no name, no e-mail, no IP address.
 *
 * Setting it up (once, by the sheet's owner):
 *   1. Paste this file over the code in the Apps Script editor and save.
 *   2. Choose the function "setup" in the toolbar and press Run. Google asks
 *      for permission to edit this spreadsheet: allow it. (Google shows
 *      "Google hasn't verified this app" for any script of your own:
 *      Advanced > Go to ... (unsafe) is the way through.)
 *   3. Deploy > New deployment > type "Web app".
 *      Execute as: Me. Who has access: Anyone. Deploy.
 *   4. Copy the Web app URL (it ends in /exec) into the magazine page,
 *      as data-endpoint on <div id="photo-vote">.
 *
 * The page carries the same closing date (data-closes); change both together.
 * After editing this file, use Deploy > Manage deployments > Edit > Version:
 * New version, so the /exec URL keeps working with the new code.
 */

const CLOSES = new Date('2027-01-31T23:59:59+01:00');
const VOTES = 'Votes';
const RESULTS = 'Results';
const TITLES = [
  'Neckar island autumn views',
  'Autumn in Tübingen <3 (castle)',
  'Golden season',
  'Autumn in Tübingen <3 (view near the MPI)',
  'The duality of fall in 24 hours',
  'Neckar island autumn views',
  'Life shines through',
  'Neckar island autumn views',
  'Autumn in Tübingen <3 (Schönbuch)',
  'Purple mushroom ✨',
  'Neckar island autumn views',
  'Mut statt Wut demonstration in Stuttgart',
  'Sun is waiting beyond the morning fog',
  'Different colors of the night',
  'Autumn in Tübingen <3 (cemetery)',
  'Creatures of the night, carved from pumpkin 🎃',
  'Autumn in Tübingen <3 (Alte Aula)',
];

/** Creates the Votes and Results tabs. Run it once from the editor. */
function setup() {
  const ss = SpreadsheetApp.getActive();
  const votes = ss.getSheetByName(VOTES) || ss.insertSheet(VOTES);
  if (votes.getLastRow() === 0) {
    votes.appendRow(['Time', 'Photo', 'Voter (random ID)']);
    votes.setFrozenRows(1);
  }
  const results = ss.getSheetByName(RESULTS) || ss.insertSheet(RESULTS);
  results.clear();
  const rows = [['Photo', 'Title', 'Votes']];
  TITLES.forEach(function (title, i) {
    rows.push([i + 1, title, '=COUNTIF(' + VOTES + '!B:B,' + (i + 1) + ')']);
  });
  rows.push(['', 'Total', '=SUM(C2:C' + (TITLES.length + 1) + ')']);
  results.getRange(1, 1, rows.length, 3).setValues(rows);
  results.setFrozenRows(1);
  const empty = ss.getSheetByName('Sheet1');
  if (empty && empty.getLastRow() === 0) ss.deleteSheet(empty);
}

/** Records a vote: {"photo": 1-17, "voter": "<random hex id>"}. */
function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply({ ok: false, error: 'bad-request' });
  }
  const photo = Number(body.photo);
  const voter = String(body.voter || '');
  if (!Number.isInteger(photo) || photo < 1 || photo > TITLES.length) {
    return reply({ ok: false, error: 'bad-photo' });
  }
  if (!/^[0-9a-f]{24}$/.test(voter)) return reply({ ok: false, error: 'bad-voter' });
  if (new Date() > CLOSES) return reply({ ok: false, error: 'closed' });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.getActive().getSheetByName(VOTES);
    const row = [new Date(), photo, voter];
    const last = sheet.getLastRow();
    const ids = last > 1 ? sheet.getRange(2, 3, last - 1, 1).getValues() : [];
    const at = ids.findIndex(function (r) { return r[0] === voter; });
    if (at >= 0) sheet.getRange(at + 2, 1, 1, 3).setValues([row]);
    else sheet.appendRow(row);
  } finally {
    lock.releaseLock();
  }
  return reply({ ok: true, photo: photo });
}

/** Lets the editors check the deployment in a browser; shows no counts. */
function doGet() {
  return reply({ ok: true, open: new Date() <= CLOSES, closes: CLOSES.toISOString() });
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
