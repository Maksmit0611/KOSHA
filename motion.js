/* KOSHA motion pass — count-up on money/distance figures (synthetic demo data).
   Reads each figure's final rendered value, animates 0 -> value, then restores the
   exact original markup. Skipped entirely under prefers-reduced-motion. Per-element
   guard lets a late app.js render be picked up on a later pass. No app logic touched. */
(function () {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var FIGURE_IDS = ['heroDeductions', 'allKm', 'allKmValue', 'fuelSpend', 'approvedTravel'];

  function countEl(el) {
    if (el.dataset.koshaCounted) return;
    var html = el.innerHTML;
    var m = html.match(/\d[\d,]*(\.\d+)?/);
    if (!m) return;
    var raw = m[0];
    var target = parseFloat(raw.replace(/,/g, ''));
    if (!isFinite(target) || target === 0) return; // 0 = not rendered yet; retry next pass
    el.dataset.koshaCounted = '1';

    var decimals = raw.indexOf('.') >= 0 ? raw.split('.')[1].length : 0;
    var comma = raw.indexOf(',') >= 0;
    var pre = html.slice(0, m.index);
    var post = html.slice(m.index + raw.length);
    var dur = 900, start = 0, lastWritten = '';

    function fmt(v) {
      var s = v.toFixed(decimals);
      if (comma) {
        var p = s.split('.');
        p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        s = p.join('.');
      }
      return s;
    }
    function step(t) {
      // Abort if an external render replaced our content mid-flight; the next
      // kosha:changed pass will restart the count-up against the new target.
      if (lastWritten && el.innerHTML !== lastWritten) { delete el.dataset.koshaCounted; return; }
      if (!start) start = t;
      var p = Math.min(1, (t - start) / dur);
      var e = 1 - Math.pow(1 - p, 3); // ease-out cubic
      var next = pre + fmt(target * e) + post;
      el.innerHTML = next;
      lastWritten = next;
      if (p < 1) requestAnimationFrame(step);
      else { el.innerHTML = html; delete el.dataset.koshaCounted; }
    }
    requestAnimationFrame(step);
  }

  function run() {
    FIGURE_IDS.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) countEl(el);
    });
    document.querySelectorAll('.kpi-value').forEach(countEl);
  }

  // app.js may render at top level or on DOMContentLoaded; cover both plus a fallback pass.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { requestAnimationFrame(run); });
  } else {
    requestAnimationFrame(run);
  }
  window.addEventListener('load', function () { setTimeout(run, 60); });
  // Re-run on every ledger change (edit, delete, import, year toggle). Debounce so a
  // burst of writes only produces one count-up pass against the final value.
  var pending = null;
  window.addEventListener('kosha:changed', function () {
    clearTimeout(pending);
    pending = setTimeout(run, 60);
  });
})();
