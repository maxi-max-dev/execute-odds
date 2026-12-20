/* Pure model code: shrinkage, verdicts, defence mix and execute recommendations.
 * Works in the browser (window.ExecModel) and in node (module.exports) so it can be unit-tested. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ExecModel = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CAT_LABEL = { smoke: 'Smoke', flash: 'Flash', recon: 'Recon', molly: 'Molly/Stall', sentinel: 'Trap/Sentinel' };

  // stats arrays are [n, wins, plants, firstKills]
  function shrink(wins, n, base, k) { return (wins + k * base) / (n + k); }

  function verdict(wins, n, base, cfg) {
    if (n < cfg.min_n_signature) return 'insufficient';
    const p = wins / n;
    const se = Math.sqrt(Math.max(base * (1 - base), 1e-9) / n);
    const z = (p - base) / se;
    const sh = shrink(wins, n, base, cfg.shrink_k);
    if (z >= 1.64 && sh - base >= cfg.strong_diff / 2) return 'STRONG';
    if (z <= -1.64 && base - sh >= cfg.strong_diff / 2) return 'WEAK';
    return 'NEUTRAL';
  }

  /** Where this execute usually ends: the most common plant site and its share of plants. */
  function modalSite(sig) {
    const e = Object.entries(sig.sites || {}).sort((a, b) => b[1] - a[1])[0];
    if (!e || !sig.p) return null;
    return { site: e[0], n: e[1], share: e[1] / sig.p };
  }

  function pct(x) { return x == null ? '—' : Math.round(x * 100) + '%'; }

  /** Opponent defence mix: {cls: share}, total snapshots n. */
  function defenceMix(def) {
    if (!def) return { n: 0, mix: {} };
    const tot = Object.values(def.cls || {}).reduce((a, b) => a + b, 0);
    const mix = {};
    for (const [c, v] of Object.entries(def.cls || {})) mix[c] = v / tot;
    return { n: tot, mix };
  }

  /** Expected win/plant rate of one signature against a defence mix, with n-gated per-class estimates. */
  function expected(sig, mix, classBase, cfg) {
    const k = cfg.shrink_k;
    const overallW = shrink(sig.w, sig.n, classBase.all[1] / classBase.all[0], k);
    const overallP = shrink(sig.p, sig.n, classBase.all[2] / classBase.all[0], k);
    let w = 0, p = 0, covered = 0, used = [];
    const classes = Object.keys(mix);
    if (!classes.length) return { win: overallW, plant: overallP, covered: 0, used: [] };
    for (const c of classes) {
      const s = sig.cls[c];
      const cb = classBase.cls[c];
      if (s && s[0] >= cfg.min_n_matchup && cb) {
        w += mix[c] * shrink(s[1], s[0], cb[1] / cb[0], k);
        p += mix[c] * shrink(s[2], s[0], cb[2] / cb[0], k);
        covered += mix[c];
        used.push({ cls: c, n: s[0], win: s[1] / s[0], share: mix[c] });
      } else {
        w += mix[c] * overallW;
        p += mix[c] * overallP;
      }
    }
    return { win: w, plant: p, covered, used };
  }

  /**
   * Rank executes for `mapData` (sigs/<map>.json) against the opponent's defence record `def`.
   * Returns {recs:[...], avoid:{...}|null, mix}.
   */
  function recommend(mapData, def, cfg, opts) {
    opts = opts || {};
    const baseAll = mapData.base;
    const classBase = { all: baseAll, cls: mapData.classes };
    const { n: defN, mix } = defenceMix(def);
    const mixOk = defN >= cfg.min_n_defence;
    const useMix = mixOk ? mix : {};
    const baseline = baseAll[1] / baseAll[0];
    const cands = [];
    for (const s of mapData.sigs) {
      const ms = modalSite(s);
      if (s.n < cfg.min_n_signature || !ms || s.p / s.n < 0.3) continue;   // must actually plant often enough to name a site
      if (opts.tier && s.tier !== opts.tier) continue;
      const e = expected(s, useMix, classBase, cfg);
      cands.push({ sig: s, exp: e, raw: s.w / s.n, plantRate: s.p / s.n, fkRate: s.fk / s.n, baseline,
                   verdict: verdict(s.w, s.n, baseline, cfg), site: ms });
    }
    cands.sort((a, b) => b.exp.win - a.exp.win || b.sig.n - a.sig.n);
    const recs = [], seen = new Set();
    for (const c of cands) {
      // keep the list diverse: at most one execute per (site, first component)
      const key = c.site.site + '|' + c.sig.geom[0].cat + '@' + c.sig.geom[0].zone;
      if (seen.has(key)) continue;
      seen.add(key);
      recs.push(c);
      if (recs.length >= (opts.top || 3)) break;
    }
    let avoid = null;
    const worst = cands.filter(c => !recs.includes(c)).sort((a, b) => a.exp.win - b.exp.win)[0];
    if (worst && worst.exp.win < baseline) avoid = worst;
    return { recs, avoid, mix: useMix, defN, mixOk, baseline };
  }

  /** Coach-readable one-liner. */
  function sentence(c) {
    const parts = c.sig.geom.map(g => CAT_LABEL[g.cat] + ' on ' + g.zone);
    return parts.join(' + ') + (c.site ? ', then plant ' + c.site.site : '');
  }

  return { shrink, verdict, modalSite, pct, defenceMix, expected, recommend, sentence, CAT_LABEL };
});
