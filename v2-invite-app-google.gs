/**
 * DIYSEO invite app: the page on your phone/computer where you send a business the intake form.
 * Lives in the same Apps Script project as the intake form script (vNN-intake-form-google.gs), as its own file:
 * script.google.com > + next to Files > Script > name it "Invite" > paste this > Save.
 * It uses the intake script's folder, email and Sheet helpers (clientsRoot, folderName, brandedHtml, button, liveForm),
 * and the intake uploads read its invite codes, so the two must stay in one project.
 */

// Your invite app: a web page you bookmark (phone and computer) to send a business the intake form.
// Deploy once: Deploy > New deployment > Web app > Execute as: Me, Who has access: Only myself > Deploy. Bookmark the URL.
// Each send makes the business's folder in DIYSEO clients, emails them the intake form link (it carries the folder's code),
// adds a row to the Invites tab and emails you the text version and the folder link.
function doGet() {
  if (!isOwner()) return HtmlService.createHtmlOutput('Not available.');
  return HtmlService.createHtmlOutput(INVITE_APP_HTML).setTitle('DIYSEO invites')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setFaviconUrl('https://diyseosupport.github.io/intake-form/logo-small.png');
}

// The uploads deployment is open to anyone, so the page and every invite call check it's you
function isOwner() {
  const me = Session.getEffectiveUser().getEmail();
  return !!me && Session.getActiveUser().getEmail().toLowerCase() === me.toLowerCase();
}

function invitesTab() {
  const ss = SpreadsheetApp.openById(liveForm().getDestinationId());
  let tab = ss.getSheetByName('Invites');
  if (!tab) { tab = ss.insertSheet('Invites'); tab.appendRow(['Sent', 'Business', 'First name', 'Email', 'Phone', 'Where we talked', 'Notes', 'Folder', 'Text version']); tab.setFrozenRows(1); }
  return tab;
}
const shortDate = d => Utilities.formatDate(new Date(d), Session.getScriptTimeZone(), 'MMM d, yyyy');

// The last 10 invites, newest first, for the list under the form
function inviteRecent() {
  if (!isOwner()) throw new Error('Not allowed');
  const tab = invitesTab(), n = Math.min(tab.getLastRow() - 1, 10);
  if (n < 1) return [];
  return tab.getRange(tab.getLastRow() - n + 1, 1, n, 8).getValues().reverse()
    .map(r => ({ date: shortDate(r[0]), business: String(r[1]), email: String(r[3]), folder: String(r[7]) }));
}

// Called by the page. force: send even though this business or email was invited before
function inviteSend(form, force) {
  if (!isOwner()) throw new Error('Not allowed');
  const a = {};
  ['email', 'first', 'business', 'where', 'phone', 'notes'].forEach(k => a[k] = String(form[k] || '').trim().slice(0, 500));
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a.email)) throw new Error('Please check the email address.');
  if (!a.first || !a.business) throw new Error('First name and business name are needed.');
  const tab = invitesTab();
  if (!force && tab.getLastRow() > 1) {
    const hit = tab.getRange(2, 1, tab.getLastRow() - 1, 4).getValues().reverse()
      .find(r => String(r[1]).toLowerCase() === a.business.toLowerCase() || String(r[3]).toLowerCase() === a.email.toLowerCase());
    if (hit) return { dup: hit[1] + ' (' + hit[3] + ') was already invited on ' + shortDate(hit[0]) + '.' };
  }
  const p = { first: a.first, business: a.business, where: a.where };
  const folder = newClientFolder(p.business);
  // the code in the link tells the intake page (and doPost) which folder this business's files go in
  const code = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
  PropertiesService.getScriptProperties().setProperty('invite:' + code, folder.getId());
  p.link = FORM_URL + '?c=' + code;
  MailApp.sendEmail(Object.assign({ to: a.email }, inviteEmail(p)));
  const text = inviteText(p);
  tab.appendRow([new Date(), p.business, p.first, a.email, a.phone, p.where, a.notes, folder.getUrl(), text]);
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'Invite sent: ' + p.business,
    'Sent to ' + a.email + '.\n\nText version' + (a.phone ? ' (for ' + a.phone + ')' : '') + ':\n' + text + '\n\nFolder: ' + folder.getUrl() + '\nInvites tab: ' + tab.getParent().getUrl());
  return { first: p.first, text: text, phone: a.phone, folder: folder.getUrl() };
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

// The invite app page. Brand: the 4 DIYSEO colors, Inter. Names and emails are shown with textContent, never as HTML.
const INVITE_APP_HTML = `<!doctype html><html><head><base target="_blank">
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
label small { font-weight:400; color:var(--ink); }
input, textarea { display:block; width:100%; margin-top:4px; font:inherit; color:var(--ink); background:var(--bg); padding:10px 12px; border:2px solid var(--blue); border-radius:8px; }
input:focus, textarea:focus { outline:3px solid var(--orange); outline-offset:1px; }
button, .btn { display:inline-block; background:var(--blue); color:var(--bg); font:inherit; font-weight:700; border:0; border-radius:8px; padding:12px 20px; margin:12px 8px 0 0; text-decoration:none; cursor:pointer; }
button[disabled] { opacity:.6; }
.done, .warn { border-left:4px solid var(--orange); padding:4px 0 4px 12px; margin:20px 0; }
.err { color:var(--orange); font-weight:700; }
ul { list-style:none; padding:0; margin:0; }
li { padding:10px 0; border-bottom:1px solid var(--blue); }
a { color:var(--blue); }
footer { text-align:center; font-weight:800; margin:32px 0 8px; line-height:1.3; }
</style></head><body><main>
<header><img src="https://diyseosupport.github.io/intake-form/logo-small.webp" alt="DIYSEO"><h1>Send a website invite</h1></header>
<form id="f">
<label>Their email<input name="email" type="email" required autocomplete="off"></label>
<label>First name<input name="first" required autocomplete="off"></label>
<label>Business name<input name="business" required autocomplete="off"></label>
<label>Where we talked <small>(optional) finishes "As we discussed ..."</small><input name="where" placeholder="at the chamber mixer" autocomplete="off"></label>
<label>Phone <small>(optional) for the text message</small><input name="phone" type="tel" autocomplete="off"></label>
<label>Notes <small>(optional) private, never in the email</small><textarea name="notes" rows="2"></textarea></label>
<button id="send">Send invite</button>
</form>
<div id="msg" aria-live="polite"></div>
<h2>Recent invites</h2>
<ul id="recent"><li>Loading...</li></ul>
<footer><span style="color:var(--orange)">No budget.</span><br><span style="color:var(--blue)">No tech skills.</span><br>No problem.</footer>
</main>
<script>
const f = document.getElementById('f'), msg = document.getElementById('msg'), btn = document.getElementById('send');
const el = (tag, text, props) => Object.assign(document.createElement(tag), { textContent: text }, props);
function recent() {
  google.script.run.withSuccessHandler(list => document.getElementById('recent').replaceChildren(...(list.length ? list.map(r => {
    const li = el('li', r.date + ' · ' + r.business + ' · ' + r.email + ' · '); li.append(el('a', 'Folder', { href: r.folder })); return li;
  }) : [el('li', 'None yet.')]))).inviteRecent();
}
function send(force) {
  btn.disabled = true; btn.textContent = 'Sending...'; msg.replaceChildren();
  google.script.run.withSuccessHandler(r => {
    btn.disabled = false; btn.textContent = 'Send invite';
    if (r.dup) { const d = el('div', r.dup + ' ', { className: 'warn' }); d.append(el('br', ''), el('button', 'Send again', { type: 'button', onclick: () => send(true) })); return msg.append(d); }
    const d = el('div', 'Sent to ' + r.first + '. Text version:', { className: 'done' });
    const t = el('textarea', '', { rows: 4, readOnly: true }); t.value = r.text; d.append(t);
    // sms: opens Messages with the text filled in; _top because the page runs in Google's frame
    if (r.phone) d.append(el('a', 'Text them', { className: 'btn', target: '_top', href: 'sms:' + r.phone.replace(/[^\\d+]/g, '') + '?&body=' + encodeURIComponent(r.text) }));
    d.append(el('button', 'Copy text', { type: 'button', onclick: e => { t.select(); document.execCommand('copy'); e.target.textContent = 'Copied'; } }));
    d.append(el('a', 'Open folder', { className: 'btn', href: r.folder }));
    msg.append(d); f.reset(); recent();
  }).withFailureHandler(err => {
    btn.disabled = false; btn.textContent = 'Send invite'; msg.replaceChildren(el('p', err.message, { className: 'err' }));
  }).inviteSend(Object.fromEntries(new FormData(f)), !!force);
}
f.addEventListener('submit', e => { e.preventDefault(); send(false); });
recent();
</script></body></html>`;

// Sends the outreach email to you with sample names. Run it to preview the email.
function testInvite() {
  MailApp.sendEmail(Object.assign({ to: Session.getEffectiveUser().getEmail() }, inviteEmail({ first: 'Maria', business: 'Maria\'s Bakery', where: 'at the chamber mixer', link: FORM_URL })));
}

const FORM_URL = 'https://diyseosupport.github.io/intake-form';
const INVITE_LIST = ['Logo, plus brand colors and fonts if you know them', 'Photos: outside, inside, products or work, you and your team, happy customers',
  'Menu, price list, or flyers', 'Business hours', 'Links: Google Business Profile, Facebook, Instagram, TikTok, Yelp', 'Up to 2 websites you like', 'A few lines about your story'];

function inviteEmail(p) {
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const site = p.business ? 'the ' + p.business + ' website' : 'your website';
  const open = 'As we discussed' + (p.where ? ' ' + p.where : '') + ', I\'m ready to start working on ' + site + '.';
  const form = 'Tell us about ' + (p.business || 'your business') + ' in our intake form. It takes 15-30 minutes, and your answers save as you go, so you can stop and finish later on the same device.';
  return {
    subject: 'Next step for ' + site,
    body: 'Hi ' + (p.first || 'there') + ',\n\n' + open + '\n\n' + form + '\n\nStart here: ' + p.link + '\n\n' +
      'HAVE THESE HANDY (send what you have, skip the rest):\n' + INVITE_LIST.map(x => '- ' + x).join('\n') + '\n\n' +
      'QUESTIONS? Just reply to this email.\n\n' +
      'Diana M. Leff, owner/operator\nDIYSEO\nCall/Text: 941.500.3707\nDIYSEO.support@gmail.com\nNo budget. No tech skills. No problem.',
    htmlBody: brandedHtml(
      '<h1 style="color:#446386;font-size:24px;font-weight:800;letter-spacing:-.5px;margin:0 0 6px">Hi ' + esc(p.first || 'there') + ',</h1>' +
      '<p style="margin:0 0 12px">' + esc(open) + '</p>' +
      '<p style="margin:0 0 16px">' + esc(form) + '</p>' +
      button(p.link, 'Start my website form') +
      '<p style="margin:18px 0 4px"><b style="color:#446386">Have these handy</b> (send what you have, skip the rest):</p>' +
      '<ul style="margin:0 0 18px;padding-left:20px">' + INVITE_LIST.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
      '<p style="margin:0 0 18px;border-left:4px solid #dc763a;padding:2px 0 2px 12px"><b style="color:#446386">Questions?</b> Just reply to this email.</p>'),
  };
}

// Under 300 characters, for leads who prefer texts
function inviteText(p) {
  return 'Hi ' + (p.first || 'there') + ', it\'s Diana from DIYSEO. Ready to start your website? Fill in our intake form (15-30 min, saves as you go): ' +
    p.link.replace('https://', '') + ' Have your logo, photos, hours and social links handy. Questions? Text me here.';
}

// a new folder for an invite: a second business with the same name gets " (2)"
function newClientFolder(business) {
  const root = clientsRoot(), base = folderName(business);
  let name = base;
  for (let k = 2; root.getFoldersByName(name).hasNext(); k++) name = base + ' (' + k + ')';
  return root.createFolder(name);
}
