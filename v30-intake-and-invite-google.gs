/**
 * DIYSEO Intake Form — builds the Google Form + a responses Sheet.
 * Questions come from form1.html, reworded to fit any local business.
 *
 * Run while signed in as diyseo.support@gmail.com:
 * script.google.com > New project > paste this > Save > Run createDiyseoForm > allow access.
 * The edit + share links print in the Execution log, plus a "Web page hookup" line for the web page.
 *
 * Branding (Google doesn't let scripts set a form's theme — do this once by hand):
 *   Open the form > palette icon (Customize theme) >
 *     Header: Upload > form-header.gif (spinning cog arrow; form-header.png is the still version)
 *     Color: + (custom) > #446386
 *     Background: the lightest swatch
 *     Font style: Basic
 *
 * File uploads: after running, Deploy > New deployment > type Web app > Execute as: Me,
 * Who has access: Anyone > Deploy. Send Claude the Web app URL (it goes in the web page as FORM.upload).
 *
 * Before running: upload logo-small.gif to My Drive (it becomes the animated logo at the bottom right).
 */
function createDiyseoForm() {
  const form = FormApp.create('New Website Intake Form')
    .setDescription('Tell us about your business so we can build your website.')
    // tells you who sent each response, without adding a question. Responder input (not Verified)
    // so the web page at diyseosupport.github.io/intake-form can submit into this form.
    .setEmailCollectionType(FormApp.EmailCollectionType.RESPONDER_INPUT)
    .setConfirmationMessage('Thanks! We got your answers, and we’re excited to start building your website. We’ll be in touch throughout the design process. Have more photos? Watch for our email and reply to it with them attached.');

  // ex = example shown in small grey text under the question. 
  let n = 0, inGroup = false;
  const num = q => q; // questions aren't numbered
  // several write-in lines on the web page (count, default 5); one long-answer box in the Google Form (the page sends the lines joined)
  const lines = (q, ex, count) => form.addParagraphTextItem().setTitle(num(q)).setHelpText(ex || '').setRequired(true);
  // explain: one long-answer box in the Google Form; the web page shows an upload (plus a link line for Customer reviews)
  // under each option ticked in the question above, and sends them joined ("About us: 2 files")
  const explain = (q, ex) => form.addParagraphTextItem().setTitle(num(q)).setHelpText(ex || '').setRequired(true);
  const note = (q, ex) => form.addParagraphTextItem().setTitle(num(q)).setHelpText(ex || '');                  // long answer, optional
  // colors: one optional long-answer box in the Google Form; the web page shows 5 color pickers with hex boxes
  // and a font line, and sends them joined ("Colors: #385873, ...\nFonts: ...")
  const colors = note;
  // hours: one required long-answer box in the Google Form; the web page shows a row per day (open, close, Closed)
  // and a notes line, and sends them joined ("Mon: 9:00 AM – 5:00 PM ... Sun: Closed")
  const hours = (q, ex) => form.addParagraphTextItem().setTitle(num(q)).setHelpText(ex || '').setRequired(true);
  const para = (q, ex) => form.addParagraphTextItem().setTitle(num(q)).setHelpText(ex || '').setRequired(true); // long answer
  const text = (q, ex) => form.addTextItem().setTitle(num(q)).setHelpText(ex || '').setRequired(true);           // short answer
  // boxes: a numbered header, then its lines (not numbered). field = required line, link = optional line,
  // ifYes = optional line the web page only shows after Yes on the question above
  const section = q => { inGroup = false; form.addSectionHeaderItem().setTitle(num(q)); };
  // heading: an unnumbered header (stands apart from the numbered questions); its rows follow, like a section
  const heading = q => { inGroup = false; form.addSectionHeaderItem().setTitle(q); };
  // group: a numbered header; every question after it sits inside its box (until the next section/group)
  const group = q => { inGroup = false; form.addSectionHeaderItem().setTitle(num(q)); inGroup = true; };
  const field = (q, ex) => form.addTextItem().setTitle(q).setHelpText(ex || '').setRequired(true);
  const link = (q, ex) => form.addTextItem().setTitle(q).setHelpText(ex || '');
  const ifYes = (q, ex) => form.addTextItem().setTitle(q + ' (if Yes)').setHelpText(ex || '');
  // optional single tick box that belongs to the question above it (not numbered)
  const box = (q, label) => form.addCheckboxItem().setTitle(q).setChoiceValues([label]);
  // file upload under the question above. Scripts can't add Google's file-upload question, so the form
  // gets a note here instead; the web page shows a real upload box. (Add one by hand in the editor if wanted.)
  const upload = (q, ex) => form.addSectionHeaderItem().setTitle(q).setHelpText(ex);
  // 'Other' in a list becomes Google's write-in "Other:" box
  const opts = (item, list) => item.setChoiceValues(list.filter(o => o !== 'Other')).showOtherOption(list.includes('Other'));
  const choice = (q, list) => opts(form.addMultipleChoiceItem().setTitle(num(q)), list).setRequired(true); // pick one
  // pick several; "Pick up to N." in the title sets the limit, otherwise any number
  const checks = (q, list) => {
    const item = opts(form.addCheckboxItem().setTitle(num(q)), list).setRequired(true);
    const max = q.match(/Pick up to (\d+)/);
    if (max) item.setValidation(FormApp.createCheckboxValidation().requireSelectAtMost(+max[1]).build());
    return item;
  };
  // add .setRequired(false) after a question to make it optional (the web page reads it too)

  section('Business info');
  field('Business name');
  field('Contact name');
  field('Phone');
  field('Business address');
  field('City');
  field('State');
  field('ZIP');
  hours('What are your business hours?',
    'Pick open and close times, or tick Closed. Closing after midnight is fine.');
  choice('Do you already own a website address (domain name)?', [
    'Yes',
    'No',
  ]);
  ifYes('Website address');
  para('What makes your business different from others nearby?',
    'e.g. family-owned since 1998, live music Fridays, happy hour 4–7pm, free estimates');
  checks('What is the overall vibe? Pick up to 2.', [
    'Laid-back and casual',
    'Family-friendly',
    'Fun and lively',
    'Upscale',
    'Professional and trustworthy',
    'Modern',
    'Other',
  ]);
  para('What are your best products or services that must be front and center on the homepage?',
    'e.g. wings and craft beer, or emergency AC repair and free estimates');
  choice('What is the number one thing you want a visitor to do within 5 seconds of landing on the site?', [
    'Call us',
    'Get directions',
    'Book or reserve',
    'Order online',
    'Ask for a quote',
    'Send us a message',
    'Other',
  ]);
  lines('What questions do customers ask your staff most often over the phone?',
    'e.g. Are you open today? Do you take walk-ins? Is there parking?');
  checks('What are the main goals for this website? Pick up to 3.', [
    'Increase foot traffic or sales',
    'More phone calls',
    'More bookings or reservations',
    'More online orders',
    'Show up on Google Maps',
    'Look more professional',
    'Answer common questions (hours, menu, prices)',
    'Other',
  ]);
  text('Do you have a slogan or catchy line?',
    'e.g. "Your table is always ready" or "We show up when we say we will"').setRequired(false);
  colors('What are your brand colors and fonts?',
    'Hex codes look like #385873. No codes? Pick the closest color by eye.');
  upload('Upload your logo, brand sheet, or style guide', 'A file that shows your colors and fonts helps us match them exactly.');
  checks('Which of these photos and files can you send us? Pick all you have.', [
    'Logo',
    'Outside of your business',
    'Inside your business',
    'Products, food, or services',
    'You and your team',
    'Work in action or before and after',
    'Happy customers',
    'Menu, price list, or flyers',
    'None yet, use placeholder photos',
    'Other',
  ]).setRequired(false);
  upload('Upload your photos, logo, or other files', 'Real photos only: no AI-generated images, screenshots or filters. Phone photos are fine: take them in daylight, hold steady, and send the full-size file. Or email them to DIYSEO.support@gmail.com');
  choice('Do you prefer a primarily dark or light website?', [
    'Dark',
    'Light',
  ]);
  lines('Are there other business websites you really like? Paste up to 2 links.',
    'e.g. www.example.com, I like how it shows the menu', 2).setRequired(false);
  choice('Do you want a contact form that sends customer messages to your email?', [
    'Yes',
    'No',
  ]);
  heading('Socials');
  link('Google Business Profile link');
  box('Not sure what that is?', 'I don’t know what a Google Business Profile is');
  link('Facebook');
  link('Instagram');
  link('TikTok');
  link('Yelp');
  link('Other social links');
  checks('Which pages or features matter most on your website? Pick up to 3.', [
    'About us',
    'Calendar or events',
    'Menu or price list',
    'Photo gallery',
    'Customer reviews',
    'Specials or happy hour',
    'Questions and answers (FAQ)',
    'Other',
  ]);
  explain('Upload a file or photo for each one you picked.',
    'A quality image we can use for inspiration or put on your site works best.');
  note('About us: tell us your story.',
    'e.g. how you got started, who runs it, what you care about');
  note('Is there anything we should NOT include on your website?',
    'e.g. no prices, no staff photos, no pop-ups, a color you dislike');
  note('Is there something we missed? Explain your vision.',
    'e.g. "I want it to feel like walking into the shop", a feature you have in mind, or anything else');

  // last entry: the web page fills it with the client's Drive upload folder link (not shown on the page)
  form.addTextItem().setTitle('Uploaded files').setHelpText('Drive folder link, filled in by the web page');

  // Animated logo, bottom right, just above Submit
  form.addImageItem()
    .setImage(DriveApp.getFilesByName('logo-small.gif').next().getBlob())
    .setAlignment(FormApp.Alignment.RIGHT)
    .setWidth(120);

  const sheet = SpreadsheetApp.create('New Website Intake Form (Responses)');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, sheet.getId());

  // Entry IDs for the web page: a pre-filled link is the only place Google shows them.
  const pre = form.createResponse();
  form.getItems().forEach(it => {
    if (it.getType() === FormApp.ItemType.PARAGRAPH_TEXT) pre.withItemResponse(it.asParagraphTextItem().createResponse('x'));
    if (it.getType() === FormApp.ItemType.TEXT) pre.withItemResponse(it.asTextItem().createResponse('x'));
    if (it.getType() === FormApp.ItemType.CHECKBOX) pre.withItemResponse(it.asCheckboxItem().createResponse([it.asCheckboxItem().getChoices()[0].getValue()]));
    if (it.getType() === FormApp.ItemType.MULTIPLE_CHOICE) pre.withItemResponse(it.asMultipleChoiceItem().createResponse(it.asMultipleChoiceItem().getChoices()[0].getValue()));
  });
  const entries = pre.toPrefilledUrl().match(/entry\.\d+/g);
  Logger.log('Web page hookup (send this line to Claude): ' + JSON.stringify({
    action: form.getPublishedUrl().replace(/viewform.*/, 'formResponse'), entries: entries }));

  Logger.log('Edit form:  ' + form.getEditUrl());
  Logger.log('Share link: ' + form.getPublishedUrl());
  Logger.log('Responses:  ' + sheet.getUrl());

  // emails each person a thank-you with a "send more photos" ask, every time the form is submitted
  ScriptApp.newTrigger('sendConfirmation').forForm(form).onFormSubmit().create();
  // makes each new row's email clickable
  ScriptApp.newTrigger('linkContact').forSpreadsheet(sheet).onFormSubmit().create();
}

// Runs on each submission (trigger above). Sent from the account that ran the script.
function sendConfirmation(e) {
  // the business's folder gets a copy of the answers PDF; your email links to it
  const { answers, get } = answersOf(e.source, e.response);
  const folder = folderForAnswers(get);
  folder.createFile(answersPdf(get('Business name'), answers));
  // your new-submission email first, so it goes out even when the client's is skipped
  if (underDailyCap('alerts', MAX_ALERTS_PER_DAY)) MailApp.sendEmail(Object.assign({ to: Session.getEffectiveUser().getEmail() }, ownerAlert(e.source, e.response, folder.getUrl())));
  const to = e.response.getRespondentEmail();
  if (!to) return;
  // anyone can type any address, so: one email per address per 6 hours, and a daily cap, so the form can't be used to spam
  const cache = CacheService.getScriptCache(), seen = 'sent:' + to.toLowerCase();
  if (cache.get(seen) || !underDailyCap('emails', MAX_EMAILS_PER_DAY)) return;
  cache.put(seen, '1', 21600); // 6 hours, the longest CacheService keeps anything
  MailApp.sendEmail(Object.assign({ to: to }, confirmationEmail(e.source, e.response)));
}

// Sends the thank-you email for the newest response to you, skipping the caps. Run it to preview the email.
function testConfirmation() {
  const form = liveForm();
  MailApp.sendEmail(Object.assign({ to: Session.getEffectiveUser().getEmail() }, confirmationEmail(form, form.getResponses().pop())));
}

// Sends your new-submission email for the newest response, skipping the cap. Run it to preview the email.
function testAlert() {
  const form = liveForm();
  const response = form.getResponses().pop();
  MailApp.sendEmail(Object.assign({ to: Session.getEffectiveUser().getEmail() }, ownerAlert(form, response, folderForAnswers(answersOf(form, response).get).getUrl())));
}

// Every question, in form order; blank ones show a dash so the PDF is the whole form. get(title) = one answer.
function answersOf(form, response) {
  const given = {};
  response.getItemResponses().forEach(r => given[r.getItem().getId()] = [].concat(r.getResponse()).join(', ').trim());
  const skip = [FormApp.ItemType.SECTION_HEADER, FormApp.ItemType.IMAGE, FormApp.ItemType.PAGE_BREAK, FormApp.ItemType.VIDEO];
  const answers = form.getItems()
    .filter(it => !skip.includes(it.getType()) && it.getTitle() !== 'Uploaded files') // the client can't open your Drive folder
    .map(it => [it.getTitle(), given[it.getId()] || '—']);
  const get = q => given[(form.getItems().find(it => it.getTitle() === q) || { getId: () => 0 }).getId()] || '';
  return { answers, get };
}

function answersPdf(business, answers) {
  return HtmlService.createHtmlOutput(answersHtml(business, answers)).getAs('application/pdf')
    .setName((business ? business.replace(/[\\/:*?"<>|]/g, '') + ' - ' : '') + 'DIYSEO website form answers.pdf');
}

// The thank-you email: plain text for old mail apps, branded HTML (logo, their answers) for the rest.
function confirmationEmail(form, response) {
  const { answers, get } = answersOf(form, response);
  const business = get('Business name');
  const site = business ? 'the ' + business + ' website' : 'your website';
  return {
    subject: 'Thanks' + (business ? ', ' + business : '') + '! Your answers are in',
    body: 'Thanks! We got your answers, and we\'re excited to start building ' + site + '! We\'ll be in touch throughout the design process. A copy of your answers is attached (PDF).\n\n' +
      'QUESTIONS? Just reply to this email.\n\n' +
      'SAVE US TO YOUR CONTACTS so our emails don\'t land in spam: https://diyseosupport.github.io/intake-form/DIYSEO.vcf\n\n' +
      'Diana M. Leff, owner/operator\nDIYSEO\nCall/Text: 941.500.3707\nDIYSEO.support@gmail.com\nNo budget. No tech skills. No problem.',
    htmlBody: confirmationHtml(get('Contact name'), site),
    // the answers go in a PDF so the email stays short on phones
    attachments: [answersPdf(business, answers)],
  };
}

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

// Run once after pasting v30: turns off the invite Google Form from v29 (the web app replaces it), removes its trigger
// and moves it to Drive trash (restorable for 30 days). The client intake form is not touched. Safe to run twice.
function retireInviteForm() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'inviteSubmitted').forEach(t => {
    const id = t.getTriggerSourceId();
    ScriptApp.deleteTrigger(t);
    FormApp.openById(id).setAcceptingResponses(false).setCustomClosedFormMessage('Use the DIYSEO invite app instead.');
    DriveApp.getFileById(id).setTrashed(true);
    Logger.log('Turned off and trashed: ' + DriveApp.getFileById(id).getName());
  });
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

// Your new-submission email: who it is, one tap to call or email them, the Sheet and their files. Reply goes to the client.
function ownerAlert(form, response, files) {
  const { answers, get } = answersOf(form, response);
  const business = get('Business name'), contact = get('Contact name'), phone = get('Phone'), email = response.getRespondentEmail();
  const place = [get('City'), get('State')].filter(Boolean).join(', ');
  const sheet = SpreadsheetApp.openById(form.getDestinationId()).getUrl();
  const msg = { subject: 'New client' + (business ? ': ' + business : ''),
    body: 'New submission\n\n' + [business, contact, phone, email, place].filter(Boolean).join('\n') +
      '\n\nResponses Sheet: ' + sheet + (files ? '\nTheir folder: ' + files : '') + '\n\nAll answers are in the attached PDF. Reply to write to the client.',
    htmlBody: alertHtml({ business, contact, phone, email, place, sheet, files }),
    attachments: [answersPdf(business, answers)] };
  if (email) msg.replyTo = email;
  return msg;
}

// Same look as the client email. Answers are escaped: clients typed them.
function alertHtml(a) {
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const font = "font-family:'Google Sans',Inter,Roboto,Arial,sans-serif;";
  const row = (label, value) => value ? '<tr><td style="padding:6px 12px 6px 0;color:#446386;font-weight:700;vertical-align:top;white-space:nowrap">' + label + '</td><td style="padding:6px 0">' + value + '</td></tr>' : '';
  const link = (href, text) => '<a href="' + esc(href) + '" style="color:#1c2d3d">' + esc(text) + '</a>';
  const button = (href, text) => '<td style="background:#446386;border-radius:6px"><a href="' + esc(href) + '" style="display:inline-block;padding:11px 18px;color:#f6efd9;font-weight:700;text-decoration:none">' + text + '</a></td><td width="8"></td>';
  return '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap" rel="stylesheet">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#446386;' + font + '"><tr><td align="center" style="padding:16px 8px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#f6efd9;border-radius:14px;overflow:hidden;color:#1c2d3d;font-size:16px;line-height:1.5">' +
    '<tr><td align="center" style="padding:18px 20px 14px"><img src="https://diyseosupport.github.io/intake-form/logo-small.gif" width="72" height="72" alt="DIYSEO" style="display:block;border:0"></td></tr>' +
    '<tr><td style="height:4px;background:#dc763a;font-size:0;line-height:0">&nbsp;</td></tr>' +
    '<tr><td style="padding:20px 22px 22px">' +
    '<h1 style="color:#446386;font-size:24px;font-weight:800;letter-spacing:-.5px;margin:0 0 12px">New submission' + (a.business ? ': ' + esc(a.business) : '') + '</h1>' +
    '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 18px;border-left:4px solid #dc763a;padding-left:12px">' +
    row('Contact', esc(a.contact)) + row('Phone', a.phone && link('tel:' + a.phone.replace(/[^\d+]/g, ''), a.phone)) +
    row('Email', a.email && link('mailto:' + a.email, a.email)) + row('Location', esc(a.place)) + '</table>' +
    '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 8px"><tr>' + button(a.sheet, 'Open responses Sheet') + (a.files ? button(a.files, 'Open their folder') : '') + '</tr></table>' +
    // iPhone: the googlesheets:// link opens the Google Sheets app instead of the browser
    '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 14px"><tr>' + button(a.sheet.replace(/^https:/, 'googlesheets:'), 'Open in Sheets app (iPhone)') + '</tr></table>' +
    '<p style="margin:0;font-size:14px">All answers are in the attached PDF. Hit Reply to write to the client.</p>' +
    '</td></tr>' +
    '<tr><td align="center" style="background:#1c2d3d;color:#f6efd9;padding:12px 18px;font-size:13px">DIYSEO website intake form</td></tr>' +
    '</table></td></tr></table>';
}

// Brand colors only (#446386 blue, #1c2d3d navy, #f6efd9 cream, #dc763a orange) and brand fonts: Gmail on the web
// has Google Sans, phones have Roboto, Apple Mail loads Inter. Tables for layout: the only thing every mail app lays out the same.
// Answers are escaped: clients typed them.
function confirmationHtml(contact, site) {
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  return brandedHtml(
    '<h1 style="color:#446386;font-size:24px;font-weight:800;letter-spacing:-.5px;margin:0 0 6px">Thanks' + (contact ? ', ' + esc(contact) : '') + '!</h1>' +
    '<p style="margin:0 0 16px">We got your answers, and we\'re excited to start building ' + esc(site) + '! We\'ll be in touch throughout the design process. A copy of your answers is attached as a PDF.</p>' +
    '<p style="margin:0 0 18px;border-left:4px solid #dc763a;padding:2px 0 2px 12px"><b style="color:#446386">Questions?</b> Just reply to this email.</p>' +
    '<p style="margin:0 0 8px">Save us to your contacts so our emails don\'t land in spam.</p>' +
    // the card lives on the site (~/DIYSEO branding/DIYSEO.vcf, copied to the intake-form repo)
    button('https://diyseosupport.github.io/intake-form/DIYSEO.vcf', 'Save DIYSEO to your contacts'));
}

// An HTML button (not an image, so it shows when images are blocked)
function button(href, label) {
  return '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 4px"><tr><td style="background:#446386;border-radius:6px">' +
    '<a href="' + href + '" style="display:inline-block;padding:11px 20px;color:#f6efd9;font-weight:700;text-decoration:none">' + label + '</a></td></tr></table>';
}

// The look every client email shares: logo, orange bar, the middle (inner), slogan, navy signature
function brandedHtml(inner) {
  const font = "font-family:'Google Sans',Inter,Roboto,Arial,sans-serif;";
  return '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap" rel="stylesheet">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#446386;' + font + '"><tr><td align="center" style="padding:16px 8px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#f6efd9;border-radius:14px;overflow:hidden;color:#1c2d3d;font-size:16px;line-height:1.5">' +
    // header: logo, then the orange bar from the form header
    '<tr><td align="center" style="padding:18px 20px 14px"><a href="https://diyseosupport.github.io"><img src="https://diyseosupport.github.io/intake-form/logo-small.gif" width="88" height="88" alt="DIYSEO" style="display:block;border:0"></a></td></tr>' +
    '<tr><td style="height:4px;background:#dc763a;font-size:0;line-height:0">&nbsp;</td></tr>' +
    '<tr><td style="padding:20px 22px 4px">' + inner + '</td></tr>' +
    // Gmail's dark mode darkens background colors but not background images, so the slogan keeps a cream backdrop
    // the slogan is a picture (~/DIYSEO branding/slogan-email.png) because dark mode recolors text but never images
    '<tr><td align="center" style="padding:20px 20px 18px;background-image:linear-gradient(#f6efd9,#f6efd9)">' +
    '<img src="https://diyseosupport.github.io/intake-form/slogan-email.png" width="146" height="77" alt="No budget. No tech skills. No problem." style="display:block;border:0"></td></tr>' +
    '<tr><td align="center" style="background:#1c2d3d;color:#f6efd9;padding:14px 18px;font-size:13px;line-height:1.6">' +
    '<b>Diana M. Leff</b>, owner/operator · DIYSEO<br>' +
    'Call/Text: <a href="tel:+19415003707" style="color:#f6efd9">941.500.3707</a> · <a href="mailto:DIYSEO.support@gmail.com" style="color:#f6efd9">DIYSEO.support@gmail.com</a>' +
    '</td></tr></table></td></tr></table>';
}

// The PDF of their answers. PDF conversion can't load web images or fonts, so the logo is embedded and the font is Arial.
// Answers are escaped: clients typed them.
function answersHtml(business, answers) {
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const logo = Utilities.base64Encode(UrlFetchApp.fetch('https://diyseosupport.github.io/intake-form/logo-small.png').getContent());
  const rows = answers.map(([q, a]) => '<tr><td style="padding:7px 12px 7px 0;border-bottom:1px dotted #446386;vertical-align:top;color:#446386;font-weight:bold;width:40%">' +
    esc(q) + '</td><td style="padding:7px 0;border-bottom:1px dotted #446386;vertical-align:top">' + esc(a).replace(/\n/g, '<br>') + '</td></tr>').join('');
  return '<div style="font-family:Arial,sans-serif;color:#1c2d3d;font-size:12px;line-height:1.45">' +
    '<table style="width:100%;border-bottom:3px solid #dc763a;margin-bottom:14px"><tr>' +
    '<td><div style="color:#446386;font-size:20px;font-weight:bold">Website form answers</div>' +
    '<div>' + (business ? esc(business) + ' · ' : '') + Utilities.formatDate(new Date(), 'America/New_York', 'MMMM d, yyyy') + '</div></td>' +
    '<td style="text-align:right"><img src="data:image/png;base64,' + logo + '" width="64" height="64"></td></tr></table>' +
    '<table style="width:100%;border-collapse:collapse">' + rows + '</table>' +
    '<p style="margin-top:18px;color:#446386">DIYSEO · Call/Text 941.500.3707 · DIYSEO.support@gmail.com</p></div>';
}

// Sheet trigger: makes the new row's email open a new email. (Sheets refuses tel: links, so phone stays plain text.)
function linkContact(e) {
  const sh = e.range.getSheet(), row = e.range.getRow();
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  [['Email Address', v => 'mailto:' + v]].forEach(([title, href]) => {
    const col = head.indexOf(title) + 1;
    if (!col) return;
    const cell = sh.getRange(row, col), v = String(cell.getValue()).trim(), url = v && href(v);
    if (!url) return;
    try {
      cell.setRichTextValue(SpreadsheetApp.newRichTextValue().setText(v).setLinkUrl(url).build());
    } catch (err) {
      Logger.log(title + ' link refused: ' + err.message);
    }
  });
}

// The live form (found by its published ID), for the one-off functions below.
function liveForm() {
  for (const files = DriveApp.getFilesByType(MimeType.GOOGLE_FORMS); files.hasNext();) {
    const f = FormApp.openById(files.next().getId());
    if (f.getPublishedUrl().includes('1FAIpQLSdJChjJCtvJGhLbnMQYTz3blHP1')) return f;
  }
  throw new Error('Live form not found');
}

// One folder per business: My Drive > DIYSEO clients > <Business>. Only you can open them.
const CLIENTS_ROOT = 'DIYSEO clients';
function clientsRoot() {
  const roots = DriveApp.getFoldersByName(CLIENTS_ROOT);
  return roots.hasNext() ? roots.next() : DriveApp.createFolder(CLIENTS_ROOT);
}
const folderName = s => String(s).replace(/[^\w .&'-]/g, '').trim().slice(0, 100) || 'Unnamed';
// a new folder for an invite: a second business with the same name gets " (2)"
function newClientFolder(business) {
  const root = clientsRoot(), base = folderName(business);
  let name = base;
  for (let k = 2; root.getFoldersByName(name).hasNext(); k++) name = base + ' (' + k + ')';
  return root.createFolder(name);
}
// the folder an invite code points to, or null
function inviteFolder(code) {
  const id = /^\w{12}$/.test(code || '') && PropertiesService.getScriptProperties().getProperty('invite:' + code);
  return id ? DriveApp.getFolderById(id) : null;
}
// no invite: the business's folder by name, made if missing
function namedFolder(business) {
  const root = clientsRoot(), found = root.getFoldersByName(folderName(business));
  return found.hasNext() ? found.next() : root.createFolder(folderName(business));
}
// After a submission: the folder its uploads went to, the invite's folder, or one by business name.
// Anyone can post to the form, so a Drive link only counts if it's a folder inside DIYSEO clients.
function folderForAnswers(get) {
  const up = get('Uploaded files'), id = (up.match(/^https:\/\/drive\.google\.com\/drive\/folders\/([\w-]+)/) || [])[1];
  if (id) try { const f = DriveApp.getFolderById(id); if (f.getParents().next().getId() === clientsRoot().getId()) return f; } catch (err) {}
  return inviteFolder((up.match(/^invite:(\w+)$/) || [])[1]) || namedFolder(get('Business name'));
}

// Web app (see top): the web page posts each uploaded file here, one per request, and gets the folder link back.
// Files land in the invite's folder (code from the link), else DIYSEO clients > <Business>. Limits stop strangers filling the Drive.
const MAX_FILES = 20, MAX_BYTES = 10 * 1024 * 1024;
function doPost(e) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  try {
    const d = JSON.parse(e.postData.contents);
    if (!/^(image\/[\w.+-]+|application\/pdf)$/.test(d.type)) return out({ error: 'Only images and PDFs can be uploaded.' });
    const bytes = Utilities.base64Decode(d.data);
    if (bytes.length > MAX_BYTES) return out({ error: 'Each file must be under 10 MB.' });
    if (!underDailyCap('files', MAX_FILES_PER_DAY)) return out({ error: 'Uploads are paused for today. Please email your files to DIYSEO.support@gmail.com' });
    const folder = inviteFolder(d.code) || namedFolder(d.folder);
    let n = 0;
    for (const files = folder.getFiles(); files.hasNext(); files.next()) n++;
    if (n >= MAX_FILES + 5) return out({ error: 'Up to 20 files per form.' }); // + 5: the folder also holds answer PDFs
    folder.createFile(Utilities.newBlob(bytes, d.type, String(d.name).slice(0, 100) || 'file'));
    return out({ folder: folder.getUrl() });
  } catch (err) {
    return out({ error: 'Upload failed: ' + err.message });
  }
}

// Applies this version's question changes to the live form instead of making a new one, so its entry IDs
// stay and the web page keeps working. Safe to run twice. After pasting: pick syncLiveForm > Run.
function syncLiveForm() {
  const form = liveForm();
  form.setConfirmationMessage('Thanks! We got your answers, and we’re excited to start building your website. We’ll be in touch throughout the design process. Have more photos? Watch for our email and reply to it with them attached.');
  // clickable email in the Sheet: trigger for new rows (once), and link the rows already there
  const ss = SpreadsheetApp.openById(form.getDestinationId()), sh = ss.getSheets()[0];
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'linkContact'))
    ScriptApp.newTrigger('linkContact').forSpreadsheet(ss).onFormSubmit().create();
  for (let r = 2; r <= sh.getLastRow(); r++) linkContact({ range: sh.getRange(r, 1) });
  const find = start => form.getItems().find(it => it.getTitle().startsWith(start));
  const typed = it => ({ TEXT: 'asTextItem', PARAGRAPH_TEXT: 'asParagraphTextItem', CHECKBOX: 'asCheckboxItem', MULTIPLE_CHOICE: 'asMultipleChoiceItem' })[String(it.getType())];

  ['What local towns', 'When customers look you up', 'Your vision'].forEach(t => { const it = find(t); if (it) form.deleteItem(it); });
  [['Do you want a dark or light website?', 'Do you prefer a primarily dark or light website?'],
   ['Are there other business websites', 'Are there other business websites you really like? Paste up to 2 links.', 'e.g. www.example.com, I like how it shows the menu'],
   ['Tell us about each one you picked.', 'Upload a file or photo for each one you picked.', 'A quality image we can use for inspiration or put on your site works best.'],
  ].forEach(([from, title, help]) => { const it = find(from); if (it) { it.setTitle(title); if (help) it.setHelpText(help); } });
  ['Do you have a slogan', 'Which of these photos', 'Are there other business websites'].forEach(t => { const it = find(t); if (it) it[typed(it)]().setRequired(false); });

  let not = find('Is there anything we should NOT include');
  if (!not) {
    not = form.addParagraphTextItem().setTitle('Is there anything we should NOT include on your website?')
      .setHelpText('e.g. no prices, no staff photos, no pop-ups, a color you dislike');
    form.moveItem(not.getIndex(), find('Is there something we missed').getIndex());
  }
  if (!find('What are your business hours?')) {
    const hours = form.addParagraphTextItem().setTitle('What are your business hours?')
      .setHelpText('Pick open and close times, or tick Closed. Closing after midnight is fine.').setRequired(true);
    form.moveItem(hours.getIndex(), find('ZIP').getIndex() + 1);
  }
  // a just-added item is already typed; re-find so every item is the same kind
  const entry = start => form.createResponse().withItemResponse(find(start).asParagraphTextItem().createResponse('x')).toPrefilledUrl().match(/entry\.\d+/)[0];
  Logger.log('Send this line to Claude: NOT include = ' + entry('Is there anything we should NOT include') + ', hours = ' + entry('What are your business hours?'));
}

// Daily caps for the whole form: the upload link and the form are public, so a script hammering them
// can't fill the Drive or send spam. Counts per day (UTC) live in Script Properties; the lock stops two requests counting at once.
const MAX_FILES_PER_DAY = 200, MAX_EMAILS_PER_DAY = 30, MAX_ALERTS_PER_DAY = 50;
function underDailyCap(kind, max) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const props = PropertiesService.getScriptProperties(), key = kind + ':' + new Date().toISOString().slice(0, 10);
    const n = +props.getProperty(key) || 0;
    if (n >= max) return false;
    props.setProperty(key, String(n + 1));
    return true;
  } finally {
    lock.releaseLock();
  }
}

// Self-check for underDailyCap: Run testDailyCap; the log says OK or throws.
function testDailyCap() {
  const kind = 'test' + Date.now(), got = [1, 2, 3].map(() => underDailyCap(kind, 2));
  PropertiesService.getScriptProperties().deleteProperty(kind + ':' + new Date().toISOString().slice(0, 10));
  if (got.join() !== 'true,true,false') throw new Error('underDailyCap broken: ' + got);
  Logger.log('OK');
}
