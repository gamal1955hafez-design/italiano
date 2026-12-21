
(function () {
  var ctx = null, cache = {}, src = null, current = null;
  var BASE = (function () {
    var el = document.currentScript || document.querySelector('script[src$="app.js"]');
    if (!el || !el.src) return '';
    return el.src.replace(/assets\/app\.js.*$/, '');
  })();

  function stop() {
    if (src) { try { src.stop(); } catch (e) {} src = null; }
    if (current) { current.removeAttribute('data-active'); current = null; }
  }

  function mark(btn, on) {
    if (!btn) return;
    if (on) { btn.setAttribute('data-active', 'true'); }
    else { btn.removeAttribute('data-active'); }
  }

  function play(btn) {
    var slug = btn.getAttribute('data-audio');
    if (!slug) return;
    var already = btn.getAttribute('data-active') === 'true';
    stop();
    if (already) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
    mark(btn, true); current = btn;
    var go = function (buf) {
      if (src) { try { src.stop(); } catch (e) {} }
      src = ctx.createBufferSource();
      src.buffer = buf; src.connect(ctx.destination);
      src.onended = function () { mark(btn, false); if (current === btn) current = null; };
      src.start();
    };
    if (cache[slug]) { go(cache[slug]); return; }
    var url = BASE + 'assets/audio/' + slug + '.mp3';
    fetch(url).then(function (r) { if (!r.ok) throw new Error('audio'); return r.arrayBuffer(); })
      .then(function (b) { return ctx.decodeAudioData(b); })
      .then(function (buf) { cache[slug] = buf; go(buf); })
      .catch(function () { mark(btn, false); });
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-audio]');
    if (btn) { play(btn); return; }

    var opt = e.target.closest('.it-opt');
    if (opt) {
      var item = opt.closest('.it-quiz-item');
      var quiz = opt.closest('.it-quiz');
      if (!item || !quiz) return;
      if (quiz.getAttribute('data-mode') === 'test') {
        if (item.getAttribute('data-locked') === 'true') return;
        item.querySelectorAll('.it-opt').forEach(function (b) { b.removeAttribute('data-picked'); });
        opt.setAttribute('data-picked', 'true');
        item.setAttribute('data-picked-item', 'true');
        var done = quiz.querySelectorAll('.it-quiz-item[data-picked-item]').length;
        var testRoot = quiz.closest('.pf-test');
        if (testRoot) {
          testRoot.querySelectorAll('.pf-count').forEach(function (c) { c.textContent = done; });
          var revealBtn = testRoot.querySelector('[data-role="reveal"]');
          if (revealBtn && !revealBtn.hidden) revealBtn.disabled = done < quiz.querySelectorAll('.it-quiz-item').length;
        }
        return;
      }
      if (item.getAttribute('data-answered') === 'true') return;
      item.setAttribute('data-answered', 'true');
      var answer = parseInt(item.getAttribute('data-answer'), 10);
      var picked = parseInt(opt.getAttribute('data-opt'), 10);
      item.querySelectorAll('.it-opt').forEach(function (b, i) {
        var st = 'dim';
        if (i === answer) st = 'right';
        else if (i === picked) st = 'wrong';
        b.setAttribute('data-state', st);
      });
      var fb = item.querySelector('.it-feedback');
      var verdict = fb.querySelector('.pf-verdict');
      var why = fb.querySelector('.pf-why');
      verdict.innerHTML = (picked === answer) ? 'إجابة صحيحة.'
        : 'الصحيح: <span class="ltr" dir="ltr" lang="it">' + item.querySelectorAll('.it-opt')[answer].textContent + '</span>';
      why.textContent = item.getAttribute('data-why');
      fb.hidden = false;
      fb.setAttribute('data-tone', picked === answer ? 'right' : 'wrong');
      return;
    }

    var act = e.target.closest('[data-role]');
    if (!act) return;
    var role = act.getAttribute('data-role');
    var root = act.closest('.pf-test');
    if (!root) return;
    var quiz = root.querySelector('.it-quiz');
    var items = root.querySelectorAll('.it-quiz-item');
    if (role === 'reveal') {
      var score = 0;
      items.forEach(function (item) {
        var picked = item.querySelector('.it-opt[data-picked="true"]');
        var answer = parseInt(item.getAttribute('data-answer'), 10);
        var chosen = picked ? parseInt(picked.getAttribute('data-opt'), 10) : -1;
        if (chosen === answer) score += 1;
        item.setAttribute('data-locked', 'true');
        item.querySelectorAll('.it-opt').forEach(function (b, i) {
          var st = 'dim';
          if (i === answer) st = 'right';
          else if (b === picked) st = 'wrong';
          b.setAttribute('data-state', st);
        });
        var fb = item.querySelector('.it-feedback');
        fb.querySelector('.pf-verdict').innerHTML = (chosen === answer) ? 'إجابة صحيحة.'
          : 'الصحيح: <span class="ltr" dir="ltr" lang="it">' + item.querySelectorAll('.it-opt')[answer].textContent + '</span>';
        fb.querySelector('.pf-why').textContent = item.getAttribute('data-why');
        fb.hidden = false;
        fb.setAttribute('data-tone', chosen === answer ? 'right' : 'wrong');
      });
      var sc = root.querySelector('.pf-score');
      sc.textContent = score + ' / ' + items.length;
      sc.hidden = false;
      var res = root.querySelector('.pf-test-result');
      res.textContent = 'نتيجتك ' + score + ' من ' + items.length + '. ' +
        (score === items.length ? 'ممتاز، أتقنت الوحدة.' : (score >= items.length - 2 ? 'جيد جداً، راجع الأسئلة التي أخطأت فيها.' : 'راجع الدرس ثم أعد الاختبار.'));
      res.hidden = false;
      act.hidden = true;
      root.querySelector('[data-role="reset"]').hidden = false;
      return;
    }
    if (role === 'reset') {
      items.forEach(function (item) {
        item.removeAttribute('data-locked');
        item.removeAttribute('data-picked-item');
        item.querySelectorAll('.it-opt').forEach(function (b) { b.removeAttribute('data-state'); b.removeAttribute('data-picked'); });
        var fb = item.querySelector('.it-feedback');
        fb.hidden = true;
      });
      root.querySelectorAll('.pf-count').forEach(function (c) { c.textContent = '0'; });
      root.querySelector('.pf-score').hidden = true;
      root.querySelector('.pf-test-result').hidden = true;
      act.hidden = true;
      root.querySelector('[data-role="reveal"]').hidden = false;
    }
  });

  // enable/disable the reveal button as answers come in
  document.addEventListener('click', function () {
    var root = document.querySelector('.pf-test');
    if (!root) return;
    var quiz = root.querySelector('.it-quiz');
    var answered = 0;
    quiz.querySelectorAll('.it-quiz-item').forEach(function (item) {
      if (item.querySelector('.it-opt[data-picked="true"]')) answered += 1;
    });
    var reveal = root.querySelector('[data-role="reveal"]');
    if (reveal && !reveal.hidden) reveal.disabled = answered < quiz.querySelectorAll('.it-quiz-item').length;
  });
})();
