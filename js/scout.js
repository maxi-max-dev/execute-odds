/* Presentation rules. The official view never substitutes a sample for missing data. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./model.js'));
  else root.Scout = factory(root.ExecModel);
})(typeof self === 'undefined' ? this : self, function (M) {
  'use strict';
  function teamId(value, choices) {
    // An unselected HTML select has value ''. Zero is a real exported team ID.
    if (typeof value !== 'string' || !/^(0|[1-9][0-9]*)$/.test(value)) return null;
    const id = Number(value);
    return Number.isSafeInteger(id) && choices.some(t => t.i === id) ? id : null;
  }
  function opponents(teams, myId) {
    const me = teams.find(t => t.i === myId);
    if (!me) return [];
    return teams.filter(t => t.i !== myId && t.pool.some(p => me.pool.includes(p)));
  }
  function accept(data, mode) {
    if (!['official','sample'].includes(mode) || !data?.meta?.config) return false;
    if (mode === 'sample' ? data.meta.synthetic !== true : data.meta.synthetic !== undefined) return false;
    const { teams, maps } = data.meta;
    return Array.isArray(teams) && teams.length > 1 && Array.isArray(maps) && maps.length > 0 &&
      teams.every(t => Number.isSafeInteger(t?.i) && t.i >= 0) &&
      new Set(teams.map(t => t.i)).size === teams.length && maps.every(m => typeof m === 'string' && m.trim());
  }
  function getMap(data, map) {
    const s = data.sigs?.[map], d = data.defence?.[map], g = data.maps?.[map];
    if (!data.meta.maps.includes(map) || s?.map !== map || d?.map !== map ||
        !s.base?.[0] || !s.sigs?.length || !g?.bounds || !d.teams) return null;
    return { s, d, g };
  }
  function picks(s, def, cfg) {
    const both = M.recommend(s, def, cfg, {tier:2,top:3});
    if (both.recs.length) return {...both,tier:2};
    return {...M.recommend(s, def, cfg, {tier:1,top:3}),tier:1};
  }
  function rows(s, tier, index, cfg) {
    const group = index == null;
    const b = group ? s.base : s.team_base[index];
    const baseline = b && b[0] >= cfg.min_n_signature ? b[1]/b[0] : null;
    const entries = [];
    for (const sig of s.sigs) {
      if (sig.tier !== tier) continue;
      const stats = group ? [sig.n,sig.w,sig.p,sig.fk] : sig.teams[index];
      if (!stats?.[0]) continue;
      const [n,w,p,fk] = stats, ok = n >= cfg.min_n_signature;
      entries.push({key:sig.key,n,win:ok?w/n:null,plant:ok?p/n:null,fk:ok?fk/n:null,
        diff:ok && baseline!=null ? w/n-baseline : null,
        verdict:ok && baseline!=null ? M.verdict(w,n,baseline,cfg) : 'insufficient'});
    }
    return {entries,baseline,total:b?.[0] || 0};
  }
  function response(s, index, cfg) {
    return s.sigs.filter(sig => sig.tier === 2 && sig.teams[index]?.[0] >= 3)
      .sort((a,b)=>b.teams[index][0]-a.teams[index][0]).slice(0,4).map(sig=>{
        const [n,w]=sig.teams[index];
        const best=Object.entries(sig.cls).filter(([,v])=>v[0]>=cfg.min_n_matchup)
          .sort((a,b)=>a[1][1]/a[1][0]-b[1][1]/b[1][0])[0];
        return {sig,n,rate:n>=cfg.min_n_signature?w/n:null,
          pooled:sig.n>=cfg.min_n_signature?sig.w/sig.n:null,best};
      });
  }
  return {accept,teamId,opponents,getMap,picks,rows,response};
});
