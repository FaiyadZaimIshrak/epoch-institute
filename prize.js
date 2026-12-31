// /language-research-prize: the two forms of the Language Research Prize 2027 (the page is written by scripts/tools/make-prize.js, which
// stamps this file's ?v=). The page's own inline script has already put today's stage on <main> (pz-s-<stage>), and the
// stylesheet shows the form that is open; without scripts both forms post straight to /send.php, which decides.
// Here: the live count of the abstract, the guardian's fields for Young Scholars, the checks before sending, a photo of
// an ID made smaller before it leaves the device, and what is said afterwards. Every word shown comes from the page
// (#pz-words), so the wording lives in one place. /send.php refuses a form outside its days whatever this file does.
(function () {
  'use strict';
  var main = document.getElementById('main'), wordsEl = document.getElementById('pz-words');
  if (!main || !wordsEl) return;
  var W; try { W = JSON.parse(wordsEl.textContent); } catch (e) { return; }
  var RESEARCH = 'research@the-epoch-institute.org';
  var $ = function (id) { return document.getElementById(id); };
  var fill = function (s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] === undefined ? m : o[k]; }); };
  var words = function (s) { s = s.trim(); return s ? s.split(/\s+/).length : 0; };
  var isEmail = function (s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s); };
  var ext = function (n) { var m = /\.([A-Za-z0-9]+)$/.exec(n || ''); return m ? m[1].toLowerCase() : ''; };
  // the day asked for in the address (a preview): passed on only to the local test server, which alone honours it
  var previewDay = /[?&]prizeday=(\d{4}-\d\d-\d\d)/.exec(location.search), local = location.hostname === 'localhost';

  function setErr(id, msg) {
    var e = $(id + '-err'), f = $(id);
    if (e) { e.textContent = msg || ''; e.hidden = !msg; }
    if (f && f.classList) { f.classList.toggle('form-input-error', !!msg); if (msg) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid'); }
    return !msg;
  }
  function picked(form, name) { var r = form.querySelector('input[name="' + name + '"]:checked'); return r ? r.value : ''; }

  // a photograph of an ID: at most 1,600 px on its longer side, as a JPEG, so a phone's 5 MB picture is about 0.3 MB.
  // A PDF, a small picture, or a browser that cannot do it: the file as it is.
  function smaller(file) {
    return new Promise(function (resolve) {
      if (!/^image\/(jpeg|png)$/.test(file.type) || !window.URL || !URL.createObjectURL) return resolve(file);
      var img = new Image(), url = URL.createObjectURL(file);
      img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      img.onload = function () {
        try {
          var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, 1600 / Math.max(w, h));
          if (k === 1 && file.size <= 700 * 1024) { URL.revokeObjectURL(url); return resolve(file); }
          var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url);
          c.toBlob(function (b) { resolve(b && b.size < file.size ? new File([b], 'proof-of-age.jpg', { type: 'image/jpeg' }) : file); }, 'image/jpeg', 0.85);
        } catch (e) { URL.revokeObjectURL(url); resolve(file); }
      };
      img.src = url;
    });
  }

  function send(form, fd, go, label, errId, done) {
    go.disabled = true; go.textContent = W.sending; setErr(errId.replace(/-err$/, ''), '');
    var fail = function (msg) { var e = $(errId); e.textContent = msg; e.hidden = false; go.disabled = false; go.textContent = label; try { e.scrollIntoView({ block: 'nearest' }); } catch (x) {} };
    if (previewDay && local) fd.append('_prizeday', previewDay[1]);
    fetch('/send.php', { method: 'POST', headers: { 'Accept': 'application/json' }, body: fd }).then(function (r) {
      return r.json().then(function (j) { return { ok: r.ok && j && j.ok, j: j || {} }; }, function () { return { ok: false, j: {} }; });
    }).then(function (x) {
      if (!x.ok) return fail((x.j.error ? x.j.error + ' ' : '') + (x.j.error && x.j.error.indexOf(RESEARCH) >= 0 ? '' : W.err.tail));
      done(x.j.ref || '');
    }).catch(function () { fail(W.err.net); });
  }
  function thank(form, boxId, title, text) {
    var box = $(boxId); form.hidden = true;
    box.querySelector('.ct-done-title').textContent = title; box.querySelector('.ct-done-text').textContent = text;
    box.hidden = false; try { box.focus(); box.scrollIntoView({ block: 'center' }); } catch (e) {}
  }

  // ── registration ──────────────────────────────────────────────────────────────────────────────────────────────────
  var reg = $('pz-reg');
  if (reg) {
    var abs = $('pzr-abstract'), cnt = $('pzr-count');
    var count = function () { var n = words(abs.value); cnt.textContent = fill(W.reg.count, { n: n }); cnt.classList.toggle('is-over', n > 300); return n; };
    abs.addEventListener('input', count); count();
    var young = function () { var y = picked(reg, 'category') === 'young'; reg.classList.toggle('is-young', y); return y; };
    reg.addEventListener('change', function (e) { if (e.target && e.target.name === 'category') young(); }); young();
    reg.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (id) { return $(id).value.trim(); }, ok = true, first = null, bad = function (id, msg) { if (!setErr(id, msg)) { ok = false; first = first || $(id) || $(id + '-err'); } };
      bad('pzr-name', v('pzr-name') ? '' : W.err.name);
      bad('pzr-email', isEmail(v('pzr-email')) ? '' : W.err.email);
      bad('pzr-country', v('pzr-country') ? '' : W.err.country);
      bad('pzr-category', picked(reg, 'category') ? '' : W.err.category);
      bad('pzr-track', v('pzr-track') ? '' : W.err.track);
      bad('pzr-title', v('pzr-title') ? '' : W.err.title);
      var n = count(); bad('pzr-abstract', !n ? W.err.abstract : n > 300 ? fill(W.err.long, { n: n }) : '');
      var idf = $('pzr-id').files && $('pzr-id').files[0];
      bad('pzr-id', !idf ? W.err.id : ['jpg', 'jpeg', 'png', 'pdf'].indexOf(ext(idf.name)) < 0 ? W.err.idType : '');
      var y = young();
      if (y) {
        bad('pzr-gname', v('pzr-gname') ? '' : W.err.gName);
        bad('pzr-gemail', !isEmail(v('pzr-gemail')) ? W.err.gEmail : v('pzr-gemail').toLowerCase() === v('pzr-email').toLowerCase() ? W.err.gSame : '');
        bad('pzr-consent', $('pzr-consent').checked ? '' : W.err.consent);
      } else { setErr('pzr-gname', ''); setErr('pzr-gemail', ''); setErr('pzr-consent', ''); }
      bad('pzr-declare', $('pzr-declare').checked ? '' : W.err.declare);
      if (!ok) { setErr('pzr', W.err.fix); try { first.focus(); } catch (x) {} return; }
      var go = $('pzr-go'); go.disabled = true; go.textContent = W.sending;
      smaller(idf).then(function (f) {
        if (f.size > 5 * 1024 * 1024) { go.disabled = false; go.textContent = W.reg.submit; setErr('pzr-id', W.err.idBig); return; }
        var fd = new FormData(reg); fd.delete('id'); fd.append('id', f, f.name);
        if (!y) { fd.delete('guardian_name'); fd.delete('guardian_email'); fd.delete('guardian_consent'); }
        var email = v('pzr-email');
        send(reg, fd, go, W.reg.submit, 'pzr-err', function (ref) { thank(reg, 'pzr-done', W.reg.doneTitle, fill(W.reg.doneText, { ref: ref, email: email })); });
      });
    });
  }

  // ── the paper ─────────────────────────────────────────────────────────────────────────────────────────────────────
  var pap = $('pz-pap');
  if (pap) {
    pap.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (id) { return $(id).value.trim(); }, ok = true, first = null, bad = function (id, msg) { if (!setErr(id, msg)) { ok = false; first = first || $(id) || $(id + '-err'); } };
      bad('pzp-email', isEmail(v('pzp-email')) ? '' : W.err.email);
      bad('pzp-title', v('pzp-title') ? '' : W.err.title);
      bad('pzp-category', picked(pap, 'category') ? '' : W.err.category);
      bad('pzp-track', v('pzp-track') ? '' : W.err.track);
      var f = $('pzp-file').files && $('pzp-file').files[0];
      bad('pzp-file', !f ? W.err.file : ['docx', 'pdf'].indexOf(ext(f.name)) < 0 ? W.err.fileType : f.size > 10 * 1024 * 1024 ? W.err.fileBig : '');
      bad('pzp-declare', $('pzp-declare').checked ? '' : W.err.declare);
      if (!ok) { setErr('pzp', W.err.fix); try { first.focus(); } catch (x) {} return; }
      var email = v('pzp-email');
      send(pap, new FormData(pap), $('pzp-go'), W.paper.submit, 'pzp-err', function (ref) { thank(pap, 'pzp-done', W.paper.doneTitle, fill(W.paper.doneText, { ref: ref, email: email })); });
    });
  }
  window.epochPrize = { stage: main.getAttribute('data-stage'), day: main.getAttribute('data-day'), words: words, smaller: smaller };
})();
