// shared-nav.js — injected on every page of The Epoch Institute

// ── Shared utilities ──────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Kids mode keeps wars and killings out of the day's events at first (the home page's On This Day, the day pages):
// grim words anywhere, military ones only in the title (a description may mention an army in passing)
function kidsGentle(title, desc) {
  return !/\b(wars?|warfare|battles?|massacr\w*|kill(s|ed|ing|ings)?|slain|execut(e|ed|es|ion|ions|ing)|assassin\w*|bomb(s|ed|er|ers|ing|ings)?|attack\w*|invad\w*|invasions?|sieges?|besieg\w*|murder\w*|slaughter\w*|genocide|kamikaze|suicide|behead\w*|hanged|pogroms?|terror\w*|atrocit\w*|tortur\w*|crucifi\w*|burned at the stake)\b/i.test((title || '') + ' ' + (desc || '')) &&
    !/\b(shot|shoot\w*|raid\w*|sack(s|ed)?|troops|arm(y|ies|ed)|coup|defeats?|routs?|occup(y|ies|ied)|captur\w*|bombard\w*|destroys?|surrender\w*|conquer\w*)\b/i.test(title || '');
}

// The newsletter: a sign-up goes to the Institute's own mail handler (send.php), which mails it to info@ and adds the
// address to the private subscriber list. Resolves when it was accepted; the source names where it was given.
function subscribeNewsletter(email, source) {
  var fd = new FormData(); fd.append('kind', 'newsletter'); fd.append('email', email); fd.append('source', source);
  return fetch('/send.php', { method: 'POST', headers: { 'Accept': 'application/json' }, body: fd })
    .then(function (res) { return res.json().catch(function () { return {}; }).then(function (j) { if (!res.ok || !j.ok) throw new Error(j.error || 'HTTP ' + res.status); gaEvent('newsletter_signup', { source: source }); return j; }); });
}

// After a daily challenge: the weekly newsletter in one line (none once this browser has signed up). The form is
// handled by initNav (form[data-nl]); the source names where it was shown.
function newsletterPrompt(source) {
  var sup = supportLine(source);
  try { if (localStorage.getItem('epoch-nl')) return sup; } catch (e) {}
  return '<form class="gm-nl" data-nl="' + escHtml(source) + '" novalidate><p class="gm-nl-t">A new puzzle and a story from history, every week by email</p><span class="gm-nl-row"><input type="email" required placeholder="your@email.com" aria-label="Your email address"><button type="submit">Sign up</button></span><p class="gm-nl-msg" aria-live="polite"></p></form>' + sup;
}
// Reader support (Nov 2026): one quiet line after a daily challenge, at most once a day, never in Kids mode
// (localStorage epoch-support-day holds the UTC day it was last shown); /support has the rest.
function supportLine(source) {
  if (document.documentElement.getAttribute('data-kids') === '1') return '';
  var day = Math.floor(Date.now() / 864e5);
  try { if (+localStorage.getItem('epoch-support-day') === day) return ''; localStorage.setItem('epoch-support-day', String(day)); } catch (e) {}
  return '<p class="gm-support">The games and the Institute are free and run by readers&#8217; support. <a href="/support" data-ga="support_click" data-ga-src="' + escHtml(source) + '">Support the Institute</a></p>';
}
// Cookies (Nov 2026): Google Analytics runs in consent mode (the head line sets analytics storage denied unless
// localStorage epoch-consent is 'yes'); this bar asks once, at the foot of the page, and a [data-consent-open] button
// (the footer's "Cookie settings", /privacy) asks again. Never shown in Kids mode, where storage stays denied.
function initConsent() {
  var html = document.documentElement, stored = null;
  try { stored = localStorage.getItem('epoch-consent'); } catch (e) {}
  function close() { var b = document.getElementById('consent-bar'); if (b) b.remove(); }
  function choose(yes) {
    try { localStorage.setItem('epoch-consent', yes ? 'yes' : 'no'); } catch (e) {}
    try { if (typeof gtag === 'function') gtag('consent', 'update', { analytics_storage: yes && html.getAttribute('data-kids') !== '1' ? 'granted' : 'denied' }); } catch (e) {}
    close();
  }
  function open() {
    if (html.getAttribute('data-kids') === '1' || document.getElementById('consent-bar')) return;
    var b = document.createElement('div'); b.id = 'consent-bar'; b.className = 'consent-bar'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Cookies');
    b.innerHTML = '<p>The Institute counts its readers with Google Analytics. May it set cookies to do so? <a href="/privacy#cookies">How the Institute uses data</a></p>' +
      '<span class="consent-btns"><button type="button" data-consent="yes">Allow</button><button type="button" data-consent="no">No thanks</button></span>';
    b.addEventListener('click', function (e) { var c = e.target.closest('[data-consent]'); if (c) choose(c.getAttribute('data-consent') === 'yes'); });
    document.body.appendChild(b);
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-consent-open]')) { close(); open(); } });
  if (stored !== 'yes' && stored !== 'no') open();
  window.epochConsent = { open: open, choose: choose };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initConsent); else initConsent();

// Analytics events: a click on anything with data-ga sends that event (data-ga-src: where it was), only where the page
// loaded Analytics and the reader allowed it (Google's consent mode drops it otherwise)
function gaEvent(name, params) { try { if (typeof gtag === 'function') gtag('event', name, params || {}); } catch (e) {} }
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('[data-ga]'); if (!a) return;
  gaEvent(a.getAttribute('data-ga'), { source: a.getAttribute('data-ga-src') || location.pathname, link_url: a.href || '' });
}, true);
// The growth plan's scoreboard (14 Nov 2026): what readers do after arriving. next_read_click (a card of "Next to
// read"), source_click (a link out to a source: Wikipedia, Wikidata, a credit, a cited work), listen_start, share,
// and game_finish (games.js, when a finish card appears).
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
  if (a.closest('.next-read')) { gaEvent('next_read_click', { source: location.pathname, link_url: a.getAttribute('href') }); return; }
  var h = a.getAttribute('href') || '';
  if (/^https?:\/\//.test(h) && h.indexOf('//' + location.host) < 0 && a.closest('main, article')) gaEvent('source_click', { source: location.pathname, link_url: h.slice(0, 200) });
}, true);
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('.listen-btn, [data-listen]'); if (b) gaEvent('listen_start', { source: location.pathname });
}, true);

// ── In-app browsers ───────────────────────────────────────────────────────────────────────────────────────────────
// A link tapped in Instagram, Facebook or Messenger opens in the app's own browser: on Android it has no share sheet
// and saves no downloads, and every app keeps its own storage (scores and streaks stay there). EPOCH_INAPP is
// { app, os, name } there (html.in-app for the CSS), else null.
var EPOCH_INAPP = (function () {
  var ua = navigator.userAgent || '', os = /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) ? 'ios' : '';
  var APPS = [[/Instagram/, 'Instagram'], [/MicroMessenger/, 'WeChat'], [/Messenger|Orca-Android/, 'Messenger'], [/FBAN|FBAV|FB_IAB|FB4A|FBIOS/, 'Facebook'],
    [/Barcelona/, 'Threads'], [/musical_ly|TikTok|BytedanceWebview/i, 'TikTok'], [/Snapchat/, 'Snapchat'], [/LinkedInApp/, 'LinkedIn'], [/Pinterest/, 'Pinterest'], [/\bLine\//, 'LINE']];
  for (var i = 0; i < APPS.length; i++) if (APPS[i][0].test(ua)) return { app: APPS[i][1], os: os, name: APPS[i][1] + '’s browser' };
  if (os === 'android' && /; wv\)/.test(ua)) return { app: '', os: os, name: 'this app’s browser' };
  return null;
})();
if (EPOCH_INAPP) document.documentElement.classList.add('in-app');
// the way out to the reader's own browser: on Android a link the apps hand to the system, everywhere the app's menu
function inAppTip(why) {
  if (!EPOCH_INAPP) return '';
  var u = location.href.split('#')[0];
  return '<p class="ia-tip"><b>You are in ' + escHtml(EPOCH_INAPP.name) + '.</b> ' + escHtml(why) + ' open the page in your own browser: use the app’s ' +
    (EPOCH_INAPP.os === 'android' ? '⋮' : '⋯') + ' menu and choose to open it in ' + (EPOCH_INAPP.os === 'ios' ? 'Safari' : EPOCH_INAPP.os === 'android' ? 'Chrome' : 'your browser') + '.' +
    (EPOCH_INAPP.os === 'android' ? ' <a class="ia-open" href="intent://' + escHtml(u.replace(/^https?:\/\//, '')) + '#Intent;scheme=https;S.browser_fallback_url=' + encodeURIComponent(u) + ';end">Open in my browser</a>' : '') + '</p>';
}

// Copy to the clipboard; the old way where the Clipboard API is missing or refused (Android in-app browsers)
function copyText(text) {
  return new Promise(function (ok, no) {
    function legacy() {
      var t = document.createElement('textarea'), was = document.activeElement, done = false;
      t.value = text; t.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px';
      document.body.appendChild(t); t.focus(); t.select();
      try { t.setSelectionRange(0, text.length); done = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(t); if (was && was.focus) was.focus({ preventScroll: true });
      if (done) ok(); else no();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, legacy); else legacy();
  });
}

// ── Sharing: a line, its address and a picture (a page's poster, a game's score card) ──────────────────────────────
// Phones get the system share sheet with the picture; elsewhere, and in in-app browsers without a share sheet, a panel
// of our own: the picture to save, the apps, Copy. o: { text, url, title (of what is shared), heading (the panel's),
// image (a Blob, a promise of one or the poster's address), file (its name), btn }. A poster's address is fetched
// when the button is first touched (warmPoster).
var SHARE_ICONS = {
  whatsapp: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#25D366" d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.47-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.53.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89a11.82 11.82 0 0 0-3.48-8.41"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#1877F2" d="M24 12.07C24 5.45 18.63.07 12 .07S0 5.45 0 12.07c0 5.99 4.39 10.95 10.13 11.85v-8.38H7.08v-3.47h3.05V9.43c0-3.01 1.79-4.67 4.53-4.67 1.31 0 2.69.24 2.69.24v2.95h-1.52c-1.49 0-1.96.93-1.96 1.87v2.25h3.33l-.53 3.47h-2.8v8.38C19.61 23.03 24 18.06 24 12.07z"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24H16.17l-4.71-6.23-5.4 6.23H2.75l7.73-8.84L1.25 2.25H8.08l4.25 5.62zm-1.16 17.52h1.83L7.08 4.13H5.12z"/></svg>',
  telegram: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#26A5E4" d="M11.94 0A12 12 0 1 0 12 24 12 12 0 0 0 11.94 0zm4.96 7.22c.1 0 .32.02.47.14.1.08.16.2.17.33.02.09.04.3.02.47-.18 1.9-.96 6.5-1.36 8.63-.17.9-.5 1.2-.82 1.23-.7.06-1.22-.46-1.9-.9-1.05-.7-1.65-1.13-2.67-1.8-1.19-.78-.42-1.21.26-1.91.17-.19 3.25-2.98 3.3-3.23.01-.03.02-.15-.05-.21-.07-.06-.17-.04-.25-.02-.1.02-1.79 1.14-5.06 3.34-.48.33-.91.49-1.3.48-.43-.01-1.25-.24-1.87-.44-.75-.24-1.35-.37-1.3-.79.03-.22.33-.44.9-.66 3.5-1.53 5.83-2.53 7-3.02 3.33-1.38 4.02-1.63 4.47-1.63z"/></svg>',
  email: '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/></svg>',
  copy: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>'
};
var POSTER_CACHE = {};
function warmPoster(src) {   // fetch a poster once; .b holds the Blob when it has arrived
  if (!src || typeof src !== 'string') return null;
  if (!POSTER_CACHE[src]) {
    var c = POSTER_CACHE[src] = { b: null };
    c.p = fetch(src).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); }).then(function (b) { c.b = b; return b; });
    c.p.catch(function () { delete POSTER_CACHE[src]; });
  }
  return POSTER_CACHE[src];
}
function shareFiles(blob, name) {   // [File] when this browser can hand a picture to the share sheet, else null
  if (!blob || !navigator.share || !navigator.canShare || typeof File !== 'function') return null;
  try { var f = [new File([blob], name || 'the-epoch-institute.jpg', { type: blob.type || 'image/jpeg' })]; return navigator.canShare({ files: f }) ? f : null; } catch (e) { return null; }
}
function sharePoster(o) {
  gaEvent('share', { source: location.pathname + (location.hash && /^#[a-z-]+$/.test(location.hash) ? location.hash : '') });
  var url = o.url || location.href.split('#')[0], all = (o.text ? o.text + '\n' : '') + url, img = o.image;
  var phone = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  function fail(e) { if (!e || e.name !== 'AbortError') shareSheet(o); }
  if (!phone || !navigator.share) return shareSheet(o);
  if (!img) { navigator.share({ title: o.title || '', text: o.text || '', url: url }).catch(fail); return; }
  // the address goes inside the text: an app given a picture keeps the caption but may drop a separate url
  function go(b) { var f = shareFiles(b, o.file); if (!f) return shareSheet(o); navigator.share({ files: f, title: o.title || '', text: all }).catch(fail); }
  var c = img instanceof Blob ? { b: img } : typeof img === 'string' ? warmPoster(img) : img;
  if (c && c.b) return go(c.b);
  // a picture still on its way: wait a moment (the tap still counts that long), else the panel shows it as it comes
  var late = false, t = setTimeout(function () { late = true; shareSheet(o); }, 900);
  (c && c.p ? c.p : Promise.reject()).then(function (b) { if (!late) { clearTimeout(t); go(b); } }, function () { if (!late) { clearTimeout(t); shareSheet(o); } });
}
// the line, the address and a button: the old signature, kept for the pages that call it
function shareThis(text, url, btn) { sharePoster({ text: text, url: url, btn: btn }); }
// a score poster (share-card.js, fetched the first time a result is shown): { p: promise of the picture, b: once drawn }
var SHARE_CARD_SRC = '/share-card.js?v=6', CARD_LIB = null;
function scoreCard(spec) {
  CARD_LIB = CARD_LIB || new Promise(function (ok, no) {
    if (window.EpochCard) return ok();
    var s = document.createElement('script'); s.src = SHARE_CARD_SRC; s.onload = ok; s.onerror = function () { CARD_LIB = null; no(); }; document.head.appendChild(s);
  });
  var job = { b: null };
  job.p = CARD_LIB.then(function () { return EpochCard.make(spec).p; }).then(function (b) { job.b = b; return b; });
  job.p.catch(function () {});
  return job;
}

function shareSheet(o) {
  var url = o.url || location.href.split('#')[0], line = o.text || '', all = (line ? line + '\n' : '') + url, enc = encodeURIComponent;
  var old = document.getElementById('share-sheet'); if (old) old.remove();
  var opener = document.activeElement, box = document.createElement('div'), objUrl = null;
  var phone = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  var apps = [
    ['whatsapp', 'WhatsApp', 'https://api.whatsapp.com/send?text=' + enc(all)],
    ['facebook', 'Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + enc(url)],
    ['x', 'X', 'https://twitter.com/intent/tweet?text=' + enc(line) + '&url=' + enc(url)],
    ['telegram', 'Telegram', 'https://t.me/share/url?url=' + enc(url) + '&text=' + enc(line)],
    ['email', 'Email', 'mailto:?subject=' + enc(o.title || 'From The Epoch Institute') + '&body=' + enc(all)]
  ];
  box.id = 'share-sheet'; box.className = 'shr'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'shr-t');
  box.innerHTML = '<div class="shr-box"><div class="shr-head"><p class="shr-t" id="shr-t">' + escHtml(o.heading || o.title || 'Share') + '</p><button type="button" class="shr-x" aria-label="Close">&times;</button></div>' +
    (o.image ? '<figure class="shr-pic"><img alt="' + escHtml(o.alt || 'The picture to share') + '"><figcaption class="shr-save"></figcaption></figure>' : '') +
    (line ? '<p class="shr-line">' + escHtml(line) + '</p>' : '') +
    '<div class="shr-acts">' + (o.image ? '<button type="button" class="shr-act shr-sys" hidden>Share the picture…</button><a class="shr-act shr-dl" hidden>Save the picture</a>' : '') + '</div>' +
    '<div class="shr-apps">' + apps.map(function (a) { return '<a class="shr-app" href="' + escHtml(a[2]) + '" target="_blank" rel="noopener">' + SHARE_ICONS[a[0]] + '<span>' + a[1] + '</span></a>'; }).join('') +
    '<button type="button" class="shr-app shr-copy">' + SHARE_ICONS.copy + '<span>Copy</span></button></div>' +
    (navigator.share && !o.image ? '<button type="button" class="shr-act shr-more">More apps…</button>' : '') +
    inAppTip(o.image ? 'To share the picture straight to other apps,' : 'To share straight to other apps,') + '</div>';
  document.body.appendChild(box); document.body.classList.add('shr-open');
  function close() { box.remove(); document.body.classList.remove('shr-open'); if (objUrl) URL.revokeObjectURL(objUrl); document.removeEventListener('keydown', key); if (opener && opener.focus) opener.focus({ preventScroll: true }); }
  function key(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    var f = box.querySelectorAll('a[href], button:not([hidden])'), first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  document.addEventListener('keydown', key);
  box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('.shr-x')) close(); });
  box.querySelector('.shr-copy').addEventListener('click', function () {
    var b = this, sp = b.querySelector('span');
    copyText(all).then(function () { sp.textContent = 'Copied ✓'; }, function () { sp.textContent = 'Copy failed'; });
    setTimeout(function () { sp.textContent = 'Copy'; }, 2200);
  });
  var more = box.querySelector('.shr-more');
  if (more) more.addEventListener('click', function () { navigator.share({ title: o.title || '', text: line, url: url }).catch(function () {}); });
  if (o.image) {
    var pic = box.querySelector('.shr-pic img'), sys = box.querySelector('.shr-sys'), dl = box.querySelector('.shr-dl'), save = box.querySelector('.shr-save'), blob = null;
    var show = function (b) {
      blob = b; objUrl = URL.createObjectURL(b); pic.src = objUrl;
      if (shareFiles(b, o.file)) sys.hidden = false;
      // a download saves nothing inside an in-app browser: there the picture is pressed and held (or screenshotted)
      if (!EPOCH_INAPP) { dl.href = objUrl; dl.setAttribute('download', o.file || 'the-epoch-institute.jpg'); dl.hidden = false; }
      save.textContent = phone ? (EPOCH_INAPP && EPOCH_INAPP.os === 'android' ? 'Press and hold the picture to save it, or take a screenshot.' : 'Press and hold the picture to save it.') : '';
      save.hidden = !save.textContent;
    };
    var img = o.image;
    if (img instanceof Blob) show(img);
    else {
      var c = typeof img === 'string' ? warmPoster(img) : img;
      if (typeof img === 'string') pic.src = img;   // shows at once; the Blob for sharing follows
      var p = c && (c.p || (c.then ? c : null));
      // a picture that could not be had leaves no empty frame behind
      var gone = function () { if (typeof img !== 'string') { var f = box.querySelector('.shr-pic'); if (f) f.remove(); } };
      if (c && c.b) show(c.b); else if (p) p.then(function (b) { if (b instanceof Blob && document.body.contains(box)) show(b); }, gone); else gone();
    }
    sys.addEventListener('click', function () {
      var f = shareFiles(blob, o.file); if (!f) return;
      navigator.share({ files: f, title: o.title || '', text: all }).catch(function () {});
    });
  }
  setTimeout(function () { var x = box.querySelector('.shr-x'); if (x) x.focus({ preventScroll: true }); }, 30);
}

function buildPagination(totalPages, currentPage, fnName) {
  if (totalPages <= 1) return '';
  let html = '';
  if (currentPage > 1)
    html += `<button class="pagination-btn" onclick="${fnName}(${currentPage - 1})">← Prev</button>`;
  for (let p = 1; p <= totalPages; p++)
    html += `<button class="pagination-btn${p === currentPage ? ' active' : ''}" onclick="${fnName}(${p})">${p}</button>`;
  if (currentPage < totalPages)
    html += `<button class="pagination-btn" onclick="${fnName}(${currentPage + 1})">Next →</button>`;
  return html;
}

function isValidEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
}

function composeTweet(ev) {
  var yearDisplay = ev.yearDisplay || String(ev.year);
  var title = ev.title;
  var desc = ev.description || '';
  var firstSentence = desc.replace(/^([\s\S]*?[.!?])(?:\s|$)[\s\S]*$/, '$1') || desc;
  var hashtags = '#OnThisDay #History #EpochInstitute';
  var header = 'On this day in ' + yearDisplay + ': ' + title + '.';
  var full = header + '\n\n' + firstSentence + '\n\n' + hashtags;
  if (full.length <= 240) return full;
  var budget = 240 - header.length - 6 - hashtags.length;
  if (budget > 5) {
    return header + '\n\n' + firstSentence.substring(0, budget) + '…\n\n' + hashtags;
  }
  return header + '\n\n' + hashtags;
}

// Today in History: related-profile tag + encyclopedia links (precomputed in data/history.json)
function tihTags(ev) {
  var out = '';
  if (ev.profile) out += '<a class="tih-tag tih-tag-profile" href="' + escHtml(ev.profile[1]) + '">' + escHtml(ev.profile[0]) + '</a>';
  (ev.links || []).forEach(function (l) { out += '<a class="tih-tag enc-link" href="/encyclopedia/' + escHtml(l[0]) + '">' + escHtml(l[1]) + '</a>'; });
  return out ? '<div class="tih-tags">' + out + '</div>' : '';
}

// ── Reusable share button ─────────────────────────────────────────────────────
var SHARE_BTN_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>';

function buildShareButton(ddId, shareUrl, tweetText, pageTitle) {
  pageTitle = pageTitle || '';
  return '<button class="tih-share-btn" data-dd="' + ddId + '" aria-label="Share">' + SHARE_BTN_SVG + '</button>' +
    '<div class="tih-share-dropdown" id="' + ddId + '" style="display:none;">' +
      '<button class="tih-share-dd-item" data-action="tweet"     data-dd="' + ddId + '" data-url="' + escHtml(shareUrl) + '" data-tweet="' + escHtml(tweetText) + '">Post on X</button>' +
      '<button class="tih-share-dd-item" data-action="facebook"  data-dd="' + ddId + '" data-url="' + escHtml(shareUrl) + '">Share on Facebook</button>' +
      '<button class="tih-share-dd-item" data-action="linkedin"  data-dd="' + ddId + '" data-url="' + escHtml(shareUrl) + '">Share on LinkedIn</button>' +
      '<button class="tih-share-dd-item" data-action="reddit"    data-dd="' + ddId + '" data-url="' + escHtml(shareUrl) + '" data-title="' + escHtml(pageTitle) + '">Share on Reddit</button>' +
      '<button class="tih-share-dd-item" data-action="whatsapp"  data-dd="' + ddId + '" data-url="' + escHtml(shareUrl) + '" data-tweet="' + escHtml(tweetText) + '">Share on WhatsApp</button>' +
      '<button class="tih-share-dd-item" data-action="copy"      data-dd="' + ddId + '" data-url="' + escHtml(shareUrl) + '">Copy link</button>' +
    '</div>';
}

function attachShareListeners(container, fallbackUrl) {
  var activeDropdown = null;
  function closeAll() { if (activeDropdown) { activeDropdown.style.display = 'none'; activeDropdown = null; } }
  container.querySelectorAll('.tih-share-btn').forEach(function(btn) {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      var ddId = btn.dataset.dd;
      var dd   = document.getElementById(ddId);
      if (!dd) return;
      if (dd.style.display === 'none') { closeAll(); dd.style.display = ''; activeDropdown = dd; }
      else { closeAll(); }
    });
  });
  container.querySelectorAll('.tih-share-dd-item').forEach(function(item) {
    item.addEventListener('click', function(e) {
      e.stopPropagation();
      var action = item.dataset.action;
      var url    = item.dataset.url || fallbackUrl;
      var tweet  = item.dataset.tweet || '';
      if (action === 'tweet') {
        window.open('https://twitter.com/intent/tweet?text=' + encodeURIComponent(tweet + (url ? '\n\n' + url : '')), '_blank');
        closeAll();
      } else if (action === 'facebook') {
        window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url), '_blank');
        closeAll();
      } else if (action === 'linkedin') {
        window.open('https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url), '_blank');
        closeAll();
      } else if (action === 'reddit') {
        var title = item.dataset.title || '';
        window.open('https://www.reddit.com/submit?url=' + encodeURIComponent(url) + (title ? '&title=' + encodeURIComponent(title) : ''), '_blank');
        closeAll();
      } else if (action === 'whatsapp') {
        window.open('https://wa.me/?text=' + encodeURIComponent(tweet + (url ? '\n\n' + url : '')), '_blank');
        closeAll();
      } else if (action === 'copy') {
        copyText(url).then(function() {
          var orig = item.textContent; item.textContent = '✓ Copied!';
          setTimeout(function() { item.textContent = orig; }, 2000);
        }, function() {});
        setTimeout(closeAll, 2100);
      }
    });
  });
  document.addEventListener('click', function(e) {
    if (activeDropdown && !activeDropdown.parentNode.contains(e.target)) closeAll();
  });
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && activeDropdown) closeAll();
  });
}

// ── Site-wide search (profiles, encyclopedia, states, the site's own pages; index loaded on first open) ─────
var SEARCH_TYPES = { person: 'Person', event: 'Event', place: 'Place', polity: 'State', group: 'People / group',
  institution: 'Institution', term: 'Term', idea: 'Idea', work: 'Work', factor: 'Factor' };
// the site's own pages (search-pages.js, written by the builder): their label and how much they count for. A tool
// named like the query is usually what was meant ("atlas", "games"), so pages count most.
var SEARCH_PAGE_KINDS = { page: ['Page', 25], country: ['Country history', 12], century: ['Century', 15], speech: ['Speech', 5], path: ['Reading path', 5], essay: ['Essay', 5], ladder: ['Social ladder', 6], song: ['Song', 6] };
function searchFold(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’'ʿʾ]/g, ''); }
// "hastings" means the Battle of Hastings as much as Hastings Banda: a name's words after a leading "Battle of",
// "Kingdom of" … count almost as its beginning
var SEARCH_LEAD = /^(?:battle|siege|sack|fall|capture|conquest|treaty|peace|congress|council|edict|war|wars|revolt|rebellion|kingdom|empire|republic|duchy|county|principality|emirate|sultanate|caliphate|khanate) (?:of|at|in) (?:the )?/;
// other names people type for the same thing (folded, dots dropped): a whole query, or a word of it. Each one leads
// to an entry or profile that exists (checked Oct 2026); names the index already knows as aliases are not repeated.
var SEARCH_SYN = {
  ww1: 'first world war', wwi: 'first world war', 'world war 1': 'first world war', 'world war one': 'first world war',
  ww2: 'second world war', wwii: 'second world war', 'world war 2': 'second world war', 'world war two': 'second world war',
  peking: 'beijing', siam: 'thailand', myanmar: 'burma', abyssinia: 'ethiopia', holland: 'netherlands', danzig: 'gdansk',
  leningrad: 'saint petersburg', dacca: 'dhaka', 'cheng ho': 'zheng he', stamboul: 'istanbul', nippon: 'japan',
  mogul: 'mughal', moghul: 'mughal', mogol: 'mughal', moghal: 'mughal', czar: 'tsar', tzar: 'tsar', czars: 'tsars', czarina: 'tsarina',
  'aya sofya': 'hagia sophia', ayasofya: 'hagia sophia', 'aya sofia': 'hagia sophia', 'santa sophia': 'hagia sophia',
  'karl der grosse': 'charlemagne', 'carolus magnus': 'charlemagne', 'charles the great': 'charlemagne', 'ivan the terrible': 'ivan iv of russia',
  mohammed: 'muhammad', mohammad: 'muhammad', muhammed: 'muhammad', mahomet: 'muhammad',
  chinggis: 'genghis', chingis: 'genghis', jenghiz: 'genghis', khubilai: 'kublai', qubilai: 'kublai', suleyman: 'suleiman', sulayman: 'suleiman',
  'lao tse': 'laozi', 'lao tze': 'laozi', ussr: 'soviet union', uk: 'united kingdom', usa: 'united states', prc: 'peoples republic of china',
  roc: 'republic of china', drc: 'democratic republic of the congo', uae: 'united arab emirates', hre: 'holy roman empire',
  'third reich': 'nazi germany', eic: 'east india company'
};
function searchScore(q, name) {   // kept for older callers; the search itself scores prepared names (searchMatch)
  var n = searchFold(name);
  return searchMatch(q, q.split(' '), { n: n, c: n.replace(SEARCH_LEAD, ''), w: null });
}
function searchWords(s) { return s.split(/[\s\-–—,.;:()\/]+/).filter(Boolean); }
var SEARCH_STOP = { the: 1, of: 1, a: 1, an: 1, and: 1, in: 1, at: 1, on: 1, de: 1, la: 1, le: 1, el: 1, von: 1, van: 1, der: 1, al: 1 };
// how well a query (q, its significant words qw) matches a prepared name x {n folded, c without "Battle of" …, w words}
function searchMatch(q, qw, x) {
  var n = x.n;
  if (n === q) return 100;
  if (n.indexOf(q) === 0) return 80;
  if (x.c !== n && x.c.indexOf(q) === 0) return x.c === q ? 90 : 78;
  if ((' ' + n).indexOf(' ' + q) !== -1) return 70;
  if (qw.length > 1) {   // every word, in any order: "hastings battle"
    var ws = x.w || (x.w = searchWords(n)), all = true;
    for (var i = 0; i < qw.length && all; i++) { var ok = false; for (var j = 0; j < ws.length; j++) if (ws[j].indexOf(qw[i]) === 0) { ok = true; break; } all = ok; }
    if (all) return 60;
  }
  if (n.indexOf(q) !== -1) return 40;
  return 0;
}
// the names folded once per index (folding 37,000 names on every key press cost a phone 200-350 ms)
var SEARCH_PREP = null;
function searchPrep() {
  var E = typeof SEARCH_INDEX !== 'undefined' ? SEARCH_INDEX : null, S = typeof SEARCH_STATES !== 'undefined' ? SEARCH_STATES : null,
      P = typeof EMPIRES !== 'undefined' ? EMPIRES : null, PP = !P && typeof SEARCH_PROFILES !== 'undefined' ? SEARCH_PROFILES : null,
      G = typeof SEARCH_PAGES !== 'undefined' ? SEARCH_PAGES : null;
  var key = [E && E.length, S && S.length, P && P.length, PP && PP.length, G && G.length].join('/');
  if (SEARCH_PREP && SEARCH_PREP.key === key) return SEARCH_PREP;
  function f(name, al) { var n = searchFold(name); return { n: n, c: n.replace(SEARCH_LEAD, ''), w: null, al: al ? al.split('|').map(function (a) { var m = searchFold(a); return { n: m, c: m, w: null }; }) : null }; }
  var X = { key: key, p: [], e: [], s: [], g: [] };
  if (P) P.forEach(function (e) { X.p.push(f(e.name, '')); });
  else if (PP) PP.forEach(function (r) { X.p.push(f(r[0], '')); });
  if (E) E.forEach(function (r) { X.e.push(f(r[1], r[3])); });
  if (S) S.forEach(function (r) { X.s.push(f(r[1], r[3])); });
  if (G) G.forEach(function (r) { X.g.push(f(r[0], r[3])); });
  return (SEARCH_PREP = X);
}
function searchMatchAll(q, qw, x) {   // the name, else its other names (a little lower)
  var s = searchMatch(q, qw, x);
  if (!s && x.al) for (var i = 0; i < x.al.length; i++) s = Math.max(s, searchMatch(q, qw, x.al[i]) - 10);
  return s;
}
// one pass over everything; score(x) gives a row's match (0: none). Results carry s (score), name, type (its label),
// href, k (kind), src ('p' EMPIRES, 'P' SEARCH_PROFILES, 'e' SEARCH_INDEX, 's' SEARCH_STATES, 'g' SEARCH_PAGES,
// 'y' a year) and i (its row there), which /search uses for its filters (search-facets.js)
function searchPass(X, score, add) {
  var s, i;
  // profiles first among equal matches (+20 outweighs an entry's notability, at most +16)
  if (typeof EMPIRES !== 'undefined') for (i = 0; i < X.p.length; i++) { if ((s = score(X.p[i]))) { var e = EMPIRES[i]; add({ s: s + 20, name: e.name, type: profileSubtype(e) + ' · profile', href: profileUrl(e), k: 'profile', src: 'p', i: i }); } }
  // pages without shared-data.js (the generated reference pages) get the profiles from /search-profiles.js instead
  else if (typeof SEARCH_PROFILES !== 'undefined') for (i = 0; i < X.p.length; i++) { if ((s = score(X.p[i]))) { var r = SEARCH_PROFILES[i]; add({ s: s + 20, name: r[0], type: r[2] + ' · profile', href: r[1], k: 'profile', src: 'P', i: i }); } }
  // entries: r[4] is their notability (0-8: mentions in profiles and state histories, a picture)
  if (typeof SEARCH_INDEX !== 'undefined') for (i = 0; i < X.e.length; i++) { var t = SEARCH_INDEX[i]; if ((s = score(X.e[i], t[2]))) { add({ s: s + 2 * (t[4] || 0), name: t[1], type: SEARCH_TYPES[t[2]] || t[2], href: '/encyclopedia/' + t[0], enc: t[2] === 'polity', k: t[2], src: 'e', i: i }); } }
  // every state in the register (page /state/<id>)
  if (typeof SEARCH_STATES !== 'undefined') for (i = 0; i < X.s.length; i++) { if ((s = score(X.s[i]))) { var u = SEARCH_STATES[i]; add({ s: s + 2, name: u[1], type: String(u[2] || 'state').replace(/-/g, ' ') + ' · state', href: '/state/' + u[0], k: 'state', src: 's', i: i }); } }
  // the site's own pages: country histories, centuries, speeches, paths, essays and the tools
  if (typeof SEARCH_PAGES !== 'undefined') for (i = 0; i < X.g.length; i++) { if ((s = score(X.g[i]))) { var g = SEARCH_PAGES[i], kd = SEARCH_PAGE_KINDS[g[2]] || ['Page', 0]; add({ s: s + kd[1], name: g[0], type: kd[0], href: g[1], k: g[2], src: 'g', i: i }); } }
}
// a bounded edit distance (optimal string alignment: a swap of two letters counts once); k + 1 means "more than k"
function searchDist(a, b, k) {
  var la = a.length, lb = b.length; if (Math.abs(la - lb) > k) return k + 1;
  var p2 = null, p = [], c, i, j; for (j = 0; j <= lb; j++) p[j] = j;
  for (i = 1; i <= la; i++) {
    c = [i]; var lo = i;
    for (j = 1; j <= lb; j++) {
      var v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1));
      if (i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) v = Math.min(v, p2[j - 2] + 1);
      c[j] = v; if (v < lo) lo = v;
    }
    if (lo > k) return k + 1;
    p2 = p; p = c;
  }
  return p[lb];
}
// a misspelt query: every word of 4 letters or more within 1 edit of a word of the name (2 from 7 letters: "ghengis"),
// shorter words exactly; the first letter must agree (typos rarely touch it, and it keeps this fast)
function searchFuzzy(qw, x) {
  var ws = x.w || (x.w = searchWords(x.n)), tot = 0, fix = [];
  for (var i = 0; i < qw.length; i++) {
    var w = qw[i], k = w.length >= 7 ? 2 : w.length >= 4 ? 1 : 0, best = k + 1, bw = '';
    for (var j = 0; j < ws.length && best > 0; j++) {
      var v = ws[j]; if (v.charCodeAt(0) !== w.charCodeAt(0)) continue;
      var d = v.indexOf(w) === 0 ? 0 : k ? searchDist(w, v, k) : k + 1;
      if (d < best) { best = d; bw = v; }
    }
    if (best > k) return null;
    tot += best; fix.push(bw || w);
  }
  return tot ? { d: tot, fix: fix } : null;
}
function searchYear(q) {   // "1066", "480 bce", "ad 800": the year page (or the nearest one) and the century
  var m = /^(?:(ad|ce) ?)?(\d{1,4}) ?(bce|bc|ce|ad)?$/.exec(q.replace(/\./g, '')); if (!m) return null;
  var y = +m[2]; if (!y) return null;
  var bce = m[3] === 'bce' || m[3] === 'bc'; if (bce) y = -y;
  if (!bce && !m[1] && !m[3] && y > new Date().getFullYear()) return null;   // a bigger number is not a year
  var res = [], Y = typeof SEARCH_YEARS !== 'undefined' ? SEARCH_YEARS : null;
  function lab(v) { return v < 0 ? (-v) + ' BCE' : String(v); }
  if (Y && Y.length) {
    var near = Y[0]; for (var i = 1; i < Y.length; i++) if (Math.abs(Y[i] - y) < Math.abs(near - y)) near = Y[i];
    if (Math.abs(near - y) <= 25) res.push({ s: 130, name: near === y ? 'The year ' + lab(y) : lab(near) + ' (the nearest year with a page to ' + lab(y) + ')', type: 'Year', href: '/years/' + (near < 0 ? (-near) + '-bce' : near), k: 'year', src: 'y', i: near });
  }
  var c = y < 0 ? Math.floor(-y / 100) + 1 : Math.floor(y / 100) + 1, o = c % 100, d = c % 10;
  var ord = c + ((o > 10 && o < 14) ? 'th' : d === 1 ? 'st' : d === 2 ? 'nd' : d === 3 ? 'rd' : 'th');
  if (y < 0 ? c <= 30 : c <= 21) res.push({ s: 125, name: ord + ' century' + (y < 0 ? ' BCE' : ''), type: 'Century', href: '/centuries/' + ord + '-century' + (y < 0 ? '-bce' : ''), k: 'century', src: 'y', i: y < 0 ? -c : c });
  return res;
}
// Every match, best first. The array also carries didYouMean (a corrected query) when the matches are close spellings.
function siteSearchAll(query) {
  var q0 = searchFold(query).replace(/\s+/g, ' ').trim(), out = [];
  if (q0.length < 2) return out;
  var X = searchPrep(), best = {};
  function add(o) { var b = best[o.href]; if (!b || o.s > b.s) best[o.href] = o; }
  function words(q) { var w = searchWords(q).filter(function (x) { return !SEARCH_STOP[x]; }); return w.length ? w : searchWords(q); }
  // the query, and the query in other words (a whole other name, or words of it swapped)
  var qs = [q0], qd = q0.replace(/\./g, '');
  if (SEARCH_SYN[qd]) qs.push(SEARCH_SYN[qd]);
  else { var ch = false, sw = qd.split(' ').map(function (w) { if (SEARCH_SYN[w]) { ch = true; return SEARCH_SYN[w]; } return w; }); if (ch) qs.push(sw.join(' ')); }
  qs.forEach(function (q) {
    var qw = words(q);
    searchPass(X, function (x, kind) {
      var s = searchMatchAll(q, qw, x);
      // a person whose surname is the query: "lincoln" means Abraham Lincoln before Lincoln, England
      if (s && s < 85 && kind === 'person') { var ws = x.w || (x.w = searchWords(x.n)); if (ws[ws.length - 1] === q) s = 85; }
      return s;
    }, add);
  });
  (searchYear(q0) || []).forEach(add);
  out = Object.keys(best).map(function (h) { return best[h]; });
  var strict = out.length;
  if (strict < 3 && q0.length >= 4 && !/\d/.test(q0)) {   // (almost) nothing: try close spellings; never for years or numbers
    var qw0 = words(q0), fixes = {};
    searchPass(X, function (x) { var r = searchFuzzy(qw0, x); if (!r) return 0; fixes[x.n] = r.fix; return 34 - 6 * r.d; }, function (o) { o.fz = 1; if (!best[o.href]) { best[o.href] = o; out.push(o); } });
    var fz = out.filter(function (o) { return o.fz; }).sort(function (a, b) { return b.s - a.s; });
    // "Did you mean" only when the words as typed found nothing at all
    if (!strict && fz.length) { var f = fixes[searchFold(fz[0].name)]; if (f) out.didYouMean = f.join(' '); }
  }
  // an encyclopedia polity of the same name as a state in the register is dropped in the state's favour
  var stateNames = {}; out.forEach(function (o) { if (o.src === 's') stateNames[searchFold(o.name)] = 1; });
  // a profile and the encyclopedia entry of the same name: the entry comes straight after the profile (its twin)
  var prof = {}; out.forEach(function (o) { if (o.k === 'profile') prof[searchFold(o.name)] = o; });
  var res = out.filter(function (o) { return !(o.enc && stateNames[searchFold(o.name)]); });
  res.forEach(function (o) { var p = o.src === 'e' && prof[searchFold(o.name)]; if (p) { o.twin = p.href; o.s = p.s - 0.01; p.entry = o.href; } });
  res.sort(function (a, b) { return b.s - a.s || a.name.length - b.name.length; });
  if (out.didYouMean) res.didYouMean = out.didYouMean;
  return res;
}
function siteSearch(query) { return siteSearchAll(query).slice(0, 12); }
// a result's picture: an entry's or a state's 112 px copy where it has one, a profile's emblem
function searchThumb(r) {
  if (r.src === 'p' || r.src === 'P') return '/logos/thumbs/' + encodeURIComponent(r.name) + '.png';
  if (r.src === 'e' && SEARCH_INDEX[r.i][5]) return '/images/encyclopedia/thumbs/' + SEARCH_INDEX[r.i][0] + '.jpg';
  if (r.src === 's' && SEARCH_STATES[r.i][4]) return '/images/states/thumbs/' + SEARCH_STATES[r.i][0] + '.jpg';
  return '';
}
var SEARCH_INDEX_SRC = '/search-index.js?v=ee337c6e6d';   // also loaded by quiz.js for answer suggestions (the builder stamps both versions)
var SEARCH_PAGES_SRC = '/search-pages.js?v=4f7163b0c8';
var SEARCH_PROFILES_SRC = '/search-profiles.js?v=2';   // the profiles of every kind, for pages without shared-data.js
// everything the search needs, loaded once; then cb()
var searchLoading = null, searchReady = false;
function loadSearchData(cb) {
  if (!searchLoading) searchLoading = new Promise(function (ok) {
    var left = 1, done = function () { if (--left === 0) { searchReady = true; ok(); } };
    function get(src) { left++; var s = document.createElement('script'); s.src = src; s.onload = done; s.onerror = done; document.head.appendChild(s); }
    if (typeof EMPIRES === 'undefined' && typeof SEARCH_PROFILES === 'undefined') get(SEARCH_PROFILES_SRC);
    if (typeof SEARCH_INDEX === 'undefined') get(SEARCH_INDEX_SRC);
    if (typeof SEARCH_PAGES === 'undefined') get(SEARCH_PAGES_SRC);
    done();
  });
  searchLoading.then(cb);
}
var SEARCH_RECENT = 'epoch-search-recent';
function searchRecent() { try { var a = JSON.parse(localStorage.getItem(SEARCH_RECENT) || '[]'); return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string'; }) : []; } catch (e) { return []; } }
function searchRemember(q) {
  q = String(q || '').trim(); if (q.length < 2) return;
  var a = searchRecent().filter(function (x) { return x.toLowerCase() !== q.toLowerCase(); }); a.unshift(q);
  try { localStorage.setItem(SEARCH_RECENT, JSON.stringify(a.slice(0, 8))); } catch (e) {}
}
function initSiteSearch() {
  var box = document.getElementById('site-search'), input = document.getElementById('site-search-input'),
      list = document.getElementById('site-search-results'), hint = document.getElementById('site-search-hint'),
      opener = null, active = -1, timer = null;
  var GLYPH = { person: 'person', event: 'event', place: 'place', work: 'work', idea: 'idea', group: 'group', institution: 'institution', polity: 'polity', state: 'polity', profile: 'polity', term: 'term', factor: 'factor' };
  function pic(r) {
    var src = searchThumb(r);
    if (src) return '<span class="ss-pic"><img src="' + src + '" alt="" loading="lazy" width="40" height="40"' + (r.src === 'p' || r.src === 'P' ? ' class="ss-emblem"' : ' onerror="this.onerror=null;this.src=this.src.replace(\'/thumbs/\',\'/\')"') + '></span>';
    return '<span class="ss-pic ph ph-' + (GLYPH[r.k] || 'term') + '" aria-hidden="true"></span>';
  }
  function render() {
    var q = input.value.trim(); active = -1;
    if (q.length < 2) {   // nothing typed yet: the last searches
      var rec = searchRecent();
      list.innerHTML = rec.length ? '<li class="ss-head" role="presentation">Recent searches</li>' + rec.map(function (x, i) {
        return '<li role="option" class="ss-rec" id="ss-opt-' + i + '"><a href="/search?q=' + encodeURIComponent(x) + '" data-recent="' + escHtml(x) + '"><span class="ss-name">' + escHtml(x) + '</span></a></li>';
      }).join('') + '<li role="presentation" class="ss-clear"><button type="button" data-clear-recent>Clear recent searches</button></li>' : '';
      hint.textContent = 'Profiles, states, the full encyclopedia, countries, centuries, years and the site’s own pages.'; hint.hidden = false;
      return;
    }
    var all = siteSearchAll(q), res = all.filter(function (r) { return !r.twin; }).slice(0, 12);
    list.innerHTML = res.map(function (r, i) {
      return '<li role="option" id="ss-opt-' + i + '"><a href="' + r.href + '">' + pic(r) + '<span class="ss-name">' + escHtml(r.name) + '</span><span class="ss-type">' + escHtml(r.type) + '</span></a>' +
        (r.entry ? '<a class="ss-twin" href="' + r.entry + '" tabindex="-1">Encyclopedia entry</a>' : '') + '</li>';
    }).join('') +
      // the full list, with filters, on /search
      (res.length ? '<li role="option" id="ss-opt-' + res.length + '" class="ss-all"><a href="/search?q=' + encodeURIComponent(q) + '">' + (all.length > res.length ? 'See all ' + all.length.toLocaleString('en-GB') + ' results' : 'Open the search page') + ' <span aria-hidden="true">&rarr;</span></a></li>' : '');
    if (all.didYouMean) { hint.innerHTML = 'Close spellings. Did you mean <button type="button" class="ss-dym" data-q="' + escHtml(all.didYouMean) + '">' + escHtml(all.didYouMean) + '</button>?'; hint.hidden = false; }
    else { hint.textContent = res.length ? '' : 'No matches. Try another spelling or a shorter word.'; hint.hidden = !hint.textContent; }
  }
  function soon() { clearTimeout(timer); timer = setTimeout(function () { timer = null; render(); }, 80); }
  function options() { return list.querySelectorAll('li[role="option"]'); }
  function setActive(i) {
    var items = options(); if (!items.length) return;
    active = (i + items.length) % items.length;
    items.forEach(function (li, k) { li.classList.toggle('active', k === active); li.setAttribute('aria-selected', k === active); });
    input.setAttribute('aria-activedescendant', items[active].id);
    items[active].scrollIntoView({ block: 'nearest' });
  }
  function open(prefill) {
    opener = document.activeElement; box.hidden = false; document.body.style.overflow = 'hidden';
    if (typeof prefill === 'string') input.value = prefill;
    input.focus(); render();
    loadSearchData(render);
  }
  function close() { box.hidden = true; document.body.style.overflow = ''; if (opener && opener.focus) opener.focus(); }
  window.openSiteSearch = open;
  document.getElementById('nav-search-btn').addEventListener('click', function () { open(); });
  document.getElementById('site-search-close').addEventListener('click', close);
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  input.addEventListener('input', soon);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter') {
      if (timer) { clearTimeout(timer); timer = null; render(); }
      // the index still on its way (a quick Enter, a slow connection): the suggestions so far come from the small page
      // list ("napolean" gave Napoleon's speech, not Napoleon), so the search page takes the query and waits for it
      var q = input.value.trim();
      if (!searchReady && active < 0 && q.length >= 2) { e.preventDefault(); searchRemember(q); close(); location.href = '/search?q=' + encodeURIComponent(q); return; }
      var li = options()[Math.max(active, 0)], a = li && li.querySelector('a'); if (a) { e.preventDefault(); a.click(); }
    }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
  });
  list.addEventListener('click', function (e) {
    if (e.target.closest('[data-clear-recent]')) { try { localStorage.removeItem(SEARCH_RECENT); } catch (x) {} render(); input.focus(); return; }
    var a = e.target.closest('a'); if (!a) return;
    var rq = a.getAttribute('data-recent'); if (rq !== null) { e.preventDefault(); input.value = rq; render(); input.focus(); return; }   // a recent search: shown again here
    searchRemember(input.value); close();
  });
  hint.addEventListener('click', function (e) { var b = e.target.closest('[data-q]'); if (b) { input.value = b.getAttribute('data-q'); render(); input.focus(); } });
  document.addEventListener('keydown', function (e) {
    if (!box.hidden) return;
    var t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); open(); }
  });
  // warm the index up when a search looks likely (hovering or focusing the search button), never on every page view:
  // it is 800 KB that most readers never need
  var warm = function () { loadSearchData(function () {}); };
  window.warmSiteSearch = warm;   // the home page's search field warms up on focus too
  var sb = document.getElementById('nav-search-btn');
  sb.addEventListener('pointerover', warm, { once: true });
  sb.addEventListener('focus', warm, { once: true });
}

// ── Encyclopedia previews: hover/focus (or first tap on touch) a gold link → small card ─
// Data: /data/enc-preview/<first char of slug>.json, fetched on demand and cached.
// The charts of the data findings (figure.dchart, drawn by scripts/tools/make-charts.js): a tooltip for every mark that
// carries data-tip, on hover, focus or a tap; on a line chart's hit bands (data-gx, data-gy) also a guide line and a dot.
function initCharts() {
  var figs = document.querySelectorAll('figure.dchart'); if (!figs.length) return;
  Array.prototype.forEach.call(figs, function (fig) {
    var box = fig.querySelector('.dchart-plot'), svg = box && box.querySelector('svg'); if (!svg) return;
    var tip = document.createElement('div'); tip.className = 'dchart-tip'; tip.hidden = true; tip.setAttribute('aria-hidden', 'true'); box.appendChild(tip);
    var guide = svg.querySelector('.dc-guide'), dot = svg.querySelector('.dc-dot'), cur = null;
    function show(el) {
      var t = el && el.getAttribute('data-tip'); if (!t) return; cur = el; tip.textContent = t; tip.hidden = false;
      var gx = el.getAttribute('data-gx'), gy = el.getAttribute('data-gy'), vb = svg.viewBox.baseVal, sr = svg.getBoundingClientRect(), br = box.getBoundingClientRect(), x, y;
      if (gx != null && guide && dot) {
        guide.setAttribute('x1', gx); guide.setAttribute('x2', gx); dot.setAttribute('cx', gx); dot.setAttribute('cy', gy); fig.classList.add('is-hover');
        x = sr.left - br.left + box.scrollLeft + gx * sr.width / vb.width; y = sr.top - br.top + gy * sr.height / vb.height;
      } else { var r = el.getBoundingClientRect(); x = r.left + r.width / 2 - br.left + box.scrollLeft; y = r.top - br.top; }
      var half = Math.min(130, tip.offsetWidth / 2), lo = box.scrollLeft + half + 4, hi = box.scrollLeft + box.clientWidth - half - 4;
      tip.style.left = Math.max(lo, Math.min(hi, x)) + 'px'; tip.style.top = Math.max(tip.offsetHeight + 12, y) + 'px';
    }
    function hide() { cur = null; tip.hidden = true; fig.classList.remove('is-hover'); }
    svg.addEventListener('pointerover', function (e) { var el = e.target.closest && e.target.closest('[data-tip]'); if (el) show(el); });
    svg.addEventListener('pointerdown', function (e) { var el = e.target.closest && e.target.closest('[data-tip]'); if (el) show(el); });
    svg.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hide(); });
    svg.addEventListener('focusin', function (e) { var el = e.target.closest && e.target.closest('[data-tip]'); if (el) show(el); });
    svg.addEventListener('focusout', hide);
    document.addEventListener('pointerdown', function (e) { if (cur && !svg.contains(e.target)) hide(); });
  });
}

function initEncPreviews() {
  var cache = {}, card = null, showTimer = null, hideTimer = null, current = null;
  var touch = window.matchMedia && window.matchMedia('(hover: none)').matches;
  function slugOf(a) {   // /encyclopedia/<slug>, /state/<id> (and the old #-addresses)
    var h = a.getAttribute('href') || '', m;
    if ((m = /^\/state\/([a-z0-9-]+)$/.exec(h)) || (m = /^\/state\/?#(.+)$/.exec(h))) return 'state:' + decodeURIComponent(m[1]);
    if ((m = /^\/encyclopedia\/([a-z0-9-]+)$/.exec(h)) || (m = /^\/encyclopedia\/?#(.+)$/.exec(h)) || (m = /^#(.+)$/.exec(h))) return decodeURIComponent(m[1]);
    return null;
  }
  function load(slug, cb, a) {
    if (slug.indexOf('state:') === 0) {   // a state page: teaser and picture from its data chunk
      var id = slug.slice(6), k = 's' + (/^[a-z]/.test(id) ? id[0] : '0');
      var done = function (j) { var r = j && j[id]; cb(r ? { n: a.textContent, t: 'State', s: (r.t || '').replace(/\[\[[es]:[^|\]]+\|([^\]]*)\]\]/g, '$1'), i: r.img } : null); };
      if (cache[k]) return done(cache[k]);
      fetch('/data/states/' + k.slice(1) + '.json?v=5').then(function (r) { return r.json(); }).then(function (j) { cache[k] = j; done(j); }).catch(function () { cb(null); });
      return;
    }
    var c = /^[a-z]/.test(slug) ? slug[0] : '0';
    if (cache[c]) return cb(cache[c][slug]);
    fetch('/data/enc-preview/' + c + '.json?v=3').then(function (r) { return r.json(); })
      .then(function (j) { cache[c] = j; cb(j[slug]); }).catch(function () { cb(null); });
  }
  function ensureCard() {
    if (card) return card;
    card = document.createElement('div'); card.className = 'enc-preview'; card.setAttribute('role', 'tooltip'); card.id = 'enc-preview';
    card.addEventListener('mouseenter', function () { clearTimeout(hideTimer); });
    card.addEventListener('mouseleave', hideSoon);
    document.body.appendChild(card); return card;
  }
  function place(a) {
    var r = a.getBoundingClientRect(), c = card.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    var left = Math.min(Math.max(8, r.left + r.width / 2 - c.width / 2), vw - c.width - 8);
    var top = r.bottom + 8; if (top + c.height > window.innerHeight - 8 && r.top - c.height - 8 > 0) top = r.top - c.height - 8;
    card.style.left = left + 'px'; card.style.top = top + 'px';
  }
  function show(a) {
    var slug = slugOf(a); if (!slug) return;
    current = a;
    load(slug, function (p) {
      if (current !== a || !p) return;
      var href = a.getAttribute('href');
      ensureCard().innerHTML = (p.i ? '<img src="' + escHtml(p.i) + '" alt="" width="96" height="96">' : '') +
        '<div><p class="enc-preview-kicker">' + escHtml(p.t || '') + (p.d ? ' · ' + escHtml(p.d) : '') + '</p>' +
        '<p class="enc-preview-name">' + escHtml(p.n) + '</p><p class="enc-preview-text">' + escHtml(p.s) + '</p>' +
        '<a class="enc-preview-more" href="' + escHtml(href) + '">' + (slug.indexOf('state:') === 0 ? 'Read about this state →' : 'Read the full entry →') + '</a></div>';
      card.classList.toggle('no-img', !p.i);
      card.hidden = false; place(a); a.setAttribute('aria-describedby', 'enc-preview');
    }, a);
  }
  function hide() { if (card) card.hidden = true; if (current) current.removeAttribute('aria-describedby'); current = null; }
  function hideSoon() { clearTimeout(showTimer); hideTimer = setTimeout(hide, 220); }
  document.addEventListener('mouseover', function (e) {
    var a = e.target.closest && e.target.closest('a.enc-link'); if (!a || touch) return;
    clearTimeout(hideTimer); clearTimeout(showTimer);
    showTimer = setTimeout(function () { show(a); }, 280);
  });
  document.addEventListener('mouseout', function (e) {
    var a = e.target.closest && e.target.closest('a.enc-link'); if (a && !touch) hideSoon();
  });
  document.addEventListener('focusin', function (e) { var a = e.target.closest && e.target.closest('a.enc-link'); if (a) show(a); else if (card && !card.contains(e.target)) hide(); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.enc-link');
    if (touch && a && slugOf(a) && current !== a) { e.preventDefault(); show(a); return; }   // first tap previews
    if (card && !card.hidden && !card.contains(e.target) && !a) hide();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
  window.addEventListener('scroll', function () { if (card && !card.hidden && !touch) hide(); }, { passive: true });
  window.addEventListener('hashchange', hide);
}

// ── initNav(activePage) ───────────────────────────────────────────────────────
// The welcome (Dec 2026; welcome.js and tour.js, both loaded only when needed). A first-time visitor on a reading page
// gets a small card in a lower corner once they have read a quarter of the page or stayed twenty seconds: a tour, two
// questions about what they like, or skip (the home page has the same three in its "New here?" place). A reader who
// has been before and has not signed up is asked about the weekly letter by the same kind of card, twice at most and a
// fortnight apart. Never in Kids mode. Any [data-welcome="tour|prefs|skip"] control and any link to /start#tour work
// everywhere. localStorage: epoch-welcome, epoch-prefs, epoch-nl-ask (welcome.js).
var READING_RE = /^\/(empire|religion|language|culture|movement|government|ideology|work|life|city|battle|fiction|myths|mythology|god|encyclopedia|state|speeches|countries|centuries|years|people|today-in-history|paths|essays|articles|societies|songs)\/[^/]+$/;
var WELCOME_SRC = '/welcome.js?v=1', TOUR_SRC = '/tour.js?v=2', WELCOME_LIB = null;
// The torchlit wall (Dec 2026; wall.js and wall-data.js, both loaded only where it shows): in the empty margins of a
// page stand real inscriptions and drawings that glow under the pointer's light; a line says what each is and a click
// opens its page. The margins need a mouse and a window of 1000 px or more. The frieze, a band of carvings above the
// footer (div.wall-frieze, its room kept here when the footer is drawn, so nothing moves), is on every page and device;
// without a mouse the files are asked for only as the band nears the screen. Never in Kids mode, under reduced motion
// or Save-Data, or in the high-contrast look. The Display panel's "Torchlit wall" switches it off (localStorage
// epoch-wall 'off'). WALL_SRC's ?v= is stamped by scripts/tools/make-wall.js.
var WALL_SRC = '/wall.js?v=c7a9ca3452', WALL_ASKED = false;
function wallCan() {   // could this page, on this device, show the wall at all?
  var m = window.matchMedia;
  return !!m && !m('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData) && 'ResizeObserver' in window &&
    !/^\/(kids|today-card)$/.test(location.pathname.replace(/\/+$/, ''));
}
function wallWide() { var m = window.matchMedia; return !!m && m('(hover: hover) and (pointer: fine)').matches && document.documentElement.clientWidth >= 1000; }
// the frieze's place above the footer: kept when the footer is drawn, so the page is as long from the start
function wallSlot() { var h = document.documentElement; return wallCan() && !wallOff() && h.getAttribute('data-kids') !== '1' && h.getAttribute('data-skin') !== 'contrast' ? '<div class="wall-frieze" aria-hidden="true"></div>\n' : ''; }
// the header's round buttons: their names show at once under the pointer or the keyboard's focus (CSS [data-tip]),
// in place of the browser's slow title
var NAV_TIPS = { 'nav-search-btn': 'Search', 'nav-surprise-btn': 'Surprise me', 'nav-shelf-btn': 'My shelf', 'nav-kids-btn': 'Kids mode', 'theme-toggle': 'Display' };
function navTips() {
  function tip(e) { var b = e.target.closest && e.target.closest('#site-nav button[id]'); if (!b || !NAV_TIPS[b.id]) return; if (b.title) b.removeAttribute('title'); if (!b.hasAttribute('data-tip')) b.setAttribute('data-tip', NAV_TIPS[b.id]); }
  document.addEventListener('mouseover', tip); document.addEventListener('focusin', tip);
}
function wallOff() { try { return localStorage.getItem('epoch-wall') === 'off'; } catch (e) { return false; } }
function loadWall() {
  var h = document.documentElement;
  if (window.epochWall) { window.epochWall.sync(); return; }
  if (WALL_ASKED || !wallCan() || wallOff() || h.getAttribute('data-kids') === '1' || h.getAttribute('data-skin') === 'contrast') return;
  WALL_ASKED = true; var s = document.createElement('script'); s.src = WALL_SRC; s.onerror = function () { WALL_ASKED = false; }; document.head.appendChild(s);
}
function initWall() {
  function go() {
    if (wallWide()) { (window.requestIdleCallback || function (f) { setTimeout(f, 700); })(loadWall, { timeout: 3000 }); return; }
    var fz = document.querySelector('.wall-frieze'); if (!fz || !('IntersectionObserver' in window)) return;      // by touch: only when the band is near
    var io = new IntersectionObserver(function (en) { if (en.some(function (x) { return x.isIntersecting; })) { io.disconnect(); loadWall(); } }, { rootMargin: '900px 0px' }); io.observe(fz);
  }
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  document.addEventListener('epoch:kids', loadWall); document.addEventListener('epoch:skin', loadWall);
  window.addEventListener('resize', function () { if (!window.epochWall && !WALL_ASKED && wallWide()) loadWall(); });
}
function loadWelcome(cb) {
  if (window.epochWelcome) { cb(window.epochWelcome); return; }
  if (!WELCOME_LIB) WELCOME_LIB = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = WELCOME_SRC; s.onload = ok; s.onerror = function () { WELCOME_LIB = null; no(); }; document.head.appendChild(s); });
  WELCOME_LIB.then(function () { cb(window.epochWelcome); }, function () {});
}
function initWelcome() {
  var html = document.documentElement, p = location.pathname.replace(/\/+$/, '') || '/', today = Math.floor(Date.now() / 864e5);
  function raw(k) { try { return localStorage.getItem(k); } catch (e) { return 'x'; } }
  function val(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-welcome], a[href$="/start#tour"]'); if (!b) return;
    e.preventDefault();
    var lm = document.getElementById('look-menu'), tg = document.getElementById('theme-toggle'); if (lm && !lm.hidden && lm.contains(b) && tg) tg.click();
    var what = b.getAttribute('data-welcome') || 'tour';
    if (what === 'skip' && !window.epochWelcome) {   // skipping needs no more than this: the file is not fetched for it
      try { localStorage.setItem('epoch-welcome', JSON.stringify({ c: 'skip', d: today })); localStorage.setItem('epoch-start-seen', '1'); } catch (e2) {}
      var hb = document.getElementById('home-start-banner'); if (hb) hb.hidden = true;
      gaEvent('welcome_choice', { choice: 'skip' }); return;
    }
    loadWelcome(function (W) { W.go(what, b); });
  });
  if (html.getAttribute('data-kids') === '1') return;   // (the header is drawn later, by initNav: fire() looks for it)
  if (p === '/start' && location.hash === '#tour') { loadWelcome(function (W) { W.tour(); }); return; }
  if (!READING_RE.test(p)) return;
  var seen = val('epoch-seen', []), days = val('epoch-visits', []), w = val('epoch-welcome', null), ask = val('epoch-nl-ask', null);
  seen = Array.isArray(seen) ? seen.length : 0; days = Array.isArray(days) ? days.length : 0;
  var fresh = !raw('epoch-welcome') && !raw('epoch-start-seen') && !raw('epoch-reader-type') && seen <= 3 && days <= 2;
  var letter = !fresh && !raw('epoch-nl') && seen >= 2 && !(w && w.d === today) && !(ask && (ask.n >= 2 || (ask.d && today - ask.d < 14)));
  if (!fresh && !letter) return;
  var done = false, tm = setTimeout(fire, fresh ? 20000 : 40000), part = fresh ? 0.25 : 0.5;
  function onScroll() { var h = document.documentElement.scrollHeight - window.innerHeight; if (h > 200 && window.scrollY / h >= part) fire(); }
  function fire() {
    if (done) return;
    // not over an open panel, and on a phone not on top of the cookie question: it waits its turn
    if (document.hidden || document.querySelector('.site-search:not([hidden]), .shr-back, .tr-root, .wl-back') || (window.innerWidth < 700 && document.getElementById('consent-bar'))) { clearTimeout(tm); tm = setTimeout(fire, 4000); return; }
    done = true; clearTimeout(tm); window.removeEventListener('scroll', onScroll);
    if (html.getAttribute('data-kids') === '1' || !document.getElementById('site-nav')) return;
    loadWelcome(function (W) { if (fresh) W.card(); else W.nlCard(); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initWelcome); else initWelcome();
initWall();
navTips();

function initNav(activePage) {

  // The current page's links carry aria-current="page" (styled gold in shared.css).
  function activeStyle(page) {
    return activePage === page ? ' aria-current="page"' : '';
  }

  // The menu (31 Oct 2026, the user: Explore was too cramped; "themed menus" chosen): Profiles, Encyclopedia and Today
  // in History as links; three menus of headed columns (Maps & Time, Themes, Play), each item [page key, address, name,
  // line]; and More, the Institute's pages. The phone menu has the same groups, folded, the group of the page open.
  // the month pages (/today-in-history/<month>) have no index: the menu and footer link the current month (UTC)
  const MONTH_URL = '/today-in-history/' + ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'][new Date().getUTCMonth()];
  // The menus, by subject (23 Nov 2026): a column never holds more than eight items, so no panel can run off the screen.
  // An item: [page key, address, name, the line under it, 1 = "Start here"]. A new page goes into the subject it belongs to.
  const ADVENT_ON = (d => d.getUTCMonth() === 11 || (d.getUTCMonth() === 0 && d.getUTCDate() <= 6))(new Date());   // the calendar takes the Race's place in its season
  // The front-door round (21 Dec 2026): the bar is Discover and seven menus. Read holds the main reading (it took the
  // bar place of the plain Encyclopedia link); Ideas opens in two columns, Beliefs and Ideas and arts, so religions,
  // languages and movements have a place; About is the Institute. A column never holds more than eight items.
  const MENUS = [
    ['read', 'Read', [
      ['', [['encyclopedia', '/encyclopedia/', 'Encyclopedia', 'People, places, events and ideas, A to Z', 1], ['profiles', '/profiles', 'All Profiles', 'Every profile, by kind, region and age'],
        ['paths', '/paths/', 'Reading Paths', 'Themed routes through history'], ['series', '/research-series', 'Essays', 'The Research Series'],
        ['', '/findings', 'What the Data Shows', 'The register in charts'], ['compare', '/compare', 'Compare Two Profiles', 'Two cultures, states or faiths side by side'],
        ['glossary', '/encyclopedia/glossary', 'Glossary', 'Historical terms explained'], ['new', '/new', 'What&#8217;s New', 'The latest additions']]]]],
    ['people', 'People', [
      ['', [['', '/life/', 'Great Lives', 'Rulers, thinkers and prophets in full', 1], ['people', '/people/', 'People by Century', 'Who lived when'],
        ['dynasties', '/encyclopedia/dynasties', 'Ruling Houses', 'Dynasties and their family trees'], ['', '/culture/', 'Cultures and Peoples', 'From the first farmers to living peoples'],
        ['societies', '/societies/', 'Social Ladders', 'From emperor to enslaved'], ['', '/encyclopedia/quotations', 'Quotations', 'In their own words, with sources'],
        ['speeches', '/speeches/', 'Great Speeches', 'The words that moved history']]]]],
    ['places', 'Places', [
      ['', [['atlas', '/atlas', 'Atlas', 'The world in any year', 1], ['', '/city/', 'Cities', 'Great cities through time'], ['countries', '/countries/', 'Country Histories', 'Each land through time'],
        ['', '/empire/', 'Empires and States', 'The great powers in full'], ['states', '/state/', 'States Register', 'Every state on record'],
        ['journeys', '/journeys', 'Journeys on the Globe', 'Great journeys, stop by stop'], ['worlds', '/worlds/', 'Worlds of History', 'The Franks, the Maya, Korea: each world in one place'],
        ['explorer', '/explorer', 'Power Curves', 'Rise and fall compared']]]]],
    ['events', 'Events', [
      ['', [['today', '/today-in-history/', 'Today in History', 'What happened on this day', 1], ['', '/battle/', 'Battles', 'The field in motion, phase by phase'],
        ['', '/encyclopedia/wars', 'Wars', 'Every war, with its battles and treaties'], ['timeline', '/timeline', 'World Timeline', 'Every state on one line'],
        ['centuries', '/centuries/', 'Centuries', 'One century at a time'], ['years', '/years/', 'Year by Year', 'What happened in any year'],
        ['', MONTH_URL, 'This Month in History', 'Its events, festivals and people'], ['', '/now', 'History Now', 'In the news, coming anniversaries']]]]],
    ['ideas', 'Ideas', [
      ['Beliefs', [['', '/religion/', 'Religions', 'Faiths living and vanished, in full', 1], ['religions', '/religions', 'Faiths Side by Side', 'Every faith in one table'],
        ['faiths', '/faiths', 'Faith Maps', 'How each faith spread, century by century'], ['', '/mythology/', 'Mythology', 'Every tradition, its gods and their family trees'],
        ['', '/god/', 'Gods A to Z', 'Gods, heroes and spirits, each with a page'], ['', '/myths/', 'Myths and Conspiracies', 'True or false? Where famous claims began']]],
      ['Ideas and arts', [['governance', '/governance', 'Forms of Government', 'Who should rule, and how', 1], ['', '/ideology/', 'Ideologies', 'From liberalism to Legalism'],
        ['', '/movement/', 'Movements', 'From the Renaissance to civil rights'], ['', '/language/', 'Languages', 'From Sumerian to Swahili'],
        ['', '/work/', 'Great Works', 'Texts and monuments in full'], ['inventions', '/inventions', 'Inventions Tree', 'What led to what, and who made it first'],
        ['songs', '/songs/', 'Songs in History', 'Hymns, anthems and folk songs handed down'], ['', '/fiction/', 'Fiction and Art', 'Novels, films and paintings beside the real history']]]]],
    ['play', 'Play', [
      ['', [['games', '/games', 'History Games', 'Puzzles, word hunts and the globe', 1], ['quiz', '/quiz', 'History Quiz', 'A new puzzle every day'],
        ['', '/today', 'Today&#8217;s Page', 'The day, its song and its games in one place'], ['flashcards', '/flashcards', 'Flashcards', 'Learn a few cards a day'],
        ['write', '/write', 'Write in Ancient Scripts', 'Cuneiform, hieroglyphs, runes'],
        ADVENT_ON ? ['advent', '/advent', 'Advent Calendar', 'A door of history for each day of December'] : ['race', '/race', 'Rise and Fall Race', 'Empires racing through the years'],
        ['kids', '/kids', 'Kids Corner', 'History for young explorers'], ['passport', '/passport', 'My Passport', 'Your reading, stamps and streaks']]]]],
    ['about', 'About', [
      ['', [['about', '/about', 'About the Institute', 'Who we are and how we work'], ['dataset', '/dataset', 'Open Data', 'The register and the curves to download'],
        ['teachers', '/teachers/', 'Teachers&#8217; Corner', 'Worksheets and classroom ideas'], ['community', '/community', 'Community', 'Readers&#8217; articles and opinions'],
        ['contributors', '/contributors', 'Write for Us', 'Take part in the Institute'], ['prize', '/language-research-prize', 'Language Research Prize', 'A free research competition, 2027'],
        ['support', '/support', 'Support the Institute', 'Keep the Institute free'], ['contact', '/contact', 'Contact', 'Corrections, ideas and questions']]]]]];
  // New tags in the menus (Nov 2026): address -> the day the tag comes off. A release adds a line here.
  const NEW_UNTIL = { '/language-research-prize': '2027-02-22', '/mythology/': '2027-01-15', '/myths/': '2027-01-11', '/fiction/': '2027-01-10', '/worlds/': '2027-01-07', '/inventions': '2026-12-17', '/city/': '2026-12-23', '/battle/': '2026-12-23', '/journeys': '2026-12-23', '/religions': '2026-12-22', '/discover': '2026-12-21', '/past-games': '2026-12-16', '/life/': '2026-12-23', '/work/': '2026-12-23', '/encyclopedia/quotations': '2026-12-12', '/today': '2026-12-12', '/now': '2026-12-10', '/advent': '2026-12-08', '/today-in-history/#birthday': '2026-12-01' };
  // one tag a column at most, the newest (21 Dec 2026: four of eight items said New, so the tag said nothing)
  const isNew = h => NEW_UNTIL[h] && Date.now() < Date.parse(NEW_UNTIL[h]), NEWEST = {}, IN_MENU = {};
  MENUS.forEach(m => m[2].forEach(c => { let best = ''; c[1].forEach(x => { IN_MENU[x[1]] = 1; if (isNew(x[1]) && (!best || NEW_UNTIL[x[1]] > NEW_UNTIL[best])) best = x[1]; }); if (best) NEWEST[best] = 1; }));
  const newTag = h => isNew(h) && (NEWEST[h] || !IN_MENU[h]) ? '<i class="new-tag">New</i>' : '';
  // a tag stays on the line of its title's last word, never alone on a line of its own
  const glue = (t, tags) => { if (!tags) return t; const i = t.lastIndexOf(' '); return t.slice(0, i + 1) + '<em class="nav-glue">' + t.slice(i + 1) + tags + '</em>'; };
  const inMenu = m => m[2].some(c => c[1].some(x => x[0] === activePage));
  const navItem = (x, cls) => `<a href="${x[1]}"${cls ? ` class="${cls}"` : ''}${x[0] ? activeStyle(x[0]) : ''}>${x[2]}${newTag(x[1])}</a>`;
  const surprise = '<a href="#" id="nav-surprise" class="nav-surprise"><b>Surprise me</b><span>A random leap into history</span></a>';
  const HUBS = { people: 1, places: 1, events: 1, ideas: 1, play: 1 };
  const menuFoot = m => HUBS[m[0]] ? `<a class="nav-all" href="/explore/${m[0]}">Everything in ${m[1]} &rarr;</a>` : '<a class="nav-all" href="/research">Explore everything &rarr;</a>';
  const menuHtml = m => `
    <div class="nav-group-wrap" id="nav-${m[0]}-wrap">
      <button class="nav-parent-btn${inMenu(m) ? ' active-group' : ''}" id="nav-${m[0]}-btn" aria-haspopup="true" aria-expanded="false">${m[1]} ▾</button>
      <div class="nav-group-menu nav-mega" id="nav-${m[0]}-menu">
        ${m[2].map((c, ci) => `<div class="nav-col">${c[0] ? `<span class="nav-col-h">${c[0]}</span>` : ''}${c[1].map(x => `<a href="${x[1]}"${activeStyle(x[0])}><b>${glue(x[2], newTag(x[1]))}${x[4] ? '<i class="start-tag">Start here</i>' : ''}</b><span>${x[3]}</span></a>`).join('')}${m[0] === 'play' ? surprise : ''}${ci ? '' : menuFoot(m)}</div>`).join('\n        ')}
      </div>
    </div>`;
  const ddHead = t => t ? `<span class="nav-dd-h">${t}</span>` : '';
  const ddSec = (label, open, links) => `<details class="nav-dd-sec"${open ? ' open' : ''}><summary class="nav-dd-sum">${label}</summary><div class="nav-dd-list">${links}</div></details>`;

  const navHtml = `
<a class="skip-link" href="#main">Skip to content</a>
<nav class="site-nav" id="site-nav" aria-label="Main">
  <a href="/" class="nav-logo">
    <span class="nav-logo-text">THE EPOCH INSTITUTE</span>
  </a>
  <div class="nav-links">
    <a href="/discover" class="nav-link"${activeStyle('discover')}>Discover${newTag('/discover')}</a>
${MENUS.map(menuHtml).join('')}
  </div>
  <div class="nav-toggles">
    <button class="nav-search-btn" id="nav-search-btn" aria-label="Search the site" title="Search (/)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg><span class="nav-search-lbl" aria-hidden="true">Search<span class="nav-search-more"> people, places, events</span></span><kbd class="nav-search-key" aria-hidden="true">/</kbd></button>
    <button type="button" class="nav-search-btn" id="nav-surprise-btn" data-surprise aria-label="Surprise me: a random page of history" title="Surprise me"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><circle cx="8.5" cy="8.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.4" fill="currentColor" stroke="none"/></svg></button>
    <button class="nav-toggle-btn" id="theme-toggle">&#x2600;</button>
    <button class="nav-hamburger" id="nav-hamburger" aria-label="Menu" aria-expanded="false" aria-controls="nav-dropdown">&#x2630;</button>
  </div>
  <div id="nav-dropdown" class="nav-dropdown">
    <div class="nav-dd-display" role="group" aria-label="Display"><button type="button" class="nav-dd-btn" id="nav-dd-theme"></button><button type="button" class="nav-dd-btn" id="nav-dd-kids"></button></div>
    ${[['discover', '/discover', 'Discover'], ['encyclopedia', '/encyclopedia/', 'Encyclopedia'], ['today', '/today-in-history/', 'Today in History']].map(x => navItem(x, 'nav-dropdown-link')).join('\n    ')}
    ${MENUS.map(m => ddSec(m[1], inMenu(m), m[2].map(c => ddHead(c[0]) + c[1].map(x => navItem(x, 'nav-dropdown-link nav-dd-sub')).join('')).join('') +
      (m[0] === 'play' ? '<a href="#" class="nav-dropdown-link nav-dd-sub" data-surprise>Surprise me</a>' : ''))).join('\n    ')}
  </div>
</nav>`;

  // every page but the contact page itself invites corrections, with its own address filled in
  const fixHtml = location.pathname === '/contact' ? '' :
    `<p class="footer-fix">Spotted a mistake on this page? <a href="/contact?topic=correction&amp;page=${encodeURIComponent(location.pathname)}">Suggest a correction &rarr;</a></p>`;

  // the footer follows the menus: a column for each subject, then what to read and the Institute; pages that are in no
  // menu (the games' week and archive, the birthday picker, article submissions) stand at the foot of their column
  const FOOT_MORE = { places: [['/connections', 'Connections']], events: [['/today-in-history/#birthday', 'Your Birthday in History']], play: [['/race', 'Rise and Fall Race'], ['/advent', 'Advent Calendar'], ['/weekly', 'My Week of Games'], ['/past-games', 'Past Games']],
    read: [['/start', 'Find Your Way In'], ['/research', 'Explore Everything']], about: [['/community#submit', 'Submit an Article'], ['/start#tour', 'Take the Tour']] };
  const footCol = (title, links, key) => { const seen = {}; return `<div class="footer-col"><span class="footer-col-title">${title}</span>${links.concat(FOOT_MORE[key] || []).filter(x => x[0].charAt(0) !== '/' || x[0].charAt(1) !== '#').filter(x => seen[x[0]] ? 0 : (seen[x[0]] = 1))
    .map(x => `<a class="footer-link" href="${x[0]}"${x[0] === '/support' ? ' data-ga="support_click" data-ga-src="footer"' : ''}>${x[1]}</a>`).join('')}</div>`; };
  const footOf = m => m[2].map(c => footCol(c[0] || m[1], (m[0] === 'read' ? [['/discover', 'Discover']] : []).concat(c[1].map(x => [x[1], x[2]])), c[0] ? c[0] : m[0])).join('\n      ');
  const footCols = MENUS.filter(m => m[0] !== 'read' && m[0] !== 'about').concat(MENUS.filter(m => m[0] === 'read' || m[0] === 'about')).map(footOf).join('\n      ');

  // "Picture credits": the credits page of this page's own picture on an entry or state page (6 Dec 2026), else the index
  const creditsHref = () => { try { const m = location.pathname.match(/^\/(encyclopedia|state)\/([a-z0-9][^\/]*)$/);
    if (m && document.querySelector(m[1] === 'state' ? '.st-fig' : '.enc-fig')) { const c = m[2].charAt(0); return '/credits/' + (c >= 'a' && c <= 'z' ? c : 'other') + '#' + (m[1] === 'state' ? 's-' : 'e-') + m[2]; } } catch (e) {}
    return '/credits/'; };

  const footerHtml = `
${wallSlot()}<footer id="site-footer">
  ${fixHtml}
  <div class="footer-inner">
    <div class="footer-links">
      ${footCols}
    </div>
    <div class="footer-base">
      <div class="footer-brand">
        <span class="footer-logo">THE EPOCH INSTITUTE</span>
        <span class="footer-brand-tag" data-i18n="brand_tag">Historical &amp; Societal Research</span>
        <div class="footer-social">
          <a class="footer-social-link" href="https://www.facebook.com/the.epoch.institute" target="_blank" rel="noopener" aria-label="The Epoch Institute on Facebook">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="#1877F2"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
            <span class="footer-social-text">The Epoch Institute</span>
          </a>
          <a class="footer-social-link" href="https://www.instagram.com/the.epoch.institute/" target="_blank" rel="noopener" aria-label="@the.epoch.institute on Instagram">
            <svg width="22" height="22" viewBox="0 0 24 24"><defs><radialGradient id="ig-grad" cx="30%" cy="107%" r="150%"><stop offset="0%" stop-color="#fdf497"/><stop offset="45%" stop-color="#fd5949"/><stop offset="60%" stop-color="#d6249f"/><stop offset="90%" stop-color="#285AEB"/></radialGradient></defs><path fill="url(#ig-grad)" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
            <span class="footer-social-text">@the.epoch.institute</span>
          </a>
          <a class="footer-social-link footer-discord" href="https://discord.gg/MgM4wdTawP" target="_blank" rel="noopener" data-ga="discord_click" data-ga-src="footer" aria-label="The Epoch Institute on Discord (opens Discord)">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="#5865F2" aria-hidden="true"><path d="M20.32 4.37A19.8 19.8 0 0 0 15.45 2.86a13.8 13.8 0 0 0-.62 1.28 18.4 18.4 0 0 0-5.66 0 13.6 13.6 0 0 0-.63-1.28 19.7 19.7 0 0 0-4.88 1.51C.57 9.02-.27 13.56.15 18.03a19.9 19.9 0 0 0 6 3.03c.48-.66.91-1.36 1.28-2.09a12.9 12.9 0 0 1-2.02-.97c.17-.12.34-.25.5-.38a14.2 14.2 0 0 0 12.18 0c.16.13.33.26.5.38-.64.38-1.32.71-2.02.97.37.73.8 1.43 1.28 2.09a19.8 19.8 0 0 0 6-3.03c.5-5.18-.84-9.68-3.53-13.66zM8.02 15.3c-1.18 0-2.15-1.08-2.15-2.42s.95-2.42 2.15-2.42c1.2 0 2.17 1.09 2.15 2.42 0 1.34-.95 2.42-2.15 2.42zm7.96 0c-1.18 0-2.15-1.08-2.15-2.42s.95-2.42 2.15-2.42c1.2 0 2.17 1.09 2.15 2.42 0 1.34-.95 2.42-2.15 2.42z"/></svg>
            <span class="footer-social-text">Discord</span>
          </a>
          <a class="footer-social-link" href="https://x.com/Epoch_Institute" target="_blank" rel="noopener" aria-label="@Epoch_Institute on X (Twitter)">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
            <span class="footer-social-text">@Epoch_Institute</span>
          </a>
        </div>
      </div>
      <div class="footer-newsletter">
        <span class="footer-nl-label">Newsletter</span>
        <form class="footer-nl-form" id="footer-nl-form">
          <input type="email" id="footer-nl-email" placeholder="your@email.com" required aria-label="Email for newsletter">
          <button type="submit">→</button>
        </form>
        <p id="footer-nl-msg" style="display:none; font-size:11px; color:var(--success); margin-top:6px; font-family:'Crimson Pro',serif;"></p>
        <a class="footer-link footer-feed" href="/feeds/today.xml" type="application/rss+xml">Today in History by RSS</a>
      </div>
    </div>
  </div>
  <div class="footer-bottom">
    <span data-i18n="footer_copy">© ${new Date().getFullYear()} The Epoch Institute</span>
    <span class="footer-legal"><a href="/method">How we work</a> · <a href="/corrections">Corrections</a> · <a href="${creditsHref()}">Picture credits</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms and licences</a> · <button type="button" class="footer-cookies" data-consent-open>Cookie settings</button></span>
    <button type="button" class="footer-quote-btn" id="footer-quote-btn" aria-expanded="false" aria-label="A word from the past" title="A word from the past">✦</button>
  </div>
  <p class="footer-quote" id="footer-quote" hidden></p>
</footer>`;

  const searchHtml = `
<div id="site-search" class="site-search" role="dialog" aria-modal="true" aria-label="Search" hidden>
  <div class="site-search-box">
    <div class="site-search-row">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>
      <input type="search" id="site-search-input" placeholder="Search empires, people, events, places…" autocomplete="off" aria-controls="site-search-results" aria-label="Search">
      <button type="button" class="site-search-close" id="site-search-close" aria-label="Close search">Esc</button>
    </div>
    <ul id="site-search-results" class="site-search-results" role="listbox"></ul>
    <p class="site-search-hint" id="site-search-hint">Profiles and the full encyclopedia.</p>
  </div>
</div>`;

  // Inject nav, footer, search
  document.body.insertAdjacentHTML('afterbegin', navHtml);
  document.body.insertAdjacentHTML('beforeend', footerHtml + searchHtml);

  // ── More in this subject (front-door round, 21 Dec 2026): the index page of a section ends with the other pages of its
  // menu column, each with its line, so a long list is not a dead end. Only on a page that is a menu item's own address;
  // not on the tools, the home page or the Institute's pages. Put in with the footer, before the first paint of the foot. ──
  (function () {
    const here = location.pathname.replace(/\/index$/, '/'), main = document.querySelector('main');
    if (!main || main.hasAttribute('data-no-more') || /^\/(games|quiz|atlas|timeline|write|flashcards|race|advent|inventions|explorer|governance|journeys|faiths|compare|kids|passport|today|new|findings)?$/.test(here)) return;
    let hit = null; MENUS.forEach(m => { if (m[0] !== 'about') m[2].forEach(c => c[1].forEach(x => { if (x[1] === here) hit = [m, c]; })); });
    if (!hit) return;
    const m = hit[0], c = hit[1], name = c[0] || m[1], others = c[1].filter(x => x[1] !== here && x[1].charAt(0) === '/' && x[1].charAt(1) !== '#');
    main.insertAdjacentHTML('beforeend', `<nav class="more-in" aria-label="More in ${name}"><p class="more-in-h">More in ${name}</p><ul>${others.map(x => `<li><a href="${x[1]}"><b>${x[2]}</b><span>${x[3]}</span></a></li>`).join('')}</ul>${HUBS[m[0]] ? `<a class="more-in-all" href="/explore/${m[0]}">Everything in ${m[1]} &rarr;</a>` : '<a class="more-in-all" href="/research">Explore everything &rarr;</a>'}</nav>`);
  })();
  initSiteSearch();
  initEncPreviews();
  initCharts();
  // a link pointed at with a mouse for a moment is fetched before the click, in browsers that take speculation rules
  // (Chrome, Edge; the others ignore it): same-site pages only, never the contact form, feeds or data files. Not on
  // touch screens: matching the rules against every link cost a phone up to 200 ms on long lists (the glossary),
  // and without hover they help only at the tap itself.
  if (window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules') && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var spec = document.createElement('script'); spec.type = 'speculationrules';
    spec.textContent = JSON.stringify({ prefetch: [{ source: 'document', eagerness: 'moderate', where: { and: [{ href_matches: '/*' },
      { not: { href_matches: '/contact*' } }, { not: { href_matches: '/feeds/*' } }, { not: { href_matches: '/*.csv' } }, { not: { href_matches: '/*.json' } }, { not: { href_matches: '/*.xml' } }] } }] });
    document.head.appendChild(spec);
  }
  // any [data-share-text] button shares its line (a speech's key passage), with its poster (data-share-img), which
  // is fetched as soon as the button is pointed at or touched
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-share-text]');
    var img = b && b.getAttribute('data-share-img');
    if (b) sharePoster({ text: b.getAttribute('data-share-text'), url: b.getAttribute('data-share-url'), image: img, title: b.getAttribute('data-share-title'), heading: b.getAttribute('data-share-heading'), file: b.getAttribute('data-share-file') || (img ? img.split('/').pop() : null), btn: b });
  });
  ['pointerdown', 'mouseover', 'focusin'].forEach(function (t) {
    document.addEventListener(t, function (e) { var b = e.target.closest && e.target.closest('[data-share-img]'); if (b) warmPoster(b.getAttribute('data-share-img')); }, { passive: true });
  });
  // a page with a poster of its own (a profile, a day, a country, a century, a reading path) gets a Share button that
  // sends the poster with the page's name and address
  (function () {
    var m = document.querySelector('meta[property="og:image"]'), src = m && m.getAttribute('content') || '';
    if (!/\/images\/og\/(?!default\.)[^/]+\.jpg$/.test(src)) return;
    var host = document.querySelector('.empire-page .info-share-row') || document.querySelector('.day-page .ref-head, .cty-head, .cen-head, .path-head');
    if (!host || host.querySelector('.page-share')) return;
    var t = document.querySelector('meta[property="og:title"]'), c = document.querySelector('link[rel="canonical"]');
    var name = ((t && t.getAttribute('content')) || document.title).replace(/\s+—\s+The Epoch Institute$/, '');
    var b = document.createElement('button');
    b.type = 'button'; b.className = host.classList.contains('info-share-row') ? 'info-share-btn page-share' : 'sp-share page-share';
    b.textContent = 'Share'; b.setAttribute('data-share-text', name); b.setAttribute('data-share-title', name); b.setAttribute('data-share-heading', 'Share this page');
    b.setAttribute('data-share-img', src.replace(/^https:\/\/the-epoch-institute\.org/, ''));
    if (c) b.setAttribute('data-share-url', c.getAttribute('href'));
    if (host.classList.contains('info-share-row')) host.insertBefore(b, host.children[1] || null);
    else { var row = document.createElement('p'); row.className = 'page-share-row'; row.appendChild(b); host.appendChild(row); }
  })();
  // the one-line newsletter forms (newsletterPrompt)
  document.addEventListener('submit', function (e) {
    var f = e.target.closest && e.target.closest('form[data-nl]'); if (!f) return;
    e.preventDefault();
    var inp = f.querySelector('input'), msg = f.querySelector('.gm-nl-msg'), b = f.querySelector('button'), email = inp.value.trim();
    if (!isValidEmail(email)) { msg.textContent = 'Please check the address.'; inp.focus(); return; }
    b.disabled = true; msg.textContent = 'Signing you up…';
    subscribeNewsletter(email, f.getAttribute('data-nl') || 'prompt').then(function () {
      try { localStorage.setItem('epoch-nl', '1'); } catch (e2) {}
      f.innerHTML = '<p class="gm-nl-ok">You are on the list: see you next week.</p>';
    }).catch(function () { b.disabled = false; msg.textContent = 'That did not go through. Please try again.'; });
  });

  // ── Theme toggle (on phones it lives in the menu's Display row: the bar has room for search, shelf and menu only) ──
  (function() {
    // Since Nov 2026 the header's button opens the Display panel: Light / Dark, and the look (html[data-skin], the
    // "Looks" block of shared.css): Seasonal (nothing stored: winter from 1 December to 6 January, UTC, as the head
    // snippet decides before first paint), Classic, Winter, Illuminated, Marble and Bronze, High contrast
    // (localStorage epoch-skin), and the winter look's snow (epoch-snow 'off'). window.epochLook for tests.
    const html = document.documentElement;
    const btn = document.getElementById('theme-toggle'), dd = document.getElementById('nav-dd-theme');
    const LOOKS = [['', 'Seasonal', 'Winter from 1 December to 6 January, New Year from 31 December to 2 January', 'auto'], ['classic', 'Classic', 'Night and parchment', 'classic'],
      ['winter', 'Winter', 'Midnight blue and frost', 'winter'], ['illuminated', 'Illuminated', 'Lapis, vellum and red ink', 'illuminated'],
      ['marble', 'Marble and Bronze', 'Stone, bronze and verdigris', 'marble'], ['contrast', 'High contrast', 'Pure black and white', 'contrast']];
    function stored() { var s = ''; try { s = localStorage.getItem('epoch-skin') || ''; } catch (e) {} return LOOKS.some(function (l) { return l[0] === s; }) ? s : ''; }
    // New Year by the reader's own clock (their midnight), winter by UTC, as the head snippet decides
    function seasonal() { var d = new Date(), m = d.getUTCMonth(), lm = d.getMonth(), ld = d.getDate(); if ((lm === 11 && ld === 31) || (lm === 0 && ld < 3)) return 'newyear'; return m === 11 || (m === 0 && d.getUTCDate() < 7) ? 'winter' : ''; }
    function active() { var s = stored() || seasonal(); return s === 'classic' ? '' : s; }
    function isDark() { return html.getAttribute('data-theme') !== 'light'; }
    // after the page's first paint: reading layout before it forces the whole page to be laid out there and then
    function afterPaint(f) { requestAnimationFrame(function () { setTimeout(f, 0); }); }
    function chrome() {   // the browser chrome's colour follows the page (the metas' media rules knew only the system theme)
      var bg = getComputedStyle(html).getPropertyValue('--bg').trim() || (isDark() ? '#0b0c10' : '#f4efe4');
      document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.setAttribute('content', bg); m.removeAttribute('media'); });
    }
    function applySkin() {
      var s = active();
      if (s) html.setAttribute('data-skin', s); else html.removeAttribute('data-skin');
      // canvases (atlas, globes, timeline, faith maps) repaint on a data-theme change: tell them the colours moved
      html.setAttribute('data-theme', isDark() ? 'dark' : 'light');
      chrome(); snow(); fireworks(); paint();
      document.dispatchEvent(new CustomEvent('epoch:skin', { detail: { skin: s } }));
    }
    function setTheme(dark) {
      html.setAttribute('data-theme', dark ? 'dark' : 'light');
      try { localStorage.setItem('epoch-theme', dark ? 'dark' : 'light'); } catch (e) {}
      chrome(); snow(); fireworks(); paint();
    }
    function setSkin(s) { try { if (s) localStorage.setItem('epoch-skin', s); else localStorage.removeItem('epoch-skin'); } catch (e) {} applySkin(); }

    // snow for the winter look: a few slow flakes on one fixed canvas; never under reduced motion or Save-Data, in a
    // hidden tab, in print (CSS), or once switched off in the panel
    var SN = null;
    function snowWanted() {
      var off = false; try { off = localStorage.getItem('epoch-snow') === 'off'; } catch (e) {}
      return html.getAttribute('data-skin') === 'winter' && !off && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) &&
        !(navigator.connection && navigator.connection.saveData);
    }
    function snow() {
      if (!snowWanted()) { if (SN) { cancelAnimationFrame(SN.raf); SN.cv.remove(); window.removeEventListener('resize', SN.size); SN = null; } return; }
      if (SN) { SN.col = isDark() ? '236,244,250' : '110,140,165'; return; }
      var cv = document.createElement('canvas'); cv.className = 'snow-canvas'; cv.setAttribute('aria-hidden', 'true');
      var c = cv.getContext && cv.getContext('2d'); if (!c) return;
      document.body.appendChild(cv);
      var S = SN = { cv: cv, raf: 0, col: isDark() ? '236,244,250' : '110,140,165', flakes: [], w: 0, h: 0, last: 0 };
      S.size = function () {
        var r = Math.min(window.devicePixelRatio || 1, 1.5); S.w = window.innerWidth; S.h = window.innerHeight;
        cv.width = Math.round(S.w * r); cv.height = Math.round(S.h * r); c.setTransform(r, 0, 0, r, 0, 0);
        var n = Math.max(14, Math.min(46, Math.round(S.w * S.h / 30000)));
        while (S.flakes.length < n) S.flakes.push({ x: Math.random() * S.w, y: Math.random() * S.h, r: 1.5 + Math.random() * 2.1, v: 12 + Math.random() * 22, p: Math.random() * 6.3, a: 0.16 + Math.random() * 0.3 });   // large and faint: a small bright flake over text reads as a full stop
        S.flakes.length = n;
      };
      S.size(); window.addEventListener('resize', S.size);
      (function tick(t) {
        if (SN !== S) return;
        S.raf = requestAnimationFrame(tick);
        if (document.hidden || t - S.last < 33) return;   // about 30 frames a second
        var dt = Math.min(0.1, (t - S.last) / 1000 || 0.033); S.last = t;
        c.clearRect(0, 0, S.w, S.h);
        for (var i = 0; i < S.flakes.length; i++) {
          var f = S.flakes[i]; f.y += f.v * dt; f.p += dt * 0.9; f.x += Math.sin(f.p) * 9 * dt;
          if (f.y > S.h + 4) { f.y = -4; f.x = Math.random() * S.w; }
          c.beginPath(); c.arc(f.x, f.y, f.r, 0, 6.2832); c.fillStyle = 'rgba(' + S.col + ',' + f.a + ')'; c.fill();
        }
      })(0);
    }

    // fireworks for the New Year look: now and then a burst of sparks high on the page, faint enough to read through,
    // on one fixed canvas like the snow; never under reduced motion or Save-Data, in a hidden tab, in print (CSS), or
    // once switched off in the panel (epoch-fireworks 'off')
    var FW = null;
    function fireworksWanted() {
      var off = false; try { off = localStorage.getItem('epoch-fireworks') === 'off'; } catch (e) {}
      return html.getAttribute('data-skin') === 'newyear' && !off && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) &&
        !(navigator.connection && navigator.connection.saveData);
    }
    function fireworks() {
      if (!fireworksWanted()) { if (FW) { cancelAnimationFrame(FW.raf); FW.cv.remove(); window.removeEventListener('resize', FW.size); FW = null; } return; }
      var cols = isDark() ? ['245,220,160', '227,193,108', '255,255,255', '206,196,255', '255,186,150'] : ['176,128,24', '200,150,40', '150,110,190', '200,100,80'];
      if (FW) { FW.cols = cols; FW.alpha = isDark() ? 0.75 : 0.55; return; }
      var cv = document.createElement('canvas'); cv.className = 'fw-canvas'; cv.setAttribute('aria-hidden', 'true');
      var c = cv.getContext && cv.getContext('2d'); if (!c) return;
      document.body.appendChild(cv);
      var F = FW = { cv: cv, raf: 0, cols: cols, alpha: isDark() ? 0.75 : 0.55, sparks: [], rockets: [], w: 0, h: 0, last: 0, next: 900 };
      F.size = function () {
        var r = Math.min(window.devicePixelRatio || 1, 1.5); F.w = window.innerWidth; F.h = window.innerHeight;
        cv.width = Math.round(F.w * r); cv.height = Math.round(F.h * r); c.setTransform(r, 0, 0, r, 0, 0);
      };
      F.size(); window.addEventListener('resize', F.size);
      function launch() {   // a rocket rises from below the fold's middle to a point in the upper part of the window
        var x = F.w * (0.12 + Math.random() * 0.76), ty = F.h * (0.12 + Math.random() * 0.28);
        F.rockets.push({ x: x, y: F.h * 0.62, ty: ty, v: 380 + Math.random() * 120, col: F.cols[Math.floor(Math.random() * F.cols.length)] });
      }
      function burst(r) {
        var n = 56 + Math.floor(Math.random() * 30), sp = 120 + Math.random() * 90, two = Math.random() < 0.4 ? F.cols[Math.floor(Math.random() * F.cols.length)] : r.col;
        for (var i = 0; i < n; i++) {
          var a = i / n * 6.2832 + Math.random() * 0.1, v = sp * (0.55 + Math.random() * 0.5);
          F.sparks.push({ x: r.x, y: r.y, px: r.x, py: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, fade: 0.45 + Math.random() * 0.3, col: i % 3 ? r.col : two });
        }
      }
      (function tick(t) {
        if (FW !== F) return;
        F.raf = requestAnimationFrame(tick);
        if (document.hidden || t - F.last < 33) return;   // about 30 frames a second
        var dt = Math.min(0.1, (t - F.last) / 1000 || 0.033); F.last = t;
        F.next -= dt * 1000;
        if (F.next <= 0) { launch(); if (Math.random() < 0.3) setTimeout(launch, 260); F.next = 2600 + Math.random() * 3400; }
        c.clearRect(0, 0, F.w, F.h);
        c.lineCap = 'round';
        for (var i = F.rockets.length - 1; i >= 0; i--) {
          var r = F.rockets[i]; r.y -= r.v * dt; r.v *= 0.985;
          c.beginPath(); c.moveTo(r.x, r.y + 14); c.lineTo(r.x, r.y); c.strokeStyle = 'rgba(' + r.col + ',' + (F.alpha * 0.45) + ')'; c.lineWidth = 1.6; c.stroke();
          if (r.y <= r.ty) { burst(r); F.rockets.splice(i, 1); }
        }
        for (var j = F.sparks.length - 1; j >= 0; j--) {
          var p = F.sparks[j]; p.px = p.x; p.py = p.y;
          p.vx *= 0.975; p.vy = p.vy * 0.975 + 46 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * p.fade;
          if (p.life <= 0) { F.sparks.splice(j, 1); continue; }
          c.beginPath(); c.moveTo(p.px, p.py); c.lineTo(p.x, p.y); c.strokeStyle = 'rgba(' + p.col + ',' + (F.alpha * p.life * p.life) + ')'; c.lineWidth = 1.8; c.stroke();
        }
      })(0);
    }

    // the panel
    var tog = document.querySelector('.nav-toggles');
    var panel = document.createElement('div'); panel.className = 'shelf-menu look-menu'; panel.id = 'look-menu'; panel.hidden = true;
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Display');
    panel.innerHTML = '<p class="look-h">Brightness</p><div class="look-seg" role="group" aria-label="Brightness">' +
      '<button type="button" data-th="light">☀ Light</button><button type="button" data-th="dark">🌙 Dark</button></div>' +
      '<p class="look-h" id="look-h2">Look</p><div role="radiogroup" aria-labelledby="look-h2">' + LOOKS.map(function (l) {
        return '<button type="button" class="look-opt" role="radio" data-skin="' + l[0] + '"><span class="look-sw look-sw-' + l[3] + '" aria-hidden="true"></span><span>' + l[1] + '<small>' + l[2] + '</small></span></button>';
      }).join('') + '</div><label class="look-snow"><input type="checkbox" id="look-snow"> Falling snow</label>' +
      '<label class="look-snow look-fw"><input type="checkbox" id="look-fw"> Fireworks</label>' +
      '<label class="look-snow look-wall"><input type="checkbox" id="look-wall"> Torchlit wall <small>carvings beside and below the page that glow under a light</small></label>' +
      '<p class="look-note" id="look-kids">Kids mode has its own colours: the look shows again when it is switched off.</p>' +
      '<p class="look-you" id="look-you"><button type="button" data-welcome="prefs">What you like</button><button type="button" data-welcome="tour">Take the tour</button></p>';
    tog.appendChild(panel);
    function paint() {
      var dark = isDark(), s = stored(), kids = html.getAttribute('data-kids') === '1';
      btn.textContent = dark ? '🌙' : '☀';
      btn.title = 'Display: light or dark, and the look'; btn.setAttribute('aria-label', 'Display: light or dark, and the look');
      dd.textContent = dark ? '☀ Light theme' : '🌙 Dark theme';
      panel.querySelectorAll('[data-th]').forEach(function (b) { b.setAttribute('aria-pressed', String((b.getAttribute('data-th') === 'dark') === dark)); });
      panel.querySelectorAll('[data-skin]').forEach(function (b) { b.setAttribute('aria-checked', String(b.getAttribute('data-skin') === s)); });
      var off = false; try { off = localStorage.getItem('epoch-snow') === 'off'; } catch (e) {}
      panel.querySelector('.look-snow').hidden = html.getAttribute('data-skin') !== 'winter';
      document.getElementById('look-snow').checked = !off;
      var fwOff = false; try { fwOff = localStorage.getItem('epoch-fireworks') === 'off'; } catch (e) {}
      panel.querySelector('.look-fw').hidden = html.getAttribute('data-skin') !== 'newyear';
      document.getElementById('look-fw').checked = !fwOff;
      panel.querySelector('.look-wall').hidden = kids || !wallCan() || html.getAttribute('data-skin') === 'contrast';
      document.getElementById('look-wall').checked = !wallOff();
      document.getElementById('look-kids').hidden = !kids;
      document.getElementById('look-you').hidden = kids;
    }
    function open(on) {
      panel.hidden = !on; btn.setAttribute('aria-expanded', String(on));
      if (on) { var sh = document.getElementById('shelf-menu'), sb = document.getElementById('nav-shelf-btn'); if (sh && !sh.hidden) { sh.hidden = true; if (sb) sb.setAttribute('aria-expanded', 'false'); } paint(); }
    }
    btn.setAttribute('aria-haspopup', 'true'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'look-menu');
    btn.addEventListener('click', function (e) { e.stopPropagation(); open(panel.hidden); });
    panel.addEventListener('click', function (e) {
      e.stopPropagation();
      var b = e.target.closest && e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-th')) setTheme(b.getAttribute('data-th') === 'dark');
      else if (b.hasAttribute('data-skin')) setSkin(b.getAttribute('data-skin'));
      // the panel keeps its clicks to itself, so the welcome's two buttons are answered here
      else if (b.hasAttribute('data-welcome')) { open(false); loadWelcome(function (W) { W.go(b.getAttribute('data-welcome'), btn); }); }
    });
    document.getElementById('look-snow').addEventListener('change', function () {
      try { if (this.checked) localStorage.removeItem('epoch-snow'); else localStorage.setItem('epoch-snow', 'off'); } catch (e) {}
      snow();
    });
    document.getElementById('look-fw').addEventListener('change', function () {
      try { if (this.checked) localStorage.removeItem('epoch-fireworks'); else localStorage.setItem('epoch-fireworks', 'off'); } catch (e) {}
      fireworks();
    });
    document.getElementById('look-wall').addEventListener('change', function () {
      try { if (this.checked) localStorage.removeItem('epoch-wall'); else localStorage.setItem('epoch-wall', 'off'); } catch (e) {}
      var fz = document.querySelector('.wall-frieze'), ft = document.getElementById('site-footer');
      if (this.checked && !fz && ft) ft.insertAdjacentHTML('beforebegin', wallSlot());
      loadWall();
      if (!this.checked && fz) fz.remove();
    });
    document.addEventListener('click', function () { if (!panel.hidden) open(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { open(false); btn.focus(); } });
    document.addEventListener('epoch:kids', function () { paint(); chrome(); });
    // the phone menu's Display row: its first button still switches light and dark; "Look" opens the panel
    dd.addEventListener('click', function () { setTheme(!isDark()); });
    var row = dd.parentNode, lk = document.createElement('button');
    lk.type = 'button'; lk.className = 'nav-dd-btn'; lk.id = 'nav-dd-look'; lk.textContent = '◐ Look';
    row.appendChild(lk);
    lk.addEventListener('click', function (e) {
      e.stopPropagation();
      var hb = document.getElementById('nav-hamburger'); if (hb && hb.getAttribute('aria-expanded') === 'true') hb.click();
      open(true); var f = panel.querySelector('[aria-checked="true"]'); if (f) f.focus();
    });
    window.epochLook = { looks: LOOKS.map(function (l) { return l[0]; }), stored: stored, active: active, set: setSkin, theme: setTheme, snow: function () { return !!SN; }, fireworks: function () { return !!FW; } };
    // a page kept from before the looks (the service worker's copy) has no data-skin yet
    if ((html.getAttribute('data-skin') || '') !== active()) applySkin(); else { paint(); afterPaint(function () { chrome(); snow(); fireworks(); }); }
  })();

  // ── My shelf: pages saved for later and recently viewed (kept in this browser only) ──
  (function () {
    function sGet(k, cap) { try { var v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v.slice(0, cap) : []; } catch (e) { return []; } }
    function sSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    // the reading pages that can be saved and are recorded as recently viewed
    var KINDS = [[/^\/empire\/[a-z0-9-]+$/, 'profile'], [/^\/encyclopedia\/[a-z0-9-]+$/, 'entry'], [/^\/state\/[a-z0-9.-]+$/, 'state'],
      [/^\/countries\/[a-z-]+$/, 'country history'], [/^\/centuries\/[a-z0-9-]+$/, 'century'], [/^\/today-in-history\/[a-z]+-\d+$/, 'day'], [/^\/paths\/[a-z0-9-]+$/, 'reading path'],
      [/^\/years\/[a-z0-9-]+$/, 'year'], [/^\/people\/[a-z0-9-]+$/, 'people'], [/^\/speeches\/[a-z0-9-]+$/, 'speech'], [/^\/essays\/[a-z0-9-]+$/, 'essay'],
      [/^\/(religion|language|culture|movement|government|ideology|work|life|city|battle|fiction|myths|mythology|god)\/[a-z0-9-]+$/, 'profile'], [/^\/articles\/[a-z0-9-]+$/, 'article'], [/^\/societies\/[a-z0-9-]+$/, 'social ladder'], [/^\/songs\/[a-z0-9-]+$/, 'song']];
    var kind = null;
    if (!/^\/encyclopedia\/(browse|conflicts)\//.test(location.pathname) && location.pathname !== '/encyclopedia/glossary')
      KINDS.some(function (k) { if (k[0].test(location.pathname)) { kind = k[1]; return true; } return false; });
    var h1 = document.querySelector('h1');
    var here = kind && h1 && h1.textContent.trim() ? { u: location.pathname, n: h1.textContent.trim().slice(0, 90), t: kind } : null;
    if (here) {
      var rec = sGet('epoch-recent', 20).filter(function (r) { return r && r.u !== here.u; });
      rec.unshift(here); sSet('epoch-recent', rec.slice(0, 10));
    }
    var tog = document.querySelector('.nav-toggles');
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'nav-search-btn'; btn.id = 'nav-shelf-btn';
    btn.title = 'My shelf (saved pages)'; btn.setAttribute('aria-label', 'My shelf'); btn.setAttribute('aria-haspopup', 'true'); btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';
    var panel = document.createElement('div'); panel.className = 'shelf-menu'; panel.id = 'shelf-menu'; panel.hidden = true;
    tog.insertBefore(btn, document.getElementById('theme-toggle'));
    tog.appendChild(panel);
    function renderShelf() {
      var shelf = sGet('epoch-shelf', 100), rec2 = sGet('epoch-recent', 10);
      var saved = !!(here && shelf.some(function (r) { return r && r.u === here.u; }));
      var row = function (r) { return '<a href="' + escHtml(r.u) + '"><span class="shelf-n">' + escHtml(r.n) + '</span><span class="shelf-t">' + escHtml(r.t) + '</span></a>'; };
      panel.innerHTML =
        (here ? '<button type="button" class="shelf-save' + (saved ? ' is-saved' : '') + '" id="shelf-save">' + (saved ? '✓ Saved — tap to remove' : '☆ Save this page') + '</button>' : '') +
        '<p class="shelf-head">Saved' + (shelf.length ? ' · ' + shelf.length : '') + '</p>' +
        (shelf.length ? shelf.map(row).join('') : '<p class="shelf-empty">Nothing saved yet. Open a profile or an entry and save it from here.</p>') +
        (rec2.length ? '<p class="shelf-head">Recently viewed</p>' + rec2.map(row).join('') : '') +
        '<a class="shelf-passport" href="/passport">My Passport: your stamps and reading &rarr;</a>';
      var sv = document.getElementById('shelf-save');
      if (sv) sv.addEventListener('click', function () {
        var s2 = sGet('epoch-shelf', 100).filter(function (r) { return r && r.u !== here.u; });
        if (!saved) s2.unshift(here);
        sSet('epoch-shelf', s2.slice(0, 100)); renderShelf();
      });
    }
    function closeShelf() { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (panel.hidden) { renderShelf(); panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); }
      else closeShelf();
    });
    document.addEventListener('click', function (e) { if (!panel.hidden && !panel.contains(e.target) && e.target !== btn) closeShelf(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { closeShelf(); btn.focus(); } });
  })();

  // ── Kids mode: brighter colours, rounder type, the short version of long pages first ─────────────────────────────
  // html[data-kids="1"], kept in localStorage epoch-kids and set before first paint by every page's head snippet;
  // the Kids corner always looks this way (html[data-kids-always]), so there the switch changes only the other pages
  (function () {
    var html = document.documentElement, tog = document.querySelector('.nav-toggles'), btn = document.createElement('button');
    var always = html.hasAttribute('data-kids-always'), mem = html.getAttribute('data-kids') === '1' && !always;
    btn.type = 'button'; btn.className = 'nav-search-btn nav-kids-btn'; btn.id = 'nav-kids-btn';
    btn.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.6l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/></svg>';
    window.kidsModeOn = function () { try { return localStorage.getItem('epoch-kids') === '1'; } catch (e) { return mem; } };
    if (window.kidsModeOn()) html.setAttribute('data-kids', '1');   // a page cached from before Kids mode lacks the head line
    var dd = document.getElementById('nav-dd-kids');   // the same switch in the phone menu
    function paint() {
      var on = window.kidsModeOn();
      btn.setAttribute('aria-pressed', String(on)); btn.setAttribute('aria-label', 'Kids mode');
      btn.title = on ? 'Kids mode is on: tap to switch it off' : 'Kids mode: brighter, simpler pages for young readers';
      dd.textContent = (on ? '★' : '☆') + ' Kids mode: ' + (on ? 'on' : 'off'); dd.setAttribute('aria-pressed', String(on));
    }
    dd.addEventListener('click', function () { window.setKidsMode(!window.kidsModeOn()); });
    window.setKidsMode = function (on) {
      mem = !!on;
      try { if (on) localStorage.setItem('epoch-kids', '1'); else localStorage.removeItem('epoch-kids'); } catch (e) {}
      if (on || always) html.setAttribute('data-kids', '1'); else { html.removeAttribute('data-kids'); html.classList.remove('kd-open'); }
      paint();
      document.dispatchEvent(new CustomEvent('epoch:kids', { detail: { on: !!on } }));
    };
    btn.addEventListener('click', function () { window.setKidsMode(!window.kidsModeOn()); });
    tog.insertBefore(btn, document.getElementById('theme-toggle'));
    paint();

    // the short version first (shared.css shows these only in Kids mode): an entry's first sentence, and on profiles
    // and state pages a button that reveals the full history
    function openAll() { html.classList.add('kd-open'); }
    // the builder's sentence rules (build-pages.ps1 Sentences): no stop after an abbreviation ("c.", "St.", "v."), an
    // initial ("W. E. B. Du Bois", "H. V. Evatt") or inside "U.S."; a regnal numeral ("Charles V. He ...") and "D.C." end one
    function firstSentence(t) {
      var re = /[.!?]["'”’)\]]*\s+(?=["'“‘(]?[A-Z0-9])/g, m;
      while ((m = re.exec(t))) {
        if (t[m.index] === '.') {
          var before = t.slice(0, m.index), prev = (/(\S+)\s+\S+$/.exec(before) || ['', ''])[1],
            w = (/(\S+)$/.exec(before) || ['', ''])[1].replace(/^[("'“‘]+/, '').split(/[–—-]/).pop();
          if (/^(c|ca|fl|r|b|d|St|Mt|Ft|Mr|Mrs|Ms|Dr|Jr|Sr|vs|v|vz|No|Nos|vol|ed|eds|tr|Co|Bros|Gen|Col|Capt|Lt|Sgt|Rev|Fr|Sen|Gov|Hon|Prof)$/.test(w) ||
            (/^([A-Za-z]\.)+[A-Za-z]$/.test(w) && w !== 'D.C')) continue;   // abbreviations, U.S., e.g.
          if (/^[A-Z]$/.test(w) && !('IVX'.indexOf(w) >= 0 && !/^[A-Z]\.$/.test(prev) && !/^[A-Z]\./.test(t.slice(re.lastIndex)))) continue;   // an initial, not a numeral
        }
        return t.slice(0, m.index + 1);
      }
      return t;
    }
    var desc = document.querySelector('.enc-article .enc-desc');
    if (desc) {
      // one cell of the entry's text-and-picture grid holds the note, the short version and the description
      var col = document.createElement('div'), box = document.createElement('div');
      var full = desc.textContent.replace(/\s+/g, ' ').trim(), first = firstSentence(full);
      col.className = 'kd-col'; desc.parentNode.insertBefore(col, desc);
      if (document.querySelector('.enc-kicker a[href*="/encyclopedia/conflicts/"]')) {
        var note = document.createElement('p'); note.className = 'kd-note';
        note.textContent = 'This page is about a war, a battle or a hard time. Wars caused great suffering for the people who lived through them.';
        col.appendChild(note);
      }
      box.className = 'kd-short';
      // a one-sentence description is its own short version (keeping its links)
      box.innerHTML = '<b>In short</b>' + (first.length < full.length ? escHtml(first) + ' <button type="button" class="kd-story">Read more</button>' : desc.innerHTML);
      col.appendChild(box); col.appendChild(desc);
      var more = box.querySelector('.kd-story'); if (more) more.addEventListener('click', openAll);
    }
    [document.querySelector('.profile-section-block'), document.querySelector('.st-text')].forEach(function (el) {
      if (!el) return;
      if (/^\/battle\//.test(location.pathname)) { var bn = document.createElement('p'); bn.className = 'kd-note'; bn.textContent = 'This page is about a battle. Battles caused great suffering for the people who lived through them.'; el.parentNode.insertBefore(bn, el); }
      // a novel, film or painting made for grown-ups (History in Fiction and Art, the work's own kids flag)
      if (/^\/fiction\//.test(location.pathname) && document.querySelector('[data-kids-work="0"]')) { var fn = document.createElement('p'); fn.className = 'kd-note'; fn.textContent = 'This work was made for grown-ups, and the history it tells has hard parts.'; el.parentNode.insertBefore(fn, el); }
      // a myth, hoax or conspiracy theory not marked for children (Myths and Conspiracies, the page's own kids flag)
      if (/^\/myths\//.test(location.pathname) && document.querySelector('[data-kids-work="0"]')) { var mn = document.createElement('p'); mn.className = 'kd-note'; mn.textContent = 'This page is about a story that people believed, and the history behind it has hard parts.'; el.parentNode.insertBefore(mn, el); }
      if (/^\/(god|mythology)\//.test(location.pathname) && document.querySelector('[data-kids-work="0"]')) { var gn = document.createElement('p'); gn.className = 'kd-note'; gn.textContent = 'Some of the old stories told on this page have hard parts, such as fighting and cruelty.'; el.parentNode.insertBefore(gn, el); }
      var b = document.createElement('button'); b.type = 'button'; b.className = 'kd-story'; b.textContent = 'Read the whole story';
      b.addEventListener('click', openAll); el.parentNode.insertBefore(b, el);
    });
    // a community article was written by a reader for grown-ups: Kids mode opens it only when asked
    var cmb = document.querySelector('.cm-article .cm-body');
    if (cmb) {
      var cn = document.createElement('p'); cn.className = 'kd-note';
      cn.textContent = 'A reader wrote this article for grown-ups, and some of it may be hard to read.';
      var cb = document.createElement('button'); cb.type = 'button'; cb.className = 'kd-story'; cb.textContent = 'Read the article';
      cb.addEventListener('click', openAll);
      cmb.parentNode.insertBefore(cn, cmb); cmb.parentNode.insertBefore(cb, cmb);
    }
    // a link (the profile's "On this page") or an address that points into the folded text opens it first
    function folded(id) {
      try { id = decodeURIComponent(id); } catch (e) {}
      var t = id && document.getElementById(id);
      return t && html.getAttribute('data-kids') === '1' && !html.classList.contains('kd-open') && t.closest('.profile-section-block, .profile-references, .st-text, .enc-desc, .cm-body') ? t : null;
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (a && folded(a.getAttribute('href').slice(1))) openAll();
    }, true);
    var ft = location.hash && folded(location.hash.slice(1));
    if (ft) { openAll(); requestAnimationFrame(function () { ft.scrollIntoView(); }); }
    // a day page: the wars and killings of the day wait behind a button (unless they are all there is)
    // (a month page's best-known events likewise: section[aria-labelledby=mon-ev], titles only)
    var monEv = document.querySelector('section[aria-labelledby="mon-ev"]');
    var evs = Array.prototype.slice.call(document.querySelectorAll('li.tih-event-card, section[aria-labelledby="mon-ev"] li')), rough = evs.filter(function (li) {
      var t = li.querySelector('.tih-event-title, .nm'), d = li.querySelector('.tih-event-desc');
      return !kidsGentle(t ? t.textContent : li.textContent, d ? d.textContent : '');
    });
    if (rough.length && rough.length < evs.length) {
      rough.forEach(function (li) { li.classList.add('kd-rough'); });
      var rb = document.createElement('button'); rb.type = 'button'; rb.className = 'kd-story';
      rb.textContent = 'Show the battles and wars of this ' + (document.querySelector('main.yr-year') ? 'year' : monEv ? 'month' : 'day') + ' too (' + rough.length + ')';
      rb.addEventListener('click', openAll);
      evs[evs.length - 1].parentNode.parentNode.insertBefore(rb, evs[evs.length - 1].parentNode.nextSibling);
    }
  })();

  // ── Reading paths as journeys ────────────────────────────────────────────────
  // epoch-seen: the reading pages visited in this browser; epoch-paths: each opened path's stops (progress on
  // /paths/); epoch-path: the path being followed, whose stops show where they stand and lead to the next one
  (function () {
    function get(k, d) { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } }
    function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    var here = location.pathname.replace(/\/+$/, '') || '/', seen = get('epoch-seen', []);
    if (!Array.isArray(seen)) seen = [];
    // every reading page counts (the passport at /passport reads epoch-seen); epoch-visits: the UTC days with a visit
    if (READING_RE.test(here) && here !== '/encyclopedia/glossary' && seen.indexOf(here) < 0) { seen.push(here); if (seen.length > 3000) seen = seen.slice(-3000); put('epoch-seen', seen); }
    var vday = Math.floor(Date.now() / 864e5), visits = get('epoch-visits', []);
    if (Array.isArray(visits) && visits[visits.length - 1] !== vday) { visits.push(vday); put('epoch-visits', visits.slice(-400)); }
    function isSeen(h) { return seen.indexOf(String(h || '').replace(/\/+$/, '')) >= 0; }
    // a path's own page: the stops already read, the progress, the next stop
    var list = document.querySelector('ol.path-steps');
    if (list) {
      var links = Array.prototype.slice.call(list.querySelectorAll('a.path-step')), slug = here.split('/').pop();
      var title = ((document.querySelector('h1') || {}).textContent || '').trim();
      var steps = links.map(function (a) { return [a.getAttribute('href'), ((a.querySelector('.path-step-name') || a).textContent || '').trim()]; });
      var paths = get('epoch-paths', {}); paths[slug] = steps.map(function (s) { return s[0]; }); put('epoch-paths', paths);
      var read = 0, nextI = -1;
      links.forEach(function (a, i) { if (isSeen(a.getAttribute('href'))) { a.classList.add('is-read'); read++; } else if (nextI < 0) nextI = i; });
      var box = document.createElement('div'); box.className = 'path-progress';
      box.innerHTML = '<div class="path-bar" aria-hidden="true"><i style="width:' + Math.round(100 * read / Math.max(1, steps.length)) + '%"></i></div><p>' +
        (read ? read + ' of ' + steps.length + ' stops read' : steps.length + ' stops') +
        (nextI >= 0 ? ' · <a class="path-continue" href="' + escHtml(steps[nextI][0]) + '" data-i="' + nextI + '">' + (read ? 'Continue' : 'Start') + ': ' + escHtml(steps[nextI][1]) + ' &rarr;</a>' : ' · every stop read &#10003;') + '</p>';
      list.parentNode.insertBefore(box, list);
      var follow = function (i) { put('epoch-path', { s: slug, t: title, steps: steps, i: i }); };
      list.addEventListener('click', function (e) { var a = e.target.closest('a.path-step'); if (a) follow(links.indexOf(a)); });
      box.addEventListener('click', function (e) { var a = e.target.closest('a.path-continue'); if (a) follow(+a.getAttribute('data-i')); });
      return;
    }
    // the paths index: progress on the paths opened before
    var paths2 = get('epoch-paths', {});
    Array.prototype.forEach.call(document.querySelectorAll('a.path-card'), function (c) {
      var st = paths2[(c.getAttribute('href') || '').replace(/\/+$/, '').split('/').pop()]; if (!st || !st.length) return;
      var n = st.filter(isSeen).length; if (!n) return;
      var b = document.createElement('span'); b.className = 'path-card-progress'; b.textContent = n >= st.length ? 'Read ✓' : n + ' of ' + st.length + ' read';
      c.appendChild(b);
    });
    // a stop of the path being followed: where it stands, and the next stop
    var jp = get('epoch-path', null);
    if (!jp || !Array.isArray(jp.steps)) return;
    var at = -1; jp.steps.forEach(function (s, i) { if (String(s[0]).replace(/\/+$/, '') === here) at = i; });
    if (at < 0) return;
    var nx = jp.steps[at + 1], bar = document.createElement('div');
    bar.className = 'path-journey'; bar.setAttribute('role', 'navigation'); bar.setAttribute('aria-label', 'Reading path');
    bar.innerHTML = '<a class="pj-path" href="/paths/' + escHtml(jp.s) + '">' + escHtml(jp.t) + '</a><span class="pj-at">Stop ' + (at + 1) + ' of ' + jp.steps.length + '</span>' +
      (nx ? '<a class="pj-next" href="' + escHtml(nx[0]) + '">Next: ' + escHtml(nx[1]) + ' &rarr;</a>' : '<a class="pj-next" href="/paths/' + escHtml(jp.s) + '">The last stop: back to the path &rarr;</a>') +
      '<button type="button" class="pj-x" aria-label="Stop following this path">&times;</button>';
    document.body.appendChild(bar); document.body.classList.add('has-journey');
    bar.querySelector('.pj-x').addEventListener('click', function () { try { localStorage.removeItem('epoch-path'); } catch (e) {} bar.remove(); document.body.classList.remove('has-journey'); });
    if (nx) bar.querySelector('.pj-next').addEventListener('click', function () { jp.i = at + 1; put('epoch-path', jp); });
  })();

  // ── Next to read (Nov 2026): three pages this page links to that this reader has not read yet ──────────────────
  // Chosen in the browser from epoch-seen alone: pages the reader cannot already see as cards in the page's "See also"
  // and related lists come first, then the kinds of page the reader opens most, then how often the page links them. Shown at the foot of reading pages,
  // after an idle moment (it moves nothing above it).
  (function () {
    var READ = /^\/(empire|religion|language|culture|movement|government|ideology|work|life|city|battle|fiction|myths|mythology|god|encyclopedia|state|speeches|countries|centuries|years|people|paths|essays|societies|songs)\/[^/?#]+$/;
    var here = location.pathname.replace(/\/+$/, '');
    if (!(READ.test(here) || /^\/(today-in-history|worlds)\/[^/?#]+$/.test(here)) || here === '/encyclopedia/glossary' || /^\/encyclopedia\/(browse|conflicts)\//.test(here)) return;
    var main = document.getElementById('main'); if (!main) return;
    (window.requestIdleCallback || function (f) { setTimeout(f, 400); })(function () {
      var seen; try { seen = JSON.parse(localStorage.getItem('epoch-seen') || '[]'); } catch (e) { seen = []; } if (!Array.isArray(seen)) seen = [];
      var seenSet = {}, kindN = {}; seen.forEach(function (p) { seenSet[p] = 1; var k = String(p).split('/')[1]; kindN[k] = (kindN[k] || 0) + 1; });
      var total = seen.length || 1, cand = {};
      var h1 = main.querySelector('h1'), own = h1 ? h1.textContent.replace(/\s+/g, ' ').trim().toLowerCase() : '';   // the song's own entry is no next step
      [].forEach.call(main.querySelectorAll('a[href^="/"]'), function (a) {
        if (a.closest('.ref-crumbs, .ref-prevnext, .ref-centuries, .ref-cite, .path-journey, nav, .listen-row, .next-read')) return;
        var h = a.getAttribute('href').replace(/[?#].*$/, '').replace(/\/+$/, '');
        if (h === here || seenSet[h] || !READ.test(h) || /^\/encyclopedia\/(browse|conflicts)\//.test(h)) return;
        var name = ((a.querySelector('.nm, .name, .path-step-name, .disc-t, .sg-card-t') || a).textContent || '').replace(/\s+/g, ' ').trim();
        if (!name || name.length > 90 || /^(previous|next|read more|see all)/i.test(name) || name.toLowerCase() === own) return;
        var c = cand[h] || (cand[h] = { h: h, name: name, n: 0, rel: 0, img: '' });
        c.n++; if (a.closest('.enc-seealso, [class*="related"], [class*="seealso"], .profile-related, .sp-chips, .sg-chips')) c.rel = 1;
        var im = a.querySelector('img'); if (im && !c.img) c.img = im.getAttribute('src') || '';
        if (name.length < c.name.length && name.length > 2) c.name = name;
      });
      // pages shown as cards in the See-also or related lists just above come last (until 9 Nov 2026 they came first,
      // so the box repeated three of the cards over it); a page of another kind than this one gets a little weight
      // a reader who told the welcome what they like (epoch-prefs) gets pages of those subjects a little sooner
      var SUBJ = { empire: 's', state: 's', countries: 'g', city: 'g', life: 'p', people: 'p', speeches: 'p', battle: 'w', religion: 'f', language: 'f', movement: 'f', ideology: 'f', government: 'f', culture: 'si', societies: 'i', work: 'a', fiction: 'a', songs: 'a', myths: 'm', mythology: 'm', god: 'm' };
      var like = []; try { var pf = JSON.parse(localStorage.getItem('epoch-prefs')); if (pf && Array.isArray(pf.i) && document.documentElement.getAttribute('data-kids') !== '1') like = pf.i; } catch (e) {}
      var liked = function (kind) { var s = SUBJ[kind] || ''; return like.some(function (k) { return s.indexOf(k) >= 0; }) ? 0.9 : 0; };
      var hereKind = here.split('/')[1];
      var list = Object.keys(cand).map(function (k) { var c = cand[k], kind = k.split('/')[1]; c.score = (c.rel ? 0 : 3) + Math.min(c.n, 3) * 0.5 + 2 * (kindN[kind] || 0) / total + (c.img ? 0.5 : 0) + (kind !== hereKind ? 0.5 : 0) + liked(kind); return c; })
        .sort(function (a, b) { return b.score - a.score || a.name.localeCompare(b.name); }).slice(0, 3);
      if (list.length < 2) return;
      var KIND = { empire: 'Profile', religion: 'Religion', language: 'Language', culture: 'Culture', movement: 'Movement', government: 'Form of government', ideology: 'Ideology', work: 'Great work', life: 'Life', city: 'City', battle: 'Battle', fiction: 'Fiction and art', encyclopedia: 'Encyclopedia', state: 'State', speeches: 'Speech', countries: 'Country history', centuries: 'Century', years: 'Year', people: 'People', paths: 'Reading path', essays: 'Essay', societies: 'Social ladder', songs: 'Song' };
      var box = document.createElement('section'); box.className = 'next-read'; box.setAttribute('aria-labelledby', 'next-read-t');
      box.innerHTML = '<h2 class="ref-sec-title" id="next-read-t">Next to read</h2><p class="next-read-d">' + (seen.length > 3 ? 'Pages this one leads to that you have not read yet.' : 'Where this page leads.') + '</p><ul>' + list.map(function (c) {
        return '<li><a href="' + escHtml(c.h) + '">' + (c.img ? '<img src="' + escHtml(c.img) + '" alt="" loading="lazy" width="48" height="48">' : '<span class="nr-ph" aria-hidden="true">&#10022;</span>') + '<span class="nr-b"><span class="nr-k">' + escHtml(KIND[c.h.split('/')[1]] || '') + '</span><span class="nr-t">' + escHtml(c.name) + '</span></span></a></li>';
      }).join('') + '</ul>';
      var anchor = main.querySelector('.ref-prevnext');
      if (anchor) anchor.parentNode.insertBefore(box, anchor); else (main.querySelector('article') || main.querySelector('.profile-detail, .enc-wrap, .st-wrap') || main).appendChild(box);
      window.epochNextRead = list;
    }, { timeout: 2500 });
  })();

  // ── Was this page useful? (14 Nov 2026, the growth plan's E3): two buttons at the foot of entries, profiles and state
  // pages, after an idle moment (it moves nothing above it). The answer goes to /send.php as kind "feedback" (counted
  // there by page, never mailed, nothing kept about the reader) and, with consent, to Analytics as page_useful. One
  // answer a page (localStorage epoch-useful); "No" offers the correction form. Never in Kids mode or print.
  (function () {
    var here = location.pathname.replace(/\/+$/, '');
    if (!/^\/(empire|religion|language|culture|movement|government|ideology|work|life|city|battle|fiction|myths|mythology|god|encyclopedia|state)\/[a-z0-9-]+$/.test(here) || here === '/encyclopedia/glossary' || here === '/encyclopedia/dynasties' || here === '/encyclopedia/quotations' || here === '/encyclopedia/wars') return;
    var main = document.getElementById('main'); if (!main) return;
    var done; try { done = JSON.parse(localStorage.getItem('epoch-useful') || '{}'); } catch (e) { done = {}; } if (!done || typeof done !== 'object') done = {};
    if (Object.prototype.hasOwnProperty.call(done, here)) return;
    (window.requestIdleCallback || function (f) { setTimeout(f, 600); })(function () {
      var box = document.createElement('div'); box.className = 'page-useful'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Was this page useful?');
      box.innerHTML = '<span class="pu-q">Was this page useful?</span><button type="button" class="pu-b" data-u="yes">Yes</button><button type="button" class="pu-b" data-u="no">No</button>';
      var before = main.querySelector('.next-read') || main.querySelector('.ref-prevnext');
      if (before) before.parentNode.insertBefore(box, before); else (main.querySelector('article') || main.querySelector('.profile-detail, .enc-wrap, .st-wrap') || main).appendChild(box);
      box.addEventListener('click', function (ev) {
        var b = ev.target.closest && ev.target.closest('.pu-b'); if (!b) return;
        var u = b.getAttribute('data-u') === 'yes' ? 'yes' : 'no';
        var keys = Object.keys(done); if (keys.length >= 300) delete done[keys[0]];
        done[here] = u === 'yes' ? 'y' : 'n'; try { localStorage.setItem('epoch-useful', JSON.stringify(done)); } catch (e) {}
        try { fetch('/send.php', { method: 'POST', headers: { 'Accept': 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'kind=feedback&useful=' + u + '&page=' + encodeURIComponent(here) }).catch(function () {}); } catch (e) {}
        gaEvent('page_useful', { useful: u, source: here });
        box.setAttribute('role', 'status');
        box.innerHTML = u === 'yes' ? '<span class="pu-q">Thank you.</span>' : '<span class="pu-q">Thank you. <a href="/contact?topic=correction&amp;page=' + encodeURIComponent(here) + '">Tell us what is missing or wrong</a></span>';
        window.epochUseful = u;
      });
    }, { timeout: 3000 });
  })();

  // ── On this page (Nov 2026; a side list since 20 Dec 2026): a long page's sections, built from its own visible h2s (ids
  // given where a heading has none), the section in view marked, a press jumps to any.
  // - Wide screens (1300 px and up, with 205 px free beside the page's column): a list at the left of the column that
  //   stays in view (div.toc-rail, absolute in page coordinates, the nav sticky inside it, as a profile's own side list),
  //   there from the top of the page. Under it "Around this page": the first link the page makes to its century, its
  //   country, its world, its day and its year (also added to a profile's side list).
  // - Elsewhere: a row that slides in under the header once the reader is past the first heading.
  // It is placed, never in the flow, so it moves nothing. Not on the home page or a page whose main has data-no-toc.
  // window.epochPageToc for tests.
  (function () {
    var main = document.getElementById('main') || document.querySelector('main');
    if (!main || main.hasAttribute('data-no-toc') || location.pathname === '/' || !window.requestAnimationFrame) return;
    var nav = null, rail = null, railOn = false, heads = [], cur = -1, on = false, ticking = false, built = false, extra = [];
    var AROUND = /^\/(encyclopedia|state|songs|speeches|societies|empire|religion|language|culture|movement|government|ideology|work|life|city|battle|fiction|myths|mythology|god)\/[^/]+$/;
    function label(h) {
      var c = h.cloneNode(true); [].forEach.call(c.querySelectorAll('.n, button, sup, small'), function (x) { x.parentNode.removeChild(x); });
      var t = c.textContent.replace(/\s+/g, ' ').trim(); return t.length > 30 ? t.slice(0, 29).replace(/\s+\S*$/, '') + '…' : t;
    }
    // the pages this one belongs with: its first link to a century, a country, a world, a day, a year
    function around() {
      var here = location.pathname.replace(/\/+$/, ''), got = {}, out = [];
      if (!AROUND.test(here) || /^\/encyclopedia\/(browse|conflicts|glossary|wars|dynasties|quotations)/.test(here)) return out;
      [].some.call(main.querySelectorAll('a[href^="/"]'), function (a) {
        if (a.closest('.ref-crumbs, .ref-prevnext, .ref-centuries, .next-read, nav, .meanwhile, .enc-seealso, .enc-mentions, .related-empires, .toc-rail, details:not([open])')) return false;
        var h = a.getAttribute('href').replace(/[?#].*$/, ''), m = /^\/(centuries|countries|worlds|today-in-history|years)\/([a-z0-9-]+)$/.exec(h);
        if (!m || got[m[1]] || h === here || (/^(years|today-in-history)$/.test(m[1]) && !a.closest('header, .ref-head'))) return false;
        var t = a.textContent.replace(/\s+/g, ' ').replace(/\s*[→›»]\s*$/, '').trim(); if (!t || t.length > 36) return false;
        if (m[1] === 'years' && /^\d+( BCE)?$/.test(t)) t = 'The year ' + t;
        if (m[1] === 'worlds') t = t.replace(/^In /, '');
        got[m[1]] = 1; out.push([h, t]); return out.length >= 5;
      });
      return out.length >= 2 ? out : [];
    }
    function aroundHtml() { return extra.length ? '<li class="toc-h">Around this page</li>' + extra.map(function (x) { return '<li class="toc-x"><a href="' + escHtml(x[0]) + '">' + escHtml(x[1]) + '</a></li>'; }).join('') : ''; }
    // the page's own column: the child of main that holds its title
    function column() {
      var c = main.querySelector('h1'); while (c && c.parentNode !== main) c = c.parentNode;
      return (c || main.firstElementChild || main).getBoundingClientRect();
    }
    function place() {
      if (!railOn || !rail) return;
      var col = column(), h1 = main.querySelector('h1'), sy = window.pageYOffset, mr = main.getBoundingClientRect();
      var wide = main.querySelector('.more-in');   // the row "More in <subject>" is wider than the column: the list ends above it
      var top = Math.round((h1 ? h1.getBoundingClientRect().top : mr.top) + sy), bottom = Math.round((wide ? wide.getBoundingClientRect().top : mr.bottom) + sy) - 40;
      var box = Math.max(12, Math.round(col.left) - 190) + '|' + top + '|' + Math.max(0, bottom - top), was = rail.getAttribute('data-box');
      if (box === was) return;
      var b3 = box.split('|'); rail.setAttribute('data-box', box); rail.style.left = b3[0] + 'px'; rail.style.top = b3[1] + 'px'; rail.style.height = b3[2] + 'px';
      tellWall();
    }
    // the torchlit wall keeps clear of the list: it is told when the list comes, goes or moves
    var wt = 0; function tellWall() { clearTimeout(wt); wt = setTimeout(function () { try { if (window.epochWall && window.epochWall.relayout) window.epochWall.relayout(); } catch (e) {} }, 60); }
    function build() {
      built = true; cur = -1;
      var side = document.querySelector('.empire-toc');
      if (side && window.innerWidth >= 1300) {   // a profile's own side list: only the pages around it are added
        heads = []; if (nav) nav.hidden = true; if (rail) rail.hidden = true; railOn = false;
        var ul = side.querySelector('ul'); if (ul && !ul.querySelector('.toc-h')) { extra = around(); if (extra.length) ul.insertAdjacentHTML('beforeend', aroundHtml()); }
        return;
      }
      var wide = window.innerWidth >= 1300 && column().left >= 205;
      heads = [].filter.call(main.querySelectorAll('h2'), function (h) { return h.offsetParent !== null && !(h.closest && h.closest('.next-read, nav, aside, details:not([open]), .gm-game, .ty-sheet')) && label(h); });
      var tall = document.documentElement.scrollHeight / window.innerHeight;
      if (wide ? (heads.length < 3 || tall < 2.2) : (heads.length < 4 || tall < 3.5)) { heads = []; if (nav) nav.hidden = true; if (rail && !rail.hidden) { rail.hidden = true; rail.removeAttribute('data-box'); tellWall(); } railOn = false; return; }
      heads.forEach(function (h, i) { if (!h.id) h.id = 'sec-' + (i + 1); });
      if (!nav) {
        nav = document.createElement('nav'); nav.className = 'page-toc'; nav.setAttribute('aria-label', 'On this page');
        nav.addEventListener('click', function (e) {
          var a = e.target.closest && e.target.closest('a'); if (!a || a.getAttribute('href').charAt(0) !== '#') return; e.preventDefault(); e.stopPropagation();
          if (a.hasAttribute('data-top')) { window.scrollTo({ top: 0, behavior: 'instant' }); return; }
          var t = document.getElementById(a.getAttribute('href').slice(1)); if (!t) return;
          // at once, not gliding through a long page; and once more when pictures above have taken their room
          var go = function () { t.scrollIntoView({ behavior: 'instant', block: 'start' }); };
          go(); setTimeout(function () { if (Math.abs(t.getBoundingClientRect().top - 124) > 30) go(); }, 500);
          try { history.replaceState(null, '', '#' + t.id); } catch (err) {}
        });
      }
      railOn = wide; extra = wide ? around() : [];
      if (wide) {
        if (!rail) { rail = document.createElement('div'); rail.className = 'toc-rail'; document.body.appendChild(rail); }
        if (nav.parentNode !== rail) rail.appendChild(nav);
        if (rail.hidden) { rail.hidden = false; rail.removeAttribute('data-box'); } nav.style.top = ''; nav.classList.add('is-on'); on = true; place();
      } else {
        if (rail && !rail.hidden) { rail.hidden = true; rail.removeAttribute('data-box'); tellWall(); }
        if (nav.parentNode !== document.body) { document.body.appendChild(nav); nav.classList.remove('is-on'); on = false; }
        var bar = document.getElementById('site-nav'); nav.style.top = (bar ? Math.round(bar.getBoundingClientRect().bottom) : 64) + 'px';
      }
      nav.hidden = false;
      nav.innerHTML = '<ul><li><a href="#main" data-top>&uarr; Top</a></li>' + heads.map(function (h) { return '<li><a href="#' + escHtml(h.id) + '">' + escHtml(label(h)) + '</a></li>'; }).join('') + aroundHtml() + '</ul>';
    }
    function set() {
      ticking = false; if (!built) build(); if (!heads.length) return;
      // the header's foot is measured again here: at build time the page may still be sliding in (it stood 8 px low on a phone)
      var bar0 = document.getElementById('site-nav'), foot = bar0 ? Math.round(bar0.getBoundingClientRect().bottom) : 64;
      if (!railOn && nav.style.top !== foot + 'px') nav.style.top = foot + 'px';
      var edge = foot + 70, now = -1;
      for (var i = 0; i < heads.length; i++) { if (heads[i].getBoundingClientRect().top < edge + 8) now = i; else break; }
      var show = railOn || now >= 0;
      if (show !== on) { on = show; nav.classList.toggle('is-on', on); }
      document.body.classList.toggle('has-page-toc', on && !railOn);
      if (now !== cur) {
        cur = now; var links = nav.querySelectorAll('a[href^="#"]:not([data-top])');
        [].forEach.call(links, function (a, k) { if (k === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
        var a = links[cur], ul = nav.firstChild; if (a && ul && !railOn) { var l = a.offsetLeft - (ul.clientWidth - a.offsetWidth) / 2; ul.scrollLeft = Math.max(0, l); }
      }
    }
    function ask() { if (!ticking) { ticking = true; requestAnimationFrame(set); } }
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', function () { built = false; ask(); });
    // the side list is there from the start: built once the page has settled, and placed again when the page grows
    var first = function () { if (!built) ask(); };
    if (document.readyState === 'complete') setTimeout(first, 300); else window.addEventListener('load', function () { setTimeout(first, 300); });
    if (window.ResizeObserver) { var rt = 0; new ResizeObserver(function () { if (!railOn) return; clearTimeout(rt); rt = setTimeout(place, 120); }).observe(main); }
    // Kids mode's "Read the whole story" and its switch show or hide sections: read the headings again
    if (window.MutationObserver) new MutationObserver(function () { built = false; ask(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-kids'] });
    window.epochPageToc = { rebuild: function () { built = false; set(); }, state: function () { return { heads: heads.map(function (h) { return h.id; }), on: on, cur: cur, rail: railOn, around: extra }; } };
  })();

  // ── The phone bar (Nov 2026): Home, Search, Today, Play and Menu at the thumb, on screens of 600 px and below (the
  // styles show it only there). Not on the pages that are tools with controls of their own at the foot (the games, the
  // atlas, the timeline …). It gives way to the keyboard while a field is being typed in. The other bars at the foot
  // (Listen, a path's journey, the cookie question) stand above it: body.has-tab-bar in shared.css.
  (function () {
    var p = location.pathname;
    if (/^\/(games|quiz|atlas|timeline|write|flashcards|race|inventions|explorer|connections|faiths|compare|governance|today-card)$/.test(p) || !document.getElementById('site-nav')) return;
    var ic = function (d) { return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
    var here = p === '/' ? 'home' : /^\/(today|now|advent)/.test(p) ? 'today' : /^\/(kids|weekly|passport)/.test(p) ? 'play' : '';
    var item = function (k, href, label, d) { return '<a href="' + href + '"' + (here === k ? ' aria-current="page"' : '') + '>' + ic(d) + '<span>' + label + '</span></a>'; };
    var bar = document.createElement('nav'); bar.className = 'tab-bar'; bar.setAttribute('aria-label', 'Quick links');
    bar.innerHTML = item('home', '/', 'Home', '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>') +
      '<button type="button" data-tab="search">' + ic('<circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/>') + '<span>Search</span></button>' +
      item('today', '/today', 'Today', '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>') +
      item('play', '/games', 'Play', '<rect x="3" y="7" width="18" height="11" rx="4"/><path d="M8 11v3M6.5 12.5h3M15.5 12h.01M18 13.5h.01"/>') +
      '<button type="button" data-tab="menu" aria-controls="nav-dropdown">' + ic('<path d="M4 7h16M4 12h16M4 17h16"/>') + '<span>Menu</span></button>';
    document.body.appendChild(bar); document.body.classList.add('has-tab-bar');
    bar.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-tab]'); if (!b) return;
      e.stopPropagation();   // a click outside the header closes the menu: this one must not reach that listener
      if (b.getAttribute('data-tab') === 'search') { if (window.openSiteSearch) window.openSiteSearch(); }
      else { var hb = document.getElementById('nav-hamburger'); if (hb) setTimeout(function () { hb.click(); }, 0); }
    });
    // a field in use: the keyboard takes the foot of the screen, the bar steps aside
    document.addEventListener('focusin', function (e) { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !/^(checkbox|radio|button|range)$/.test(e.target.type || '')) bar.classList.add('is-away'); });
    document.addEventListener('focusout', function () { bar.classList.remove('is-away'); });
  })();

  // ── Reading progress: a thin gold line on the long reading pages ─────────────
  (function () {
    if (!/^\/(empire|religion|language|culture|movement|government|ideology|work|life|city|battle|fiction|myths|mythology|god|encyclopedia|essays|articles)\/[a-z0-9-]+$/.test(location.pathname) || location.pathname === '/encyclopedia/glossary') return;
    var bar = document.createElement('div'); bar.className = 'read-progress'; bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    var ticking = false;
    function set() { ticking = false; var max = document.documentElement.scrollHeight - window.innerHeight; bar.style.width = (max > 600 ? Math.min(100, Math.max(0, window.scrollY / max * 100)) : 0) + '%'; }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(set); } }, { passive: true });
    requestAnimationFrame(set);   // not at once: reading scrollHeight here forced a whole layout while the page was still being built
  })();

  // ── Listen: the page read aloud by the device's own voices (speechSynthesis) ─────────────
  // Reading pages only (entries, states, profiles of every kind, speeches, day pages, essays, community articles), and
  // only their text: the title, the lede and the sections, never menus, pictures, credits, references or buttons. Text
  // that is hidden (Kids mode folds, a closed full speech) is not read. It never starts by itself; it reads in short
  // sentence chunks (long utterances stop in Chrome); Pause cancels and Resume restarts the chunk (pause() is not
  // reliable on phones); a passage in another language gets a voice of that language or is skipped with a word.
  (function () {
    var synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return;   // Android in-app browsers have none
    var TYPES = [
      ['article.enc-article', 'h1.enc-title, .enc-meta, .enc-desc, .enc-more h2, .enc-more p:not(.enc-more-src), .enc-quotes blockquote'],
      ['article.st-article', 'h1.st-title, .st-meta, .st-teaser, .st-text h2, .st-text h3, .st-text p'],
      ['main.empire-page', 'h1.profile-detail-name, .kid-tale-title, .kid-tale-pages p, .profile-summary, .profile-section-block > h2.profile-section-title, .profile-section-body p, .profile-section-body li'],
      ['article.sp-view', 'h1.sp-title, .sp-by, .sp-sec > h2, .sp-sec > p:not(.sp-source), blockquote.sp-quote, .sp-ft-body p, .sp-ft-body > div > p'],
      ['main.day-page', 'h1, .ref-lede, .day-events .tih-event-card'],
      ['main.yr-year', 'h1, .yr-head .ref-lede, .yr-events .tih-event-card, .yr-prof li'],
      ['article.essay-view:not(.cm-article)', 'h1, .essay-sub, .essay-body h2, .essay-body h3, .essay-body p, .essay-body li'],
      ['article.sg-view', 'h1, header [data-say], #story > *, #meaning > *, #words > h2, #words [data-say]'],
      ['article.cm-article', 'h1, .essay-sub, .cm-by, .cm-body h2, .cm-body h3, .cm-body p:not(.cm-src)'],
      // reading paths (Nov 2026): a guided tour, each stop with its number and the reason it is on the path
      ['main.paths-page .path-view', 'h1.path-title, .path-tagline, .path-intro, .path-step']
    ];
    var type = null, root = null;
    for (var t = 0; t < TYPES.length && !root; t++) { root = document.querySelector(TYPES[t][0]); if (root) type = TYPES[t]; }
    if (!root) return;
    var kidsOn = function () { return document.documentElement.getAttribute('data-kids') === '1'; };
    // the text to say: dates and abbreviations as words, separators as pauses
    function speakable(s) {
      return String(s).replace(/\s+/g, ' ')
        .replace(/(^|[\s(])r\.\s?(?=c\.\s?\d|\d)/g, '$1reigned ').replace(/(^|[\s(])d\.\s?(?=c\.\s?\d|\d)/g, '$1died ')
        .replace(/(^|[\s(])b\.\s?(?=c\.\s?\d|\d)/g, '$1born ').replace(/(^|[\s(])fl\.\s?(?=c\.\s?\d|\d)/g, '$1flourished ')
        .replace(/(^|[\s(–-])c\.\s?(?=\d)/g, '$1circa ')
        .replace(/(\d(?:st|nd|rd|th)?)\s?[–-]\s?(?=(?:circa )?\d)/g, '$1 to ').replace(/\s[–-]\s(?=(?:circa )?\d)/g, ' to ')
        .replace(/\(approx\.\)/g, '(approximately)')
        .replace(/\s[·|]\s/g, ', ').replace(/&/g, ' and ').replace(/\s+/g, ' ').trim();
    }
    // an element's text without its chips, buttons and pictures
    function textOf(el) {
      var c = el.cloneNode(true);
      [].forEach.call(c.querySelectorAll('button, figure, img, svg, .tih-ago, .tih-tags, .tih-hero-kicker, .tih-event-thumb, .ph, .sr-only, sup'), function (x) { x.remove(); });
      if (el.classList.contains('path-step')) {   // a path's stop: "Stop 3. The Battle of Lepanto. Why: …"
        var all = el.closest('.path-steps'), n = all ? [].indexOf.call(all.querySelectorAll('.path-step'), el) + 1 : 0;
        var nm = c.querySelector('.path-step-name'), why = c.querySelector('.path-step-why');
        return [n ? 'Stop ' + n + '.' : '', nm && nm.textContent.trim().replace(/[.:]?$/, '.'), why && why.textContent.trim()].filter(Boolean).join(' ');
      }
      if (el.classList.contains('tih-event-card')) {   // a day's event: "1825. The Erie Canal opens. Governor …"
        var y = c.querySelector('.tih-event-year'), h = c.querySelector('.tih-event-title'), d = c.querySelector('.tih-event-desc');
        return [y && y.textContent, h && h.textContent, d && d.textContent].filter(Boolean).map(function (x) { return x.trim().replace(/[.:]?$/, '.'); }).join(' ');
      }
      return c.textContent;
    }
    function shown(el) { return el.getClientRects().length > 0 && !el.closest('[hidden], [aria-hidden="true"], details:not([open]) > :not(summary)'); }
    function langOf(el) { var l = el.closest('[lang]'); l = l ? l.getAttribute('lang').toLowerCase() : 'en'; return l.split('-')[0]; }
    function parts() {
      var out = [];
      [].forEach.call(root.querySelectorAll(type[1]), function (el) {
        if (!shown(el)) return;
        var s = speakable(textOf(el)); if (s.length < 2) return;
        out.push({ el: el, text: s, lang: langOf(el) });
      });
      return out;
    }
    // short chunks: whole sentences up to about 220 characters, long sentences cut at commas
    function chunks(s) {
      var sent = s.match(/[^.!?]+(?:[.!?]+["'’”)\]]*|$)\s*/g) || [s], out = [], cur = '';
      sent.forEach(function (p) {
        var bits = p.length > 260 ? p.split(/,\s/).map(function (b, i, a) { return b + (i < a.length - 1 ? ',' : ''); }) : [p];
        bits.forEach(function (b) { b = b.trim(); if (!b) return; if (cur && (cur + ' ' + b).length > 220) { out.push(cur.trim()); cur = ''; } cur += (cur && !/^[,;:.)\]]/.test(b) ? ' ' : '') + b; });
      });
      if (cur.trim()) out.push(cur.trim());
      return out;
    }
    // how natural a voice sounds, best first: neural voices (Edge's "Natural", Apple's "Premium"), Apple's
    // "Enhanced", network voices (Chrome's Google voices, Android's network voices), then the device's basic voices;
    // Apple's novelty voices (Bubbles, Zarvox, Grandpa …) last. A voice the reader chose (epoch-listen-voice) wins.
    var NOVELTY = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Good News|Hysterical|Jester|Organ|Pipe Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Kathy|Ralph|Princess|Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/i;
    function quality(v) {
      var n = (v.name || '') + ' ' + (v.voiceURI || '');
      if (NOVELTY.test(v.name || '')) return 9;
      if (/natural|neural|premium/i.test(n)) return 0;
      if (/enhanced/i.test(n)) return 1;
      if (/google|network|online/i.test(n) || v.localService === false) return 2;
      return 4;
    }
    function langOfVoice(v) { return String(v.lang || '').toLowerCase().replace('_', '-'); }
    function accent(v) { var l = langOfVoice(v); return l.indexOf('en-gb') === 0 ? 0 : l.indexOf('en-us') === 0 ? 1 : 2; }
    function englishVoices() {
      var all = (synth.getVoices() || []).filter(function (v) { return /^en(-|$)/.test(langOfVoice(v)); })
        .sort(function (a, b) { return quality(a) - quality(b) || accent(a) - accent(b) || String(a.name).localeCompare(String(b.name)); });
      var real = all.filter(function (v) { return quality(v) < 9; });   // the novelty voices only when there is nothing else
      return real.length ? real : all;
    }
    var chosen = ''; try { chosen = localStorage.getItem('epoch-listen-voice') || ''; } catch (e) {}
    function voiceFor(lang) {
      var vs = synth.getVoices() || []; if (!vs.length) return null;
      if (lang !== 'en') {
        var mine = vs.filter(function (v) { return langOfVoice(v).indexOf(lang) === 0; });
        return mine.sort(function (a, b) { return quality(a) - quality(b); })[0] || null;
      }
      var en = englishVoices(); if (!en.length) return null;
      if (chosen) { var c = en.filter(function (v) { return v.voiceURI === chosen || v.name === chosen; })[0]; if (c) return c; }
      return en[0];
    }
    // a voice's name for the menu: "Sonia (natural) · UK" rather than "Microsoft Sonia Online (Natural) - English (United Kingdom)"
    var PLACE = { 'en-gb': 'UK', 'en-us': 'US', 'en-au': 'Australia', 'en-ca': 'Canada', 'en-ie': 'Ireland', 'en-in': 'India', 'en-nz': 'New Zealand', 'en-za': 'South Africa', 'en-sg': 'Singapore', 'en-hk': 'Hong Kong', 'en-ph': 'Philippines', 'en-ng': 'Nigeria', 'en-ke': 'Kenya', 'en-tz': 'Tanzania' };
    function voiceLabel(v) {
      var n = String(v.name || '').replace(/^(Microsoft|Google|Apple)\s+/i, '').replace(/\s*[-–]\s*English\b.*$/i, '').replace(/\s+Online\b/i, '').replace(/\s*\((Natural|Neural)\)/i, ' (natural)').replace(/\s*\((Premium|Enhanced)\)/i, function (m, k) { return ' (' + k.toLowerCase() + ')'; });
      var p = PLACE[langOfVoice(v).slice(0, 5)]; return n + (p && n.indexOf(p) < 0 ? ' · ' + p : '');
    }
    var RATES = [0.8, 1, 1.2], rate = 1;
    try { var sr = parseFloat(localStorage.getItem('epoch-listen-rate')); if (RATES.indexOf(sr) >= 0) rate = sr; else if (kidsOn()) rate = 0.8; } catch (e) {}
    // the button under the title, the player at the foot of the screen
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'listen-btn'; btn.setAttribute('aria-pressed', 'false');
    var ICON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
    function label() { btn.innerHTML = ICON + '<span>' + (state === 'play' ? 'Pause' : state === 'pause' ? 'Resume' : (kidsOn() ? 'Read it to me' : 'Listen')) + '</span>'; btn.setAttribute('aria-pressed', String(state === 'play')); }
    var bar = null, list = [], pos = 0, token = 0, state = 'stop', current = null, userScrolled = false, skipped = {}, lastU = null;
    function ensureBar() {
      if (bar) return;
      bar = document.createElement('div'); bar.className = 'listen-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Reading aloud');
      bar.innerHTML = '<button type="button" class="lb-play"></button><button type="button" class="lb-stop">Stop</button><button type="button" class="lb-rate" aria-label="Reading speed"></button><select class="lb-voice" aria-label="Voice"></select><span class="lb-pos" aria-hidden="true"></span><span class="sr-only lb-live" aria-live="polite"></span>';
      document.body.appendChild(bar);
      bar.querySelector('.lb-play').addEventListener('click', toggle);
      bar.querySelector('.lb-stop').addEventListener('click', stop);
      bar.querySelector('.lb-rate').addEventListener('click', function () {
        rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length]; try { localStorage.setItem('epoch-listen-rate', String(rate)); } catch (e) {}
        paint(); if (state === 'play') { synth.cancel(); speakFrom(pos); }
      });
      // the device's English voices, the most natural first: a choice is remembered and takes effect at once
      var sel = bar.querySelector('.lb-voice');
      sel.addEventListener('change', function () {
        var v = englishVoices()[+sel.value]; if (!v) return;
        chosen = v.voiceURI || v.name; try { localStorage.setItem('epoch-listen-voice', chosen); } catch (e) {}
        if (state === 'play') { token++; synth.cancel(); speakFrom(pos); }
      });
      fillVoices();
      if ('onvoiceschanged' in synth) synth.addEventListener('voiceschanged', fillVoices);
    }
    function fillVoices() {
      var sel = bar && bar.querySelector('.lb-voice'); if (!sel) return;
      var en = englishVoices(), cur = voiceFor('en');
      sel.innerHTML = en.map(function (v, i) { return '<option value="' + i + '">' + escHtml(voiceLabel(v)) + '</option>'; }).join('');
      sel.selectedIndex = Math.max(0, en.indexOf(cur)); sel.hidden = en.length < 2;
    }
    function paint() {
      label(); if (!bar) return;
      bar.hidden = state === 'stop'; document.body.classList.toggle('has-listen', state !== 'stop');
      bar.querySelector('.lb-play').textContent = state === 'play' ? 'Pause' : 'Resume';
      bar.querySelector('.lb-rate').textContent = String(rate).replace(/^1$/, '1') + '×';
      bar.querySelector('.lb-pos').textContent = list.length ? 'Part ' + Math.min(list[Math.min(pos, list.length - 1)].part + 1, list.total) + ' of ' + list.total : '';
    }
    function say(msg) { if (bar) bar.querySelector('.lb-live').textContent = msg; }
    function mark(el) {
      if (current === el) return;
      if (current) current.classList.remove('is-speaking');
      current = el; if (!el) return;
      el.classList.add('is-speaking');
      var r = el.getBoundingClientRect();
      if (!userScrolled && (r.top < 70 || r.bottom > window.innerHeight - 90)) el.scrollIntoView({ block: 'center', behavior: window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    function build() {
      var ps = parts(), out = []; skipped = {};
      ps.forEach(function (p, k) {
        var v = voiceFor(p.lang);
        if (!v && p.lang !== 'en') { if (!skipped[p.lang]) { skipped[p.lang] = 1; out.push({ el: p.el, text: 'The original text, in another language, is skipped: there is no voice for it on this device.', lang: 'en', part: k }); } return; }
        chunks(p.text).forEach(function (c) { out.push({ el: p.el, text: c, lang: p.lang, part: k }); });
      });
      out.total = ps.length; return out;
    }
    function speakFrom(i) {
      var my = ++token; pos = i;
      if (pos >= list.length) { stop(); say('Finished reading.'); return; }
      var it = list[pos], u = new SpeechSynthesisUtterance(it.text), v = voiceFor(it.lang) || voiceFor('en');
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = it.lang === 'en' ? 'en-GB' : it.lang;
      u.rate = rate; lastU = u;   // kept: Chrome can collect a speaking utterance and never send its end
      u.onstart = function () { if (my === token) { mark(it.el); paint(); } };
      u.onend = function () { if (my === token && state === 'play') speakFrom(pos + 1); };
      u.onerror = function (e) { if (my !== token) return; if (e && (e.error === 'interrupted' || e.error === 'canceled')) return; if (state === 'play') speakFrom(pos + 1); };
      synth.speak(u);
    }
    function play() {
      if (state === 'stop') { synth.cancel(); list = build(); pos = 0; if (!list.length) return; }
      ensureBar(); state = 'play'; userScrolled = false; paint(); say('Reading aloud.');
      speakFrom(pos);
    }
    function pause() { if (state !== 'play') return; state = 'pause'; token++; synth.cancel(); paint(); say('Paused.'); }
    function stop() { token++; if (state !== 'stop') synth.cancel(); state = 'stop'; mark(null); pos = 0; paint(); say('Stopped.'); }
    function toggle() { if (state === 'play') pause(); else play(); }
    btn.addEventListener('click', toggle);
    // the reader takes over the scrolling: the page then stops following the voice until the next Resume
    ['wheel', 'touchmove'].forEach(function (ev) { window.addEventListener(ev, function () { if (state === 'play') userScrolled = true; }, { passive: true }); });
    window.addEventListener('keydown', function (e) { if (state === 'play' && /^(PageUp|PageDown|ArrowUp|ArrowDown|Home|End| )$/.test(e.key) && !/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName)) userScrolled = true; });
    window.addEventListener('pagehide', function () { if (state !== 'stop') { token++; synth.cancel(); } });
    document.addEventListener('epoch:kids', function () { label(); });
    // where the button goes: under the title (profiles: next to the meta line)
    function place() {
      var host = root.querySelector('.cm-by') || root.querySelector('.enc-meta, .st-meta, .empire-meta, .sp-by, .essay-sub') || (type[0] === 'main.day-page' || type[0] === 'main.yr-year' ? root.querySelector('.ref-lede') : null) || root.querySelector('h1');
      if (!host) return false;
      var row = document.createElement('p'); row.className = 'listen-row'; row.appendChild(btn);
      host.parentNode.insertBefore(row, host.nextSibling); label(); return true;
    }
    // only where an English voice exists (the list of voices can arrive late)
    // The row is put in at once, its button hidden, so the page keeps its place when the voices come: they often come
    // after the first paint (always on a slow phone), and the row then pushed everything under the title down by
    // 44 px. Where no English voice ever comes the row stays, empty.
    var placed = false, tries = 0, held = place();
    if (held) btn.style.visibility = 'hidden';
    function check() {
      if (placed) return;
      if (voiceFor('en')) {
        placed = true;
        if (parts().length > 0) { if (held) btn.style.visibility = ''; else place(); }
        else if (held && btn.parentNode) btn.parentNode.remove();   // a page with nothing to read gets no button
        return;
      }
      if (++tries < 8) setTimeout(check, 400);
    }
    if (typeof synth.addEventListener === 'function') synth.addEventListener('voiceschanged', check); else synth.onvoiceschanged = check;
    check();
    window.epochListen = { parts: function () { return parts().map(function (p) { return p.text; }); }, chunks: chunks, speakable: speakable, play: play, pause: pause, stop: stop, state: function () { return state; } };
  })();

  // ── Surprise me: a random profile, day or century ─────────────────────────────
  (function () {
    var MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
    var DMAX = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    function ordinal(n) { return n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'); }
    function go(u) { location.href = u; }
    function surprise() {
      var r = Math.random();
      if (r < 0.55) {
        var pick = function () { var p = SEARCH_PROFILES[Math.floor(Math.random() * SEARCH_PROFILES.length)]; go(p[1]); };
        if (typeof SEARCH_PROFILES !== 'undefined') pick();
        else if (typeof EMPIRES !== 'undefined') go(profileUrl(EMPIRES[Math.floor(Math.random() * EMPIRES.length)]));
        else { var s = document.createElement('script'); s.src = SEARCH_PROFILES_SRC; s.onload = pick; s.onerror = function () { go('/today-in-history/'); }; document.head.appendChild(s); }
      } else if (r < 0.8) {
        var m = Math.floor(Math.random() * 12);
        go('/today-in-history/' + MONTHS[m] + '-' + (Math.floor(Math.random() * DMAX[m]) + 1));
      } else {
        var i = Math.floor(Math.random() * 51);   // 30th century BCE … 21st century
        go('/centuries/' + (i < 30 ? ordinal(30 - i) + '-century-bce' : ordinal(i - 29) + '-century'));
      }
    }
    document.querySelectorAll('#nav-surprise, [data-surprise]').forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); surprise(); });
    });
  })();

  // ── Back to top: appears after a screen and a half of scrolling ─────────────
  (function () {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'to-top'; b.hidden = true; b.title = 'Back to top';
    b.setAttribute('aria-label', 'Back to top');
    b.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 15 12 9 18 15"/></svg>';
    document.body.appendChild(b);
    let shown = false;
    const check = () => { const s = window.scrollY > window.innerHeight * 1.5; if (s !== shown) { shown = s; b.hidden = !s; } };
    window.addEventListener('scroll', check, { passive: true }); requestAnimationFrame(check);   // scrollY read at once forced a layout
    b.addEventListener('click', () => {
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      const m = document.getElementById('main'); if (m) m.focus({ preventScroll: true });
    });
  })();

  // ── Page transitions ────────────────────────────────────────────────────────
  // A link opens at once. Until 21 Dec 2026 every click was held for 180 ms while the page faded out, and the next
  // page faded in when this script ran (on pages that load it deferred: after they had already been drawn). The
  // change of page is now the browser's own cross-fade (@view-transition in shared.css) where it has one.
  window.addEventListener('pageshow', function() {
    document.body.classList.remove('page-leaving');
    document.body.style.overflow = '';
    document.body.style.pointerEvents = '';
    document.querySelectorAll('.modal-overlay').forEach(function(el) {
      // close a modal left open across navigation, without pinning an inline display:none that would stop
      // class-based modals (community's share form opens with .is-open) from ever opening again
      el.classList.remove('is-open', 'closing');
      if (el.style.display && el.style.display !== 'none') el.style.display = 'none';
    });
  });

  // ── Hamburger ───────────────────────────────────────────────────────────────
  (function() {
    const btn = document.getElementById('nav-hamburger');
    const drop = document.getElementById('nav-dropdown');
    function closeMenu() {
      drop.classList.remove('open');
      btn.textContent = '☰';
      btn.setAttribute('aria-expanded', 'false');
    }
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const open = drop.classList.toggle('open');
      btn.textContent = open ? '✕' : '☰';
      btn.setAttribute('aria-expanded', String(open));
      if (open) { const first = drop.querySelector('.nav-dropdown-link'); if (first) first.focus(); }
    });
    drop.querySelectorAll('.nav-dropdown-link').forEach(link => link.addEventListener('click', closeMenu));
    document.addEventListener('click', e => {
      if (drop.classList.contains('open') && !drop.contains(e.target)) closeMenu();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && drop.classList.contains('open')) { closeMenu(); btn.focus(); }
    });
  })();

  // ── Skip link target: the page's <main>, or the first content element after the nav ──
  (function() {
    let main = document.getElementById('main') || document.querySelector('main');
    if (!main) {
      main = document.getElementById('site-nav').nextElementSibling;
      while (main && /^(SCRIPT|STYLE|NOSCRIPT)$/.test(main.tagName)) main = main.nextElementSibling;
    }
    if (!main) return;
    if (!main.id) main.id = 'main';
    else document.querySelector('.skip-link').setAttribute('href', '#' + main.id);
    if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
  })();

  // ── Nav scroll ──────────────────────────────────────────────────────────────
  window.addEventListener('scroll', () => {
    document.getElementById('site-nav').classList.toggle('scrolled', window.scrollY > 80);
  });

  // ── Contact: a page of its own (/contact); old callers of the modal go there ──
  window.openContactModal = function () { location.href = '/contact'; };

  // ── Desktop dropdown groups (hover + click + keyboard nav) ──────────────────
  (function() {
    var wraps = Array.prototype.slice.call(document.querySelectorAll('.nav-group-wrap'));
    var timers = wraps.map(function() { return null; });

    function closeAll() {
      wraps.forEach(function(w, i) {
        clearTimeout(timers[i]); timers[i] = null;
        w.classList.remove('open');
        var b = w.querySelector('.nav-parent-btn');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
    }

    wraps.forEach(function(wrap, i) {
      var btn  = wrap.querySelector('.nav-parent-btn');
      var menu = wrap.querySelector('.nav-group-menu');
      if (!btn || !menu) return;

      // a panel stays on the screen: centred under its button, moved in by as much as it would stick out
      function place() {
        menu.style.marginLeft = '0px';
        var r = menu.getBoundingClientRect(), vw = document.documentElement.clientWidth, dx = 0;
        if (r.right > vw - 12) dx = vw - 12 - r.right;
        if (r.left + dx < 12) dx = 12 - r.left;
        if (dx) menu.style.marginLeft = Math.round(dx) + 'px';
      }
      // a panel the pointer opened on its way to the button is kept open by the click that follows: until 31 Oct 2026
      // the click closed it again at once, so a menu clicked with a mouse (or tapped on a tablet wide enough for the
      // bar, which sends mouseenter before the click) only flashed. A second click closes it.
      var hoverOpened = false;
      wrap.addEventListener('mouseenter', function() {
        clearTimeout(timers[i]);
        // the menus stand side by side: entering one closes the others at once
        wraps.forEach(function(w, j) { if (j !== i && w.classList.contains('open')) { clearTimeout(timers[j]); timers[j] = null; w.classList.remove('open'); var b2 = w.querySelector('.nav-parent-btn'); if (b2) b2.setAttribute('aria-expanded', 'false'); } });
        if (!wrap.classList.contains('open')) hoverOpened = true;
        wrap.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        place();
      });
      wrap.addEventListener('mouseleave', function() {
        timers[i] = setTimeout(function() {
          wrap.classList.remove('open');
          btn.setAttribute('aria-expanded', 'false');
          timers[i] = null; hoverOpened = false;
        }, 300);
      });

      btn.addEventListener('click', function(e) {
        var isOpen = wrap.classList.contains('open');
        e.stopPropagation();
        if (isOpen && hoverOpened) { hoverOpened = false; return; }
        closeAll();
        if (!isOpen) {
          wrap.classList.add('open');
          btn.setAttribute('aria-expanded', 'true');
          place();
          hoverOpened = false;
        }
      });

      btn.addEventListener('keydown', function(e) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          wrap.classList.add('open');
          btn.setAttribute('aria-expanded', 'true');
          place();
          var first = menu.querySelector('a, button');
          if (first) first.focus();
        } else if (e.key === 'Escape') { closeAll(); }
      });

      var items = Array.prototype.slice.call(menu.querySelectorAll('a, button'));
      items.forEach(function(item, idx) {
        item.addEventListener('keydown', function(e) {
          if (e.key === 'ArrowDown') { e.preventDefault(); if (items[idx + 1]) items[idx + 1].focus(); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); if (idx === 0) btn.focus(); else items[idx - 1].focus(); }
          else if (e.key === 'Escape') { closeAll(); btn.focus(); }
        });
      });
    });

    document.addEventListener('click', function(e) {
      if (!e.target.closest('.nav-group-wrap')) closeAll();
    });
  })();

  // ── Footer newsletter form ────────────────────────────────────────────────────
  (function() {
    var form = document.getElementById('footer-nl-form');
    if (!form) return;
    form.addEventListener('submit', function(e) {
      e.preventDefault();
      var email = document.getElementById('footer-nl-email').value.trim();
      if (!isValidEmail(email)) return;
      var btn = form.querySelector('button'), msg = document.getElementById('footer-nl-msg');
      btn.disabled = true;
      subscribeNewsletter(email, 'footer').then(function() {
        try { localStorage.setItem('epoch-nl', '1'); } catch (e2) {}
        msg.textContent = 'Subscribed!'; msg.style.color = 'var(--success)';
        msg.style.display = 'block';
        form.style.display = 'none';
      }).catch(function() {
        btn.disabled = false;
        msg.textContent = 'That did not go through. Please try again.'; msg.style.color = 'var(--error)';
        msg.style.display = 'block';
      });
    });
  })();

  // ── A word from the past: the ✦ in the footer reveals a rotating quotation ───
  (function () {
    var QUOTES = [
      ['Those who cannot remember the past are condemned to repeat it.', 'George Santayana'],
      ['The past resembles the future more than one drop of water resembles another.', 'Ibn Khaldun'],
      ['History is the witness that testifies to the passing of time.', 'Cicero'],
      ['Great deeds are usually wrought at great risks.', 'Herodotus'],
      ['The secret of happiness is freedom, the secret of freedom is courage.', 'Thucydides'],
      ['Loss is nothing else but change, and change is Nature’s delight.', 'Marcus Aurelius'],
      ['The more corrupt the state, the more numerous the laws.', 'Tacitus'],
      ['Those who know how to win are much more numerous than those who know how to make proper use of their victories.', 'Polybius'],
      ['A man has only one death. It may be as weighty as Mount Tai or as light as a goose feather.', 'Sima Qian'],
      ['Study the past if you would define the future.', 'Confucius'],
      ['History is little more than the register of the crimes, follies, and misfortunes of mankind.', 'Edward Gibbon'],
      ['We owe respect to the living; to the dead we owe only truth.', 'Voltaire'],
      ['People will not look forward to posterity, who never look backward to their ancestors.', 'Edmund Burke'],
      ['Whoever wishes to foresee the future must consult the past.', 'Niccolò Machiavelli'],
      ['The two most powerful warriors are patience and time.', 'Leo Tolstoy'],
      ['The Moving Finger writes; and, having writ, moves on.', 'Omar Khayyám'],
      ['Every epoch is immediate to God.', 'Leopold von Ranke'],
      ['What experience and history teach is this — that peoples and governments have never learned anything from history.', 'G. W. F. Hegel']
    ];
    var btn = document.getElementById('footer-quote-btn'), out = document.getElementById('footer-quote');
    if (!btn || !out) return;
    var day = Math.floor(Date.now() / 86400000), i = day % QUOTES.length, shown = false;
    btn.addEventListener('click', function () {
      if (shown) i = (i + 1) % QUOTES.length;   // another click, another voice
      var q = QUOTES[i];
      out.innerHTML = '“' + escHtml(q[0]) + '” <span class="footer-quote-by">— ' + escHtml(q[1]) + '</span>';
      out.hidden = false; shown = true;
      btn.setAttribute('aria-expanded', 'true');
    });
  })();
}

// The service worker (sw.js, Nov 2026): pages read before open without a connection, and repeat visits come from the
// device on the slow line to the host. Registered after the page has loaded and gone idle, never on a page served from a
// file or another host; with it the web app manifest, so the site can be installed (added to a home screen).
(function () {
  if (!('serviceWorker' in navigator) || location.protocol !== 'https:' || location.hostname !== 'the-epoch-institute.org') return;
  function go() {
    try {
      if (!document.querySelector('link[rel="manifest"]')) { var l = document.createElement('link'); l.rel = 'manifest'; l.href = '/manifest.json'; document.head.appendChild(l); }
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    } catch (e) {}
  }
  function idle() { if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 4000 }); else setTimeout(go, 1500); }
  if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle);
})();
