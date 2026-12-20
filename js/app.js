(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const mode=document.documentElement.dataset.mode, sample=mode==='sample';
  const M=window.ExecModel, S=window.Scout, D=sample?window.EXEC_SAMPLE:window.EXEC_DATA;
  if (sample) {
    $('source').textContent='SAMPLE   /   Synthetic data';
    document.title='Execute Odds · Synthetic sample';
  }
  $('foot').textContent=sample?'SAMPLE · All teams, maps and rounds are fictional. For demonstration only.':'Aggregate scouting estimates. Not affiliated with Riot Games.';
  if (!M || !S?.accept(D,mode)) {
    $('failure').hidden=false; $('reset').disabled=true; return;
  }
  const {teams,maps,config:cfg}=D.meta;
  const byId=new Map(teams.map(t=>[t.i,t]));
  const h=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const title=m=>m[0].toUpperCase()+m.slice(1);
  const labels={'stack-A':'A stack','stack-B':'B stack','stack-C':'C stack',split:'Split'};
  const fmt=M.pct, precise=f=>(100*f).toFixed(1)+'%';
  const gap=(rate,base)=> {
    if (rate==null || base==null) return '—';
    const points=(Number((100*rate).toFixed(1))-Number((100*base).toFixed(1))).toFixed(1);
    return (points>0?'+':'')+points+' pts';
  };
  const line=s=>s.geom.map(g=>h(M.CAT_LABEL[g.cat])+' · '+h(g.zone)).join(' <em>+</em> ');
  const name=id=>h(byId.get(id)?.name || 'No team');
  const teamLabel=t=>t.name+(sample?'':' ('+t.pool.join('/')+')');
  const initial=teams.filter(t=>sample || /^Cloud9/.test(t.name));
  const mine=initial.length?initial:teams;
  const options=(id,list)=>$(id).replaceChildren(...list.map(([v,t])=>new Option(t,v)));
  const sideBtns=document.querySelectorAll('[data-side]');
  let state,record,focus,def;
  function opponents() {
    const list=S.opponents(teams,state.my);
    options('selOpp',list.map(t=>[t.i,teamLabel(t)]));
    if (!list.some(t=>t.i===state.opp)) state.opp=list[0]?.i ?? null;
    $('selOpp').value=String(state.opp);
  }
  function reset() {
    state={my:mine[0].i,opp:null,map:maps[0],side:'attack',self:false,key:null,sort:'n',dir:-1};
    options('selMy',mine.map(t=>[t.i,teamLabel(t)])); opponents();
    options('selMap',maps.map(m=>[m,title(m)+(S.getMap(D,m)?'':' · no rounds')]));
    $('selScope').value='all';$('selTier').value='2';
    $('chkHeat').checked=$('chkRays').checked=true;$('chkSelf').checked=false;
    document.querySelector('details').open=false;
    document.querySelector('.scroll').scrollLeft=0;
    render();window.scrollTo(0,0);
  }
  function render() {
    record=S.getMap(D,state.map);
    focus=state.self?state.my:state.opp;
    $('selOpp').disabled=state.self || state.opp==null;
    $('selScope').querySelector('[value="opp"]').disabled=state.opp==null;
    if (state.opp==null && $('selScope').value==='opp') $('selScope').value='all';
    for(const b of sideBtns) b.setAttribute('aria-pressed',String(b.dataset.side===state.side));
    const empty=!record || focus==null;
    $('empty').hidden=!empty;
    document.querySelector('main').hidden=$('tablePane').hidden=document.querySelector('details').hidden=empty;
    $('banner').hidden=true;
    if (empty) {
      state.key=null;def=null;
      $('emptyText').textContent=focus==null?'Select another team or enable Scout myself.':
        title(state.map)+' has no eligible rounds. Select a different map.';
      $('recover').hidden=focus==null || !maps.some(m=>S.getMap(D,m));
      $('habits').replaceChildren();$('recs').replaceChildren();document.querySelector('tbody').replaceChildren();
      draw();return;
    }
    def=record.d.teams[focus];
    const notes=[];
    if(state.self) notes.push('Self-scout · '+byId.get(focus).name+(state.side==='attack'?' is the defence being tested.':' is the attack being studied.'));
    if(!sample && record.s.sigs.some(s=>s.lowrate)) notes.push('Some positions have lower sampling frequency. Treat aim as a zone estimate.');
    $('banner').hidden=!notes.length;$('banner').textContent=notes.join(' ');
    $('mapTitle').textContent=title(state.map);
    habits();recommend();table();draw();
  }
  function habits() {
    let html='<div class="head"><h3>'+name(focus)+' · defence</h3><small>~20s · n='+ (def?.n||0)+'</small></div>';
    if(!def || def.n<cfg.min_n_defence) {
      $('habits').innerHTML=html+'<p>Need '+cfg.min_n_defence+' snapshots to show a setup mix or heat.</p>';return;
    }
    const cls=Object.entries(def.cls).sort((a,b)=>b[1]-a[1]);
    html+='<div class="bar">'+cls.map(([c,n])=>'<i class="'+h(c)+'" style="width:'+100*n/def.n+'%"></i>').join('')+'</div>';
    html+='<div class="mix">'+cls.map(([c,n])=>'<span title="'+n+' of '+def.n+' snapshots"><i class="'+h(c)+'"></i>'+h(labels[c])+' <b>'+fmt(n/def.n)+'</b> <small>('+n+')</small></span>').join('')+'</div>';
    const top=Object.entries(def.lab)[0];
    if(top) html+='<p>Most common · '+h(top[0])+' ('+top[1]+' setups)</p>';
    const holds=[];
    for (const [role,obj] of [['Sentinel',def.sent],['Operator',def.snip]]) {
      const total=Object.values(obj).reduce((a,b)=>a+b,0),entry=Object.entries(obj).sort((a,b)=>b[1]-a[1])[0];
      if(total>=cfg.min_n_defence) holds.push(role+' · '+h(entry[0])+' ('+entry[1]+'/'+total+')');
    }
    $('habits').innerHTML=html+'<p>'+holds.join(' &nbsp; / &nbsp; ')+'</p>';
  }
  function attackCard(c,i,avoid) {
    const s=c.sig, own=s.teams[state.my];
    const used=c.exp.used.map(x=>labels[x.cls]+' n='+x.n).join(' · ');
    const model=used?'Weighted estimate':'Overall estimate';
    const metrics=[['Round win',precise(c.raw)],['Plant',fmt(c.plantRate)],['First kill',fmt(c.fkRate)],['Baseline',precise(c.baseline)]];
    return '<button class="card '+(avoid?'avoid':'rec')+'" data-key="'+h(s.key)+'" aria-pressed="'+(s.key===state.key)+'">'+
      '<span class="cardHead"><b class="rank">'+(avoid?'Avoid':'0'+(i+1))+'</b><b>'+line(s)+'</b><strong>'+precise(c.exp.win)+'</strong></span>'+
      '<span class="sub"><span>Plant '+h(c.site.site)+' · n='+s.n+' rounds</span><span>'+model+' · '+gap(c.exp.win,c.baseline)+'</span></span>'+
      (s.key===state.key?'<span class="metrics">'+metrics.map(([l,v])=>'<span>'+l+'<b>'+v+'</b></span>').join('')+'</span>'+
       '<span class="why">All teams · '+s.w+'/'+s.n+' wins · '+s.p+' plants · '+c.site.n+' at '+h(c.site.site)+' · '+h(c.verdict)+
       '<br>'+name(state.my)+' used this '+(own?.[0]||0)+' times. '+(used?'Class evidence · '+h(used):'No eligible matchup sample.')+'</span>':'')+'</button>';
  }
  function recommend(keepSelection=false) {
    const attack=state.side==='attack',s=record.s;
    const result=attack?S.picks(s,def,cfg):null;
    const items=attack?[...result.recs,...(result.avoid?[result.avoid]:[])]:S.response(s,focus,cfg);
    if(!keepSelection && !items.some(c=>c.sig.key===state.key)) state.key=items[0]?.sig.key||null;
    let html='<div class="head"><h2>'+(attack?'Recommended executes':'Repeated attacks')+'</h2><small>'+(attack?'vs ':'by ')+name(focus)+'</small></div>';
    if(!items.length) html+='<p class="notice">'+(attack?'No call meets the sample, plant and site requirements.':'No two-part execute repeated three times on this map.')+'</p>';
    if(attack) {
      html+='<p>'+(result.mixOk?'Estimated win vs this defence':'Overall estimates · fewer than '+cfg.min_n_defence+' snapshots')+' · all teams'+(result.tier===1?' · single-part fallback':'')+'</p>';
      html+=items.map((c,i)=>attackCard(c,i,c===result.avoid)).join('');
    }else{
      html+='<p>All opponents · most frequent first</p>';
      html+=items.map(({sig,n,rate,pooled,best})=>'<button class="card" data-key="'+h(sig.key)+'" aria-pressed="'+(sig.key===state.key)+'"><b>'+line(sig)+'</b>'+
        '<span class="why">Team wins '+fmt(rate)+' (n='+n+') · All teams '+fmt(pooled)+' (n='+sig.n+')</span>'+
        '<span class="why">'+(best?'Lowest pooled attack win · '+h(labels[best[0]])+' '+fmt(best[1][1]/best[1][0])+' (n='+best[1][0]+')':'No eligible counter sample')+'</span></button>').join('');
    }
    if (attack && items.length) {
      const selected=items.find(c=>c.sig.key===state.key);
      if (selected) {
        const setup=Object.entries(def?.cls||{}).sort((a,b)=>b[1]-a[1])[0];
        const read=result.mixOk && setup ? h(labels[setup[0]])+' in '+setup[1]+' of '+result.defN+' setups. ' : 'Start with an average defence. ';
        const drill=selected===result.avoid?'Review the failed entries before committing to this call.':
          'Rehearse the '+h(selected.site.site)+' hit. Track the first duel and whether the spike goes down.';
        html+='<p class="drill"><b>Practice cue</b> &nbsp;'+read+drill+'</p>';
      } else html+='<p class="drill">The map now shows the selected table row.</p>';
    }
    $('recs').innerHTML=html;
  }
  function table() {
    const scope=$('selScope').value, index=scope==='my'?state.my:scope==='opp'?state.opp:null;
    const {entries,baseline,total}=S.rows(record.s,+$('selTier').value,index,cfg);
    $('tblSub').textContent=(index==null?'All teams':byId.get(index).name)+' · baseline '+(baseline==null?'—':precise(baseline))+' · '+total+' attack rounds';
    const k=state.sort;
    entries.sort((a,b)=>a[k]==null||b[k]==null?Number(a[k]==null)-Number(b[k]==null):state.dir*(k==='key'?a.key.localeCompare(b.key):a[k]-b[k]));
    for(const th of document.querySelectorAll('th[data-k]')) th.setAttribute('aria-sort',th.dataset.k!==k?'none':state.dir===1?'ascending':'descending');
    document.querySelector('tbody').innerHTML=entries.slice(0,80).map(r=>'<tr class="'+(r.key===state.key?'sel ':'')+(r.win==null?'grey':'')+'"><td><button data-key="'+h(r.key)+'">'+h(r.key)+'</button></td><td>'+r.n+'</td><td>'+fmt(r.plant)+'</td><td>'+(r.win==null?'—':precise(r.win))+'</td><td>'+gap(r.win,baseline)+'</td><td>'+fmt(r.fk)+'</td><td class="'+r.verdict+'">'+(r.verdict==='insufficient'?'Small sample':r.verdict)+'</td></tr>').join('') || '<tr><td colspan="7">No matching rounds. Try All teams or Single-part.</td></tr>';
    $('threshold').textContent='Rates hidden below '+cfg.min_n_signature+' rounds. Scope changes this table only.'+(entries.length>80?' Showing the first 80 rows.':'');
  }
  function draw() {
    const sig=record?.s.sigs.find(s=>s.key===state.key);
    drawField($('map'),record?.g,def,sig,$('chkHeat').checked && def?.n>=cfg.min_n_defence,$('chkRays').checked);
    $('castKey').innerHTML=sig && $('chkRays').checked?sig.geom.map((g,i)=>'<span>'+(i+1)+' · '+h(M.CAT_LABEL[g.cat])+' / '+h(g.zone)+' · '+g.n+' casts</span>').join(''):'';
  }
  function change() {state.key=null;render();}
  $('reset').onclick=reset;
  $('selMy').onchange = ({currentTarget: select}) => {
    const id = S.teamId(select.value, mine);
    if (id === null) {
      options('selMy', mine.map(t => [t.i, teamLabel(t)]));
      select.value = String(state.my);
      return;
    }
    if (id === state.my) return;
    state.my = id;
    opponents();
    change();
  };
  $('selOpp').onchange = ({currentTarget: select}) => {
    const id = S.teamId(select.value, S.opponents(teams, state.my));
    if (select.disabled || state.self || id === null) {
      opponents();
      return;
    }
    if (id === state.opp) return;
    state.opp = id;
    change();
  };
  $('selMap').onchange=e=>{state.map=e.target.value;change();};
  $('recover').onclick=()=>{state.map=maps.find(m=>S.getMap(D,m));$('selMap').value=state.map;change();};
  $('chkSelf').onchange=e=>{state.self=e.target.checked;change();};
  for(const b of sideBtns) b.onclick=()=>{state.side=b.dataset.side;change();};
  for(const id of ['chkHeat','chkRays']) $(id).onchange=draw;
  for(const id of ['selScope','selTier']) $(id).onchange=table;
  for(const th of document.querySelectorAll('th[data-k]')){
    const b=document.createElement('button');b.textContent=th.textContent;th.replaceChildren(b);
    b.onclick=()=>{const k=th.dataset.k;state.dir=state.sort===k?-state.dir:-1;state.sort=k;table();};
  }
  for(const node of [$('recs'),$('tbl')]) node.onclick=e=>{
    const b=e.target.closest('[data-key]');if(!b)return;
    state.key=b.dataset.key;
    recommend(true);
    table();draw();
    const match=Array.from(node.querySelectorAll('[data-key]')).find(el=>el.dataset.key===state.key);
    match?.focus({preventScroll:true});
  };
  $('method').textContent='One or two frequent utility and zone pairs from the first 40 seconds or until plant. Lines estimate aim, not exact landings. Cards require '+cfg.min_n_signature+' rounds, at least 30% plants and a known site. The point difference uses the displayed rates. The estimate weights defensive setups and shrinks toward the map or class baseline with '+cfg.shrink_k+' prior rounds. Classes below '+cfg.min_n_matchup+' rounds use the overall estimate. Verdict compares observed wins with the selected baseline. Stacks have at least three defenders at one site. Differences are associations, not causal effects.';
  $('board').hidden=false;
  window.addEventListener('resize',draw);
  reset();
})();
