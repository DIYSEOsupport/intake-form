// v967-lead-app.gs
/**
 * DIYSEO lead app: the page on your phone/computer where you send a business the intake form.
 * Lives in the same Apps Script project as the intake form script (vNN-intake-form-google.gs), as its own file:
 * script.google.com > + next to Files > Script > name it "Lead" > paste this > Save.
 * It uses the intake script's folder, email and Sheet helpers (clientsRoot, folderName, brandedHtml, button, liveForm),
 * and the intake uploads read its lead codes, so the two must stay in one project.
 */

// Your lead app: a web page you bookmark (phone and computer) to send a business the intake form.
// Deploy once: Deploy > New deployment > Web app > Execute as: Me, Who has access: Only myself > Deploy. Bookmark the URL.
// Each send makes the business's folder in DIYSEO clients, emails them the intake form link (it carries the folder's code),
// adds a row to the Leads tab and emails you the text version and the folder link.
function doGet(e) {
  // anyone may report these two (the client's mail app, the intake page); they only mark a row that's already there
  const seen = e && (e.parameter.open ? ['open', e.parameter.open] : e.parameter.seen ? ['seen', e.parameter.seen] : null);
  if (seen) { leadSeen(seen[0], String(seen[1]).replace(/\W/g, '').slice(0, 12)); return ContentService.createTextOutput(''); }
  if (!isOwner()) return HtmlService.createHtmlOutput('Not available.');
  const code = String((e && e.parameter.copy) || '').replace(/\W/g, '').slice(0, 12);
  return HtmlService.createHtmlOutput(code ? copyPage(code) : LEAD_APP_HTML).setTitle('DIYSEO lead email')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setFaviconUrl('https://diyseosupport.github.io/intake-form/logo-small.png');
}

// The uploads deployment is open to anyone, so the page and every lead call check it's you
function isOwner() {
  const me = Session.getEffectiveUser().getEmail();
  return !!me && Session.getActiveUser().getEmail().toLowerCase() === me.toLowerCase();
}

// the Sheet opened on this tab
function tabUrl(tab) { return tab.getParent().getUrl() + '#gid=' + tab.getSheetId(); }

function leadsTab() {
  const ss = SpreadsheetApp.openById(liveForm().getDestinationId());
  let tab = ss.getSheetByName('Leads');
  if (!tab && (tab = ss.getSheetByName('Invites'))) tab.setName('Leads'); // tab was called Invites until v18
  if (!tab) { tab = ss.insertSheet('Leads'); tab.appendRow(['Sent', 'Business', 'First name', 'Email', 'Phone', 'Intro', 'Notes', 'Folder', 'Text version']); tab.setFrozenRows(1); }
  if (tab.getRange(1, 6).getValue() === 'Where we talked') tab.getRange(1, 6).setValue('Intro'); // column now holds the opening line
  if (!tab.getRange(1, 10).getValue()) tab.getRange(1, 10, 1, 2).setValues([['Draft website', 'Draft message']]);
  return tab;
}
const shortDate = d => Utilities.formatDate(new Date(d), Session.getScriptTimeZone(), 'MMM d, yyyy');

// The last 10 lead emails, newest first, for the list under the form
function leadRecent() {
  if (!isOwner()) throw new Error('Not allowed');
  const tab = leadsTab();
  if (tab.getLastRow() < 2) return [];
  return tab.getRange(2, 1, tab.getLastRow() - 1, 8).getValues().filter(r => r[0] !== 'Saved').slice(-10).reverse()
    .map(r => ({ date: shortDate(r[0]), business: String(r[1]), email: String(r[3]), folder: String(r[7]) }));
}

// The lead form's unsent draft, kept in your Google account (not the browser), so it survives reloads, new versions
// and switching between phone and computer. Cleared when the lead is sent or saved for later.
function draftGet() {
  if (!isOwner()) throw new Error('Not allowed');
  return PropertiesService.getUserProperties().getProperty('lead-draft');
}
function draftSet(d) {
  if (!isOwner()) throw new Error('Not allowed');
  const props = PropertiesService.getUserProperties();
  d ? props.setProperty('lead-draft', String(d).slice(0, 9000)) : props.deleteProperty('lead-draft');
}

// Optional draft website for them to look at and comment on. http(s) links only, so the email button can't carry anything else
function draftOf(form) {
  const url = String(form.draft || '').trim().slice(0, 500), msg = String(form.draftmsg || '').trim().slice(0, 500);
  if (!url) return { draft: '', draftMsg: '' };
  const full = /^https?:\/\//i.test(url) ? url : 'https://' + url;
  if (!/^https?:\/\/[^\s"'<>]+\.[^\s"'<>]+$/i.test(full)) throw new Error('Please check the draft website link.');
  return { draft: full, draftMsg: msg };
}

// Saved for later: a Leads tab row with "Saved" in the Sent column, nothing emailed yet
function leadSaved() {
  if (!isOwner()) throw new Error('Not allowed');
  const tab = leadsTab();
  if (tab.getLastRow() < 2) return [];
  return tab.getRange(2, 1, tab.getLastRow() - 1, 11).getValues().map((r, i) => [r, i + 2]).filter(([r]) => r[0] === 'Saved').reverse()
    .map(([r, row]) => ({ row: row, business: String(r[1]), first: String(r[2]), email: String(r[3]), phone: String(r[4]), intro: String(r[5]), notes: String(r[6]), draft: String(r[9]), draftmsg: String(r[10]) }));
}

// Called by the page's "Save for later" button. Only the business name is needed; saving a loaded lead again updates its row
function leadSave(form) {
  if (!isOwner()) throw new Error('Not allowed');
  const g = k => String(form[k] || '').trim().slice(0, 500);
  if (!g('business')) throw new Error('Business name is needed to save.');
  const intro = form.intro === 'own' && !g('own') ? '' : introText(form);
  const d = draftOf(form);
  const tab = leadsTab(), n = savedRow(tab, form.saved), row = ['Saved', g('business'), g('first'), g('email'), g('phone'), intro, g('notes'), '', '', d.draft, d.draftMsg];
  n ? tab.getRange(n, 1, 1, 11).setValues([row]) : tab.appendRow(row);
  MailApp.sendEmail(Object.assign({ to: Session.getEffectiveUser().getEmail() }, savedEmail(row, tabUrl(tab))));
}
// Your copy of each Save for later: on brand, with what you typed and a button back to the app to Load and send it
function savedEmail(r, sheet) {
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const f = [['Business', r[1]], ['First name', r[2]], ['Email', r[3]], ['Phone', r[4]], ['', r[5]], ['Notes', r[6]], ['Draft website', r[9]], ['Draft message', r[10]]].filter(x => x[1]);
  return {
    subject: 'Lead saved for later: ' + r[1],
    body: 'Saved for later, not sent yet.\n\n' + f.map(x => (x[0] ? x[0] + ': ' : '') + x[1]).join('\n') + '\n\nOpen the app to send it: ' + APP_URL + '\nLeads tab: ' + sheet,
    htmlBody: brandedHtml(
      '<h1 style="color:#446386;font-size:24px;font-weight:800;letter-spacing:-.5px;margin:0 0 6px">Lead saved for later</h1>' +
      '<p style="margin:0 0 12px;border-left:4px solid #dc763a;padding:2px 0 2px 12px">Not sent yet. Open the app, tap Load, then send.</p>' +
      f.map(x => '<p style="margin:0 0 6px">' + (x[0] ? '<b style="color:#446386">' + x[0] + ':</b> ' : '') + esc(x[1]) + '</p>').join('') +
      '<div style="height:12px"></div>' + button(APP_URL, 'Open Lead email app') + button(sheet, 'Leads tab')),
  };
}
// shortcut: trusts the row number from the page if that row still says Saved; deleting Sheet rows while a lead is loaded can point it at another saved lead
function savedRow(tab, n) {
  n = Number(n);
  return n > 1 && n <= tab.getLastRow() && tab.getRange(n, 1).getValue() === 'Saved' ? n : 0;
}

// Called by the page's Preview button: the subject and email as the business will see it (link without a code)
function leadPreview(form) {
  if (!isOwner()) throw new Error('Not allowed');
  const g = k => String(form[k] || '').trim().slice(0, 500);
  const m = leadEmail(Object.assign({ first: g('first'), business: g('business'), intro: introText(form), link: FORM_URL }, draftOf(form)));
  return { subject: m.subject, html: m.htmlBody };
}

// Called by the page. force: send even though this business or email got a lead email before
function leadSend(form, force) {
  if (!isOwner()) throw new Error('Not allowed');
  const a = {};
  ['email', 'first', 'business', 'phone', 'notes'].forEach(k => a[k] = String(form[k] || '').trim().slice(0, 500));
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a.email)) throw new Error('Please check the email address.');
  if (!a.first || !a.business) throw new Error('First name and business name are needed.');
  const tab = leadsTab();
  if (!force && tab.getLastRow() > 1) {
    const hit = tab.getRange(2, 1, tab.getLastRow() - 1, 4).getValues().reverse()
      .find(r => r[0] !== 'Saved' && (String(r[1]).toLowerCase() === a.business.toLowerCase() || String(r[3]).toLowerCase() === a.email.toLowerCase()));
    if (hit) return { dup: hit[1] + ' (' + hit[3] + ') already got a lead email on ' + shortDate(hit[0]) + '.' };
  }
  const p = Object.assign({ first: a.first, business: a.business, intro: introText(form) }, draftOf(form));
  const folder = newClientFolder(p.business);
  // the code in the link tells the intake page (and doPost) which folder this business's files go in
  const code = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
  PropertiesService.getScriptProperties().setProperty('lead:' + code, folder.getId());
  p.link = FORM_URL + '?c=' + code;
  p.code = code;
  MailApp.sendEmail(Object.assign({ to: a.email }, leadEmail(p)));
  const text = leadText(p);
  const row = [new Date(), p.business, p.first, a.email, a.phone, p.intro, a.notes, folder.getUrl(), text, p.draft, p.draftMsg], n = savedRow(tab, form.saved);
  n ? tab.getRange(n, 1, 1, 11).setValues([row]) : tab.appendRow(row); // a saved lead's row becomes the sent row
  MailApp.sendEmail(Object.assign({ to: Session.getEffectiveUser().getEmail() }, sentEmail(p, a, text, code, folder.getUrl(), tabUrl(tab))));
  return { first: p.first, text: text, sms: smsLink(text, a.phone), folder: folder.getUrl() };
}

// A mistyped address bounces to your inbox, which MailApp can't see. Every 15 minutes this looks for bounces from the
// last 2 days, emails you "Lead email BOUNCED" and marks the Leads row in column L (a marked row never alerts twice).
// Run it once from the editor: Google asks to let the script read Gmail, and it sets up its own 15-minute timer.
function checkBounces() {
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'checkBounces')) ScriptApp.newTrigger('checkBounces').timeBased().everyMinutes(15).create();
  const bodies = GmailApp.search('from:(mailer-daemon OR postmaster) newer_than:2d').flatMap(t => t.getMessages().map(m => m.getPlainBody()));
  const tab = leadsTab();
  if (!bodies.length || tab.getLastRow() < 2) return;
  if (!tab.getRange(1, 12).getValue()) tab.getRange(1, 12).setValue('Bounced');
  tab.getRange(2, 1, tab.getLastRow() - 1, 12).getValues().forEach((r, i) => {
    if (r[0] === 'Saved' || r[11] || !bodies.some(b => bounceHit(b, r[3]))) return;
    tab.getRange(i + 2, 12).setValue('Bounced ' + shortDate(new Date()));
    MailApp.sendEmail(Object.assign({ to: Session.getEffectiveUser().getEmail() }, bouncedEmail(r, tabUrl(tab))));
  });
}
// whole address only, so a@x.com doesn't match ba@x.com
function bounceHit(body, email) {
  const e = String(email).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return !!e && new RegExp('(?<![\\w.+-])' + e + '(?![\\w-])', 'i').test(body);
}
function testBounceHit() {
  const b = 'Your message wasn\'t delivered to bakeryshoptypo@example.com because the address couldn\'t be found.';
  const got = [bounceHit(b, 'BakeryShopTypo@example.com'), bounceHit(b, 'shoptypo@example.com'), bounceHit(b, ''), bounceHit(b, 'bakeryshop@example.com')];
  if (got.join() !== 'true,false,false,false') throw new Error('bounceHit broken: ' + got);
  Logger.log('OK');
}

// Opened (column M): the client's mail app loaded the hidden image in the lead email. Apple Mail can load it without a real open.
// Clicked (column N): the intake page opened with this lead's code (email button or text link). Each alerts you once per row.
function leadSeen(kind, code) {
  if (code.length !== 12) return;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    const tab = leadsTab(), col = kind === 'open' ? 13 : 14, last = tab.getLastRow();
    if (last < 2) return;
    const rows = tab.getRange(2, 1, last - 1, 14).getValues(), i = rows.findIndex(r => String(r[8]).includes('?c=' + code));
    if (i < 0 || rows[i][col - 1]) return;
    if (!tab.getRange(1, col).getValue()) tab.getRange(1, col).setValue(kind === 'open' ? 'Opened' : 'Clicked');
    tab.getRange(i + 2, col).setValue((kind === 'open' ? 'Opened ' : 'Clicked ') + shortDate(new Date()));
    MailApp.sendEmail(Object.assign({ to: Session.getEffectiveUser().getEmail() }, seenEmail(kind, rows[i], tabUrl(tab))));
  } finally { lock.releaseLock(); }
}
function seenEmail(kind, r, sheet) {
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const what = kind === 'open' ? 'opened your lead email' : 'opened the intake form';
  return {
    subject: (kind === 'open' ? 'Lead email opened: ' : 'Intake form opened: ') + r[1],
    body: r[2] + ' at ' + r[1] + ' (' + r[3] + ') ' + what + '.\n\nLeads tab: ' + sheet,
    htmlBody: brandedHtml(
      '<h1 style="color:#446386;font-size:24px;font-weight:800;letter-spacing:-.5px;margin:0 0 6px">' + (kind === 'open' ? 'Lead email opened' : 'Intake form opened') + '</h1>' +
      '<p style="margin:0 0 12px;border-left:4px solid #dc763a;padding:2px 0 2px 12px">' + esc(r[2]) + ' at ' + esc(r[1]) + ' ' + what + '.</p>' +
      button(sheet, 'Leads tab')),
  };
}

function bouncedEmail(r, sheet) {
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  return {
    subject: 'Lead email BOUNCED: ' + r[1],
    body: 'The lead email to ' + r[2] + ' at ' + r[1] + ' (' + r[3] + ') bounced: address not found.\n\nCheck the spelling, then open the app and send it again: ' + APP_URL + '\nLeads tab: ' + sheet,
    htmlBody: brandedHtml(
      '<h1 style="color:#446386;font-size:24px;font-weight:800;letter-spacing:-.5px;margin:0 0 6px">Lead email bounced</h1>' +
      '<p style="margin:0 0 12px;border-left:4px solid #dc763a;padding:2px 0 2px 12px">' + esc(r[2]) + ' at ' + esc(r[1]) + ' never got it. Address not found: <b>' + esc(r[3]) + '</b></p>' +
      '<p style="margin:0 0 12px">Check the spelling, then send it again from the app.</p>' +
      button(APP_URL, 'Open Lead email app') + button(sheet, 'Leads tab')),
  };
}

// Run once: undoes the extra intake form made by accident on Dec 3, 2026 (createDiyseoForm ran a second time).
// Removes its 2 triggers and moves the form and its responses Sheet to Drive trash (restorable for 30 days).
// The live form (1FAIpQLSdJChjJCtvJGhLbnMQ...) is never touched.
function removeExtraIntakeForm() {
  const formId = '1Ho4yps_27SfdGGujbcgAo6U6DWW0Xg69sosbjgJ5GKA', sheetId = '1CcOZ2HLCEdZYzubsW_k3IG1o6kt79BInV-0Q-E3RPS0';
  if (liveForm().getId() === formId) throw new Error('That is the live form. Stopped.');
  let n = 0;
  ScriptApp.getProjectTriggers().forEach(t => { if ([formId, sheetId].includes(t.getTriggerSourceId())) { ScriptApp.deleteTrigger(t); n++; } });
  [formId, sheetId].forEach(id => DriveApp.getFileById(id).setTrashed(true));
  Logger.log('Removed ' + n + ' triggers. Extra form and Sheet are in Drive trash.');
}

// Run once after adding this file: removes the invite Google Form's trigger and moves the form to Drive trash
// (restorable for 30 days; trashed forms stop taking answers). Found by name, so it works after the trigger is gone.
// The client intake form is not touched. Safe to run twice.
function retireInviteForm() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'inviteSubmitted').forEach(t => ScriptApp.deleteTrigger(t));
  for (const files = DriveApp.getFilesByName('DIYSEO website invite (owner only)'); files.hasNext();) {
    const file = files.next();
    if (file.getMimeType() !== MimeType.GOOGLE_FORMS || file.isTrashed()) continue;
    file.setTrashed(true);
    Logger.log('Trashed: ' + file.getName() + ' ' + file.getUrl());
  }
  Logger.log('Done');
}

// The email's opening line: one of these (Copy on the page puts it in "Write my own" to edit), or the owner's own.
// {site} = "the <Business> website", {biz} = the business name. The page gets this same list.
const INTROS = {
  discussed: 'As we discussed, here\'s the next step for {site}. Once I know what you need, we can go over a quote.',
  following: 'Following up on our chat: I\'m ready to build {site} whenever you are.',
  meeting: 'It was great meeting you. If you\'d like a website for {biz}, here\'s the next step. Once I know what you need, we can go over a quote.',
  thanks: 'Thanks for asking about a website for {biz}. Here\'s the next step.',
};
const fillIntro = (t, b) => t.replace('{site}', b ? 'the ' + b + ' website' : 'your website').replace('{biz}', b || 'your business');
function introText(form) {
  const b = String(form.business || '').trim();
  if (form.intro === 'own') {
    const own = String(form.own || '').trim().slice(0, 300);
    if (!own) throw new Error('Type your own intro, or pick one of the others.');
    return own;
  }
  return fillIntro(INTROS[form.intro] || INTROS.discussed, b);
}

// The lead app page. Brand: the 4 DIYSEO colors, Inter. Names and emails are shown with textContent, never as HTML.
// used when a draft website is filled in but its message is left blank
const DRAFT_LINE = 'Sneak peek time! Here\'s the first draft of your new website. Click around, then hit reply and tell us what you love, what to change and what to toss. Heads up: this is just a starting point. Expect bugs, typos and placeholder images. Your feedback shapes the real thing.';
const LEAD_APP_HTML = `<!doctype html><html><head><base target="_blank">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap" rel="stylesheet">
<style>
:root { --blue:#446386; --ink:#1c2d3d; --bg:#f6efd9; --orange:#dc763a; }
* { box-sizing:border-box; }
body { margin:0; background:var(--bg); color:var(--ink); font:16px/1.5 Inter,'Google Sans',Roboto,Arial,sans-serif; }
main { max-width:480px; margin:0 auto; padding:16px; }
header { text-align:center; border-bottom:4px solid var(--orange); padding-bottom:12px; margin-bottom:8px; }
header img { width:72px; height:72px; }
h1 { color:var(--blue); font-size:24px; font-weight:800; letter-spacing:-.5px; margin:4px 0 0; }
h2 { color:var(--blue); font-size:18px; font-weight:800; margin:28px 0 4px; }
label { display:block; font-weight:600; color:var(--blue); margin:14px 0 4px; }
label small, legend small { font-weight:600; color:var(--orange); }
input, textarea { display:block; width:100%; margin-top:4px; font:inherit; color:var(--ink); background:var(--bg); padding:10px 12px; border:2px solid var(--blue); border-radius:8px; }
input:focus, textarea:focus { outline:3px solid var(--orange); outline-offset:1px; }
button, .btn { display:inline-block; background:var(--blue); color:var(--bg); font:inherit; font-weight:700; border:0; border-radius:8px; padding:12px 20px; margin:12px 8px 0 0; text-decoration:none; cursor:pointer; }
button[disabled] { opacity:.6; }
.done, .warn { border-left:4px solid var(--orange); padding:4px 0 4px 12px; margin:20px 0; }
.err { color:var(--orange); font-weight:700; }
button.orange { background:var(--orange); }
fieldset { border:0; padding:0; margin:14px 0 0; }
/* each section in its own box so they don't run together */
.card { border:2px solid var(--blue); border-radius:8px; padding:4px 16px 16px; margin:20px 0 0; }
.card > legend { font-size:18px; font-weight:800; padding:0 6px; }
.card > legend small { font-size:14px; }
.ai { margin:8px 0 0; padding:6px 14px; font-size:14px; }
.picks button { display:block; width:100%; text-align:left; background:var(--bg); color:var(--ink); font-weight:400; border:2px solid var(--blue); margin:8px 0 0; padding:10px 12px; }
legend { font-weight:600; color:var(--blue); padding:0; }
.opt { display:flex; gap:8px; align-items:flex-start; font-weight:400; color:var(--ink); margin:8px 0 0; }
.opt input { width:auto; margin-top:5px; accent-color:var(--blue); }
.opt span { flex:1; }
.opt button { margin:0; padding:4px 12px; font-size:14px; }
.pv { border:2px solid var(--blue); border-radius:8px; overflow:hidden; margin-top:8px; }
#recent, #saved { list-style:none; padding:0; margin:0; }
#recent li, #saved li { padding:10px 0; border-bottom:1px solid var(--blue); }
a { color:var(--blue); }
footer { width:fit-content; text-align:left; font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif; font-size:clamp(1.9rem,6vw,2.7rem); font-weight:800; letter-spacing:-.035em; line-height:1.1; color:var(--ink); margin:32px auto 8px; } /* slogan: same as the intake form header (.slogan) */
</style></head><body><main>
<header><img src="https://diyseosupport.github.io/intake-form/logo-small.webp" alt="DIYSEO"><h1>Lead email</h1></header>
<form id="f">
<fieldset class="card"><legend>Who</legend>
<label>Business name<input name="business" required autocomplete="off"></label>
<label>Their email<input name="email" type="email" required autocomplete="off"></label>
<label>First name<input name="first" required autocomplete="off"></label></fieldset>
<fieldset class="card"><legend>Intro <small>the email's first line</small></legend><div id="intros"></div>
<label class="opt"><input type="radio" name="intro" value="own"> Write my own</label>
<textarea name="own" rows="2" maxlength="300" aria-label="Your own intro"></textarea></fieldset>
<fieldset class="card"><legend>Draft website <small>(optional) only in the email when filled in</small></legend>
<label>Link<input name="draft" inputmode="url" placeholder="e.g. diyseosupport.github.io/their-site" autocomplete="off"></label>
<p class="opt"><span id="draftline">${DRAFT_LINE}</span><button type="button" id="copydraft">Copy</button></p>
<label>Message <small>(optional) blank = our line above; Copy puts it here to edit</small><textarea name="draftmsg" rows="2" maxlength="500"></textarea></label></fieldset>
<fieldset class="card"><legend>Text and notes <small>(optional)</small></legend>
<label>Phone <small>(optional) for the text message</small><input name="phone" type="tel" autocomplete="off"></label>
<label>Notes <small>(optional) private, never in the email</small><textarea name="notes" rows="2"></textarea></label></fieldset>
<input type="hidden" name="saved">
<button type="button" id="preview">Preview lead email</button><button id="send">Send lead email</button><button type="button" id="later">Save for later</button>
</form>
<div id="msg" aria-live="polite"></div>
<h2>Saved for later</h2>
<ul id="saved"><li>Loading...</li></ul>
<h2>Recent lead emails</h2>
<ul id="recent"><li>Loading...</li></ul>
<footer><span style="color:var(--orange)">No budget.</span><br><span style="color:var(--blue)">No tech skills.</span><br>No problem.</footer>
</main>
<script>
// wrapped so these names can't clash with the scripts Google adds to the page
(() => {
const f = document.getElementById('f'), msg = document.getElementById('msg'), btn = document.getElementById('send'), pvBtn = document.getElementById('preview');
// Google's frame blocks the newer clipboard call on some browsers, so the old copy command goes first
const el = (tag, text, props) => Object.assign(document.createElement(tag), { textContent: text }, props);
// intros: each shown with the business name filled in; Copy puts it in "Write my own" to edit
const INTROS = ${JSON.stringify(INTROS)};
const fill = (t, b) => t.replace('{site}', b ? 'the ' + b + ' website' : 'your website').replace('{biz}', b || 'your business');
const own = f.elements.own, ownPick = f.querySelector('[name=intro][value=own]');
document.getElementById('intros').append(...Object.keys(INTROS).map((k, n) => {
  const l = el('label', '', { className: 'opt' }), span = el('span', ''); span.dataset.k = k;
  const r = el('input', '', { type: 'radio', name: 'intro', value: k, checked: n === 0, defaultChecked: n === 0 });
  l.append(r, span, el('button', 'Copy', { type: 'button', onclick: e => { e.preventDefault(); own.value = span.textContent; ownPick.checked = true; own.focus(); keep(); } }));
  return l;
}));
const showIntros = () => document.querySelectorAll('#intros span').forEach(s => s.textContent = fill(INTROS[s.dataset.k], f.elements.business.value.trim()));
f.elements.business.addEventListener('input', showIntros); showIntros();
own.addEventListener('input', () => ownPick.checked = true);
// Rewrite with AI: 3 Gemini versions of what you typed; tap one to use it
['own', 'draftmsg', 'notes'].forEach(k => {
  const box = f.elements[k], picks = el('div', '', { className: 'picks' }), b = el('button', 'Rewrite with AI', { type: 'button', className: 'ai' });
  box.after(b, picks);
  b.onclick = () => {
    if (!box.value.trim()) { picks.replaceChildren(el('p', 'Type something first.', { className: 'err' })); return; }
    b.disabled = true; picks.replaceChildren(el('p', 'Writing 3 versions...'));
    const ask = () => google.script.run.withSuccessHandler(r => {
      if (r.needKey) {
        const key = prompt((r.bad ? 'That key did not work. ' : '') + 'Paste your Gemini API key (aistudio.google.com > Get API key). It is saved privately in the script.');
        if (!key) { b.disabled = false; picks.replaceChildren(); return; }
        return google.script.run.withSuccessHandler(ask).withFailureHandler(fail).aiKeySet(key);
      }
      b.disabled = false;
      picks.replaceChildren(...r.choices.map(c => el('button', c, { type: 'button', onclick: () => { box.value = c; if (k === 'own') ownPick.checked = true; picks.replaceChildren(); keep(); } })));
    }).withFailureHandler(fail).aiRewrite(k, box.value, f.elements.business.value.trim());
    const fail = e => { b.disabled = false; picks.replaceChildren(el('p', e.message, { className: 'err' })); };
    ask();
  };
});
document.getElementById('copydraft').onclick = () => { f.elements.draftmsg.value = document.getElementById('draftline').textContent; f.elements.draftmsg.focus(); keep(); };
// reset() leaves hidden inputs alone, so the loaded lead's row is cleared by hand
const clear = () => { f.reset(); f.elements.saved.value = ''; showIntros(); keep(); };
// autosave: what you type stays in your account (draftSet) until you send or save it, so closing the app loses nothing
const filled = () => [...new FormData(f)].some(([k, v]) => v && k !== 'intro');
let wait;
function keep() {
  const d = filled() ? JSON.stringify(Object.fromEntries(new FormData(f))) : '';
  clearTimeout(wait); wait = setTimeout(() => google.script.run.draftSet(d), 800);
}
f.addEventListener('input', keep); f.addEventListener('change', keep);
google.script.run.withSuccessHandler(s => {
  const d = JSON.parse(s || 'null');
  if (!d || filled()) return; // never overwrite what was typed while the draft loaded
  ['business', 'first', 'email', 'phone', 'notes', 'own', 'saved', 'draft', 'draftmsg'].forEach(k => f.elements[k].value = d[k] || '');
  const pick = f.querySelector('[name=intro][value="' + d.intro + '"]'); if (pick) pick.checked = true;
  showIntros();
}).draftGet();
function saved() {
  google.script.run.withSuccessHandler(list => document.getElementById('saved').replaceChildren(...(list.length ? list.map(r => {
    const li = el('li', r.business + (r.first ? ' · ' + r.first : '') + (r.email ? ' · ' + r.email : '') + ' ');
    li.append(el('button', 'Load', { type: 'button', onclick: () => load(r) })); return li;
  }) : [el('li', 'None.')]))).leadSaved();
}
function load(r) {
  clear();
  ['business', 'first', 'email', 'phone', 'notes', 'draft', 'draftmsg'].forEach(k => f.elements[k].value = r[k] || '');
  f.elements.saved.value = r.row; showIntros();
  if (r.intro) { own.value = r.intro; ownPick.checked = true; }
  msg.replaceChildren(el('p', 'Loaded ' + r.business + '. Preview or send when ready.', { className: 'done' }));
  scrollTo(0, 0);
}
const laterBtn = document.getElementById('later');
laterBtn.addEventListener('click', () => {
  if (!f.elements.business.value.trim()) return f.elements.business.reportValidity();
  laterBtn.disabled = true; msg.replaceChildren();
  google.script.run.withSuccessHandler(() => {
    laterBtn.disabled = false; msg.replaceChildren(el('p', 'Saved for later.', { className: 'done' })); clear(); saved();
  }).withFailureHandler(err => { laterBtn.disabled = false; msg.replaceChildren(el('p', err.message, { className: 'err' })); }).leadSave(Object.fromEntries(new FormData(f)));
});
function recent() {
  google.script.run.withSuccessHandler(list => document.getElementById('recent').replaceChildren(...(list.length ? list.map(r => {
    const li = el('li', r.date + ' · ' + r.business + ' · ' + r.email + ' · '); li.append(el('a', 'Folder', { href: r.folder })); return li;
  }) : [el('li', 'None yet.')]))).leadRecent();
}
// preview: subject plus the email as built by the script (names in it are escaped there), with Send under it
function preview() {
  if (!f.reportValidity()) return;
  pvBtn.disabled = true; msg.replaceChildren();
  google.script.run.withSuccessHandler(r => {
    pvBtn.disabled = false;
    const d = el('div', '', { className: 'done' }), box = el('div', '', { className: 'pv' });
    d.append(el('strong', 'Subject: '), r.subject); box.innerHTML = r.html; d.append(box, el('button', 'Send lead email', { type: 'button', onclick: () => send(false) }));
    msg.append(d);
  }).withFailureHandler(err => { pvBtn.disabled = false; msg.replaceChildren(el('p', err.message, { className: 'err' })); }).leadPreview(Object.fromEntries(new FormData(f)));
}
pvBtn.addEventListener('click', preview);
function send(force) {
  btn.disabled = true; btn.textContent = 'Sending...'; msg.replaceChildren();
  google.script.run.withSuccessHandler(r => {
    btn.disabled = false; btn.textContent = 'Send lead email';
    if (r.dup) { const d = el('div', r.dup + ' ', { className: 'warn' }); d.append(el('br', ''), el('button', 'Send again', { type: 'button', className: 'orange', onclick: () => send(true) }),
      el('button', 'Disregard and archive', { type: 'button', onclick: () => { clear(); msg.replaceChildren(el('p', 'Disregarded. Nothing was sent.', { className: 'done' })); } })); return msg.append(d); }
    const d = el('div', 'Sent to ' + r.first + '. Text version:', { className: 'done' });
    const t = el('textarea', '', { rows: 4, readOnly: true }); t.value = r.text; d.append(t);
    // Google blocks copying inside this page, so the DIYSEO copy page copies and opens Voice
    d.append(el('a', 'Copy text and open Google Voice', { className: 'btn', target: '_blank', href: r.sms }));
    d.append(el('a', 'Open folder', { className: 'btn', href: r.folder }));
    msg.append(d); clear(); recent(); saved();
  }).withFailureHandler(err => {
    btn.disabled = false; btn.textContent = 'Send lead email'; msg.replaceChildren(el('p', err.message, { className: 'err' }));
  }).leadSend(Object.fromEntries(new FormData(f)), !!force);
}
f.addEventListener('submit', e => { e.preventDefault(); send(false); });
recent(); saved();
const askVoice = bad => {
  const e = prompt((bad ? 'That did not save. ' : '') + 'Which Gmail do you use for Google Voice? It is saved privately in the script.');
  if (e) google.script.run.withFailureHandler(() => askVoice(true)).voiceSet(e);
};
google.script.run.withSuccessHandler(n => { if (n) askVoice(); }).voiceNeeded();
})();
</script></body></html>`;

// Sends the outreach email to you with sample names. Run it to preview the email.
function testLead() {
  MailApp.sendEmail(Object.assign({ to: Session.getEffectiveUser().getEmail() }, leadEmail({ first: 'Maria', business: 'Maria\'s Bakery', intro: introText({ business: 'Maria\'s Bakery', intro: 'discussed' }), link: FORM_URL })));
}

// Rewrite with AI (Gemini). Key lives in Script Properties GEMINI_KEY, set from the app the first time.
const AI_MODEL = 'gemini-3.5-flash-lite';
const AI_ASK = { own: ['the first line of an email to a local business owner about building their website', 300],
  draftmsg: ['a short note that introduces the first draft of their new website', 500], notes: ['private notes for my own records about this lead', 1000] };
function aiKeySet(key) {
  if (!isOwner()) throw new Error('Not allowed');
  key = String(key || '').trim();
  // Loose check only: Gemini judges the key; a bad one is forgotten and asked again
  if (!/^\S{20,300}$/.test(key)) throw new Error('That does not look like a Gemini key.');
  PropertiesService.getScriptProperties().setProperty('GEMINI_KEY', key);
}
function aiRewrite(field, text, business) {
  if (!isOwner()) throw new Error('Not allowed');
  const ask = AI_ASK[field];
  if (!ask) throw new Error('Not allowed');
  text = String(text || '').trim().slice(0, ask[1]);
  if (!text) throw new Error('Type something first.');
  const props = PropertiesService.getScriptProperties(), key = props.getProperty('GEMINI_KEY');
  if (!key) return { needKey: true };
  // notes are private: a plain clearer rewrite, no hooks or sales lines
  const style = field === 'notes' ? 'Give 3 different versions: clearer and shorter, plain words, no hooks, no sales lines, no emojis. ' :
    'Give 3 different versions. The angle is a helpful offer of service, in the spirit of: "Hi, I build websites for local businesses and thought I could help with yours. ' +
    'If it\'s useful, I\'m happy to show you some ideas. No worries if not." Say who I am and how I can help them, with no pressure and an easy out. Vary the wording between versions, do not copy the example. ' +
    'No hooks, no pitch, no selling points, no urgency, no hype, no prices or budget talk. This is a paid service: never make it sound free or like a favor. It is fine to say we can go over a quote. Never make up facts or numbers. ' +
    'I am writing to small business owners, freelancers and independent contractors. Never overpromise or overcommit: no promised results, customers, rankings or timelines, and no free work or extras. Offer only to help or to show some ideas. ' +
    'This is a website build only: never mention Google Maps or a Google Business Profile. Write like a quick text from a real person: warm, plain, short sentences, contractions. ' +
    'Never use emojis, dashes (\u2014 or \u2013), exclamation marks, jargon, "unlock", "revolutionary", "elevate", ' +
    '"boost", "seamless", "game-changer", "next level", "in today\'s world". ';
  const prompt = 'Rewrite the text below. It is ' + ask[0] + (business ? ' (business: ' + String(business).slice(0, 100) + ')' : '') + '. ' + style +
    'Keep the meaning and every name, link and number. Each version under ' + ask[1] + ' characters.\n\nText:\n' + text;
  const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + AI_MODEL + ':generateContent', {
    method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, muteHttpExceptions: true,
    payload: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: { type: 'ARRAY', items: { type: 'STRING' } } } })
  });
  const body = JSON.parse(res.getContentText() || '{}');
  if (res.getResponseCode() !== 200) {
    const why = (body.error && body.error.message) || 'error ' + res.getResponseCode();
    // a wrong key: forget it so the app asks again
    if (/API key/i.test(why)) { props.deleteProperty('GEMINI_KEY'); return { needKey: true, bad: true }; }
    throw new Error('Gemini: ' + why);
  }
  const out = JSON.parse(body.candidates[0].content.parts[0].text);
  return { choices: out.slice(0, 3).map(s => String(s).slice(0, ask[1])) };
}

const FORM_URL = 'https://diyseosupport.github.io/intake-form';
// this app's own link (the upload deployment), for the Copy page button in your email
const APP_URL = 'https://script.google.com/macros/s/AKfycbx7nRPuYlfxiubEJWjsiwMWBQETicdJyANAD2qFriovJ7uK_GogwahywZIJk9_eSi9q/exec';
const LEAD_LIST = ['Logo, plus brand colors and fonts if you know them', 'Photos: outside, inside, products or work, you and your team, happy customers',
  'Menu, price list, or flyers', 'Business hours', 'Links: Google Business Profile, Facebook, Instagram, TikTok, Yelp', 'Up to 2 websites you like', 'A few lines about your story'];

function leadEmail(p) {
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const site = p.business ? 'the ' + p.business + ' website' : 'your website';
  const open = p.intro;
  const form = 'Tell us about ' + (p.business || 'your business') + ' in our intake form. It takes 15-30 minutes, and your answers save as you go, so you can stop and finish later on the same device.';
  return {
    subject: 'Next step for ' + site,
    body: 'Hi ' + (p.first || 'there') + ',\n\n' + open + '\n\n' + form + '\n\nStart here: ' + p.link + '\n\n' +
      (p.draft ? (p.draftMsg || DRAFT_LINE) + '\n\nYour draft website: ' + p.draft + '\n\n' : '') +
      'HAVE THESE HANDY (send what you have, skip the rest):\n' + LEAD_LIST.map(x => '- ' + x).join('\n') + '\n\n' +
      'QUESTIONS? Just reply to this email.\n\n' +
      'Diana M. Leff, owner/operator\nDIYSEO\nCall/Text: 941.500.3707\nDIYSEO.support@gmail.com\nNo budget. No tech skills. No problem.',
    htmlBody: brandedHtml(
      '<h1 style="color:#446386;font-size:24px;font-weight:800;letter-spacing:-.5px;margin:0 0 6px">Hi ' + esc(p.first || 'there') + ',</h1>' +
      '<p style="margin:0 0 12px">' + esc(open) + '</p>' +
      '<p style="margin:0 0 16px">' + esc(form) + '</p>' +
      button(p.link, 'Start my website form') +
      (p.draft ? '<p style="margin:18px 0 12px">' + esc(p.draftMsg || DRAFT_LINE) + '</p>' + button(p.draft, 'See my draft website') : '') +
      '<p style="margin:18px 0 4px"><b style="color:#446386">Have these handy</b> (send what you have, skip the rest):</p>' +
      '<ul style="margin:0 0 18px;padding-left:20px">' + LEAD_LIST.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
      '<p style="margin:0 0 18px;border-left:4px solid #dc763a;padding:2px 0 2px 12px"><b style="color:#446386">Questions?</b> Just reply to this email.</p>' +
      (p.code ? '<img src="' + APP_URL + '?open=' + p.code + '" width="1" height="1" alt="" style="display:block;border:0">' : '')),
  };
}

// Your copy of each send: on brand, with buttons for the text message, the folder and the Leads tab
function sentEmail(p, a, text, code, folder, sheet) {
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const row = (l, v) => '<p style="margin:0 0 6px"><b style="color:#446386">' + l + ':</b> ' + esc(v) + '</p>';
  return {
    subject: 'Lead email sent: ' + p.business,
    body: 'Sent to ' + a.email + '.\n\nText version' + (a.phone ? ' (for ' + a.phone + ')' : '') + ':\n' + text +
      '\n\nCopy text for SMS: ' + smsLink(text, a.phone) + '\nFolder: ' + folder + '\nLeads tab: ' + sheet,
    htmlBody: brandedHtml(
      '<h1 style="color:#446386;font-size:24px;font-weight:800;letter-spacing:-.5px;margin:0 0 10px">Lead email sent</h1>' +
      row('Business', p.business) + row('To', p.first + ', ' + a.email) + (a.phone ? row('Phone', a.phone) : '') + (p.draft ? row('Draft website', p.draft) : '') + '<p style="margin:0 0 6px">' + esc(p.intro) + '</p>' +
      '<p style="margin:16px 0 6px"><b style="color:#446386">Text version</b></p>' +
      '<p style="margin:0 0 16px;border-left:4px solid #dc763a;padding:2px 0 2px 12px">' + esc(text) + '</p>' +
      button(smsLink(text, a.phone), 'Copy text for SMS') + (a.phone ? button(voiceLink(a.phone), 'Open Google Voice') : '') +
      button(folder, 'Open their folder') + button(sheet, 'Leads tab')),
  };
}

// Google Voice on the web, opened to the thread with this number (or the inbox). It can't take the message, so it's copied first.
// Voice is on a different Google account from DIYSEO. Desktop Voice ignores authuser alone, so AccountChooser switches to that account first.
// The Gmail that Voice is on lives in Script Properties VOICE_ACCOUNT, set from the app the first time (never in this public file).
function voiceNeeded() {
  if (!isOwner()) throw new Error('Not allowed');
  return !PropertiesService.getScriptProperties().getProperty('VOICE_ACCOUNT');
}
function voiceSet(email) {
  if (!isOwner()) throw new Error('Not allowed');
  email = String(email || '').trim();
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) throw new Error('That does not look like an email address.');
  PropertiesService.getScriptProperties().setProperty('VOICE_ACCOUNT', email);
}
function voiceLink(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.length === 10) d = '1' + d;
  const acct = encodeURIComponent(PropertiesService.getScriptProperties().getProperty('VOICE_ACCOUNT') || '');
  const q = [acct && 'authuser=' + acct, d && 'itemId=t.%2B' + d].filter(String).join('&');
  const voice = 'https://voice.google.com/messages' + (q ? '?' + q : '');
  return acct ? 'https://accounts.google.com/AccountChooser?Email=' + acct + '&continue=' + encodeURIComponent(voice) : voice;
}

// The Copy page the "Copy text for SMS" button opens: finds the send by its lead code in the Leads tab
// old emails link here (?copy=); it now sends them on to the DIYSEO copy page
function copyPage(code) {
  const tab = leadsTab();
  const rows = tab.getLastRow() > 1 ? tab.getRange(2, 1, tab.getLastRow() - 1, 9).getValues() : [];
  const r = rows.reverse().find(x => String(x[8]).includes('?c=' + code));
  if (!r) return 'Not found.';
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  return LEAD_APP_HTML.split('<body>')[0] + '<body><main>' +
    '<header><img src="https://diyseosupport.github.io/intake-form/logo-small.webp" alt="DIYSEO"><h1>Text for ' + esc(r[1]) + '</h1></header>' +
    '<textarea id="t" rows="7" readonly aria-label="Text version">' + esc(r[8]) + '</textarea>' +
    '<a class="btn" target="_blank" href="' + esc(smsLink(r[8], r[4])) + '">Copy text and open Google Voice</a>' +
    '<footer><span style="color:var(--orange)">No budget.</span><br><span style="color:var(--blue)">No tech skills.</span><br>No problem.</footer></main>' +
    '</body></html>';
}

// DIYSEO copy page on GitHub Pages: copying works there (Google blocks it inside script pages). The text rides in the #hash, never sent to GitHub.
function smsLink(text, phone) {
  return 'https://diyseosupport.github.io/intake-form/sms.html#t=' + encodeURIComponent(text) + '&v=' + encodeURIComponent(voiceLink(phone));
}

// Under 300 characters, for leads who prefer texts
function leadText(p) {
  return 'Hi ' + (p.first || 'there') + ', it\'s Diana from DIYSEO. Ready to start your website? Fill in our intake form (15-30 min, saves as you go): ' +
    p.link.replace('https://', '') + ' Have your logo, photos, hours and social links handy.' +
    (p.draft ? ' Sneak peek of your draft site: ' + p.draft.replace(/^https?:\/\//, '') + ' (rough start: expect typos and placeholder pics). Tell me what to change!' : '') + ' Questions? Text me here.';
}

// a new folder for a lead: a second business with the same name gets " (2)"
function newClientFolder(business) {
  const root = clientsRoot(), base = folderName(business);
  let name = base;
  for (let k = 2; root.getFoldersByName(name).hasNext(); k++) name = base + ' (' + k + ')';
  return root.createFolder(name);
}

// run once (2026-12-12): Seven Grill's lead email went to a mistyped address; turn off its code and trash its empty folder
function forgetSevenGrillLead() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('lead:cf50f7cac9a9');
  props.deleteProperty('lead:cf50f7cac9a9');
  if (id) DriveApp.getFolderById(id).setTrashed(true);
  Logger.log(id ? 'Code removed, folder trashed' : 'Code was already gone');
}
