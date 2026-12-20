/* Rotate the floor plan so attack approaches from below. */
window.drawField = function (canvas, md, defence, sig, heat, rays) {
  const ctx = canvas.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = w*dpr; canvas.height = h*dpr;
  if (!w || !h || !md) return;
  ctx.scale(dpr,dpr);
  const at = md.zones.find(z=>z.name==='Attacker Spawn'), df = md.zones.find(z=>z.name==='Defender Spawn');
  const rot = (x,y,k) => [[x,y],[-y,x],[-x,-y],[y,-x]][k];
  let k=0;
  if (at && df) {
    const ys=[0,1,2,3].map(i=>rot(at.x-df.x,at.y-df.y,i)[1]);
    k=ys.indexOf(Math.min(...ys));
  }
  const [x0,y0,x1,y1]=md.bounds;
  const dx=x1-x0, dy=y1-y0;
  const scale=Math.min((w-42)/(k%2?dy:dx),(h-26)/(k%2?dx:dy));
  const point=(x,y)=>{
    const [a,b]=rot(x-(x0+x1)/2,y-(y0+y1)/2,k);
    return [w/2+a*scale,h/2-b*scale];
  };
  function dot(x,y,r,fill) {ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=fill;ctx.fill();}
  ctx.lineWidth=1;ctx.strokeStyle='#28435d';
  for (let x=0;x<w;x+=24) {ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
  for (let y=0;y<h;y+=24) {ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
  const c=md.cell;
  const occupied=new Set(md.occ.map(([u,v])=>u+','+v));
  for (const [u,v,n] of md.occ) {
    const [x,y]=point((u+.5)*c,(v+.5)*c), d=scale*c;
    ctx.fillStyle=n%3===0?'#3d5b75':'#385570';
    ctx.fillRect(x-d/2,y-d/2,d+.65,d+.65);
  }
  ctx.strokeStyle='#819bb2';
  for (const [u,v] of md.occ) {
    for(const [i,j] of [[0,1],[1,0],[0,-1],[-1,0]]) {
      if(occupied.has((u+i)+','+(v+j))) continue;
      const x=(u+.5+i/2)*c,y=(v+.5+j/2)*c;
      ctx.beginPath();ctx.moveTo(...point(x-j*c/2,y-i*c/2));ctx.lineTo(...point(x+j*c/2,y+i*c/2));ctx.stroke();
    }
  }
  if (heat && defence?.heat?.length) {
    const peak=Math.max(...defence.heat.map(h=>h[2]));
    for (const [x,y,n] of defence.heat) {
      const [a,b]=point(x*400,y*400),r=5+Math.sqrt(n/peak)*17;
      const g=ctx.createRadialGradient(a,b,1,a,b,r);
      g.addColorStop(0,'rgba(255,148,74,.95)');g.addColorStop(1,'rgba(251,107,59,0)');
      dot(a,b,r,g);dot(a,b,1.8,'#ffbe85');
    }
  }
  for (const i of md.site_zones) {
    const z=md.zones[i], [x,y]=point(z.x,z.y);
    ctx.strokeStyle='#ffc776';ctx.lineWidth=1.5;ctx.strokeRect(x-14,y-14,28,28);
  }
  if (rays && sig) sig.geom.forEach((g,i)=>{
    const [x,y]=point(...g.cast),[a,b]=point(...g.aim),color=['#64fff0','#fff38a'][i%2];
    ctx.lineWidth=3;ctx.strokeStyle=color;ctx.setLineDash([7,4]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();ctx.setLineDash([]);
    dot(x,y,5,color);dot(x,y,2,'#132940');dot(a,b,11,color+'36');
    ctx.beginPath();ctx.arc(a,b,10,0,7);ctx.stroke();
    ctx.font='bold 11px Menlo, monospace';ctx.textAlign='center';
    ctx.fillStyle=color;ctx.fillText(String(i+1),x+(i===0?-11:11),y+6);
  });
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='600 '+(w<420?10:12)+'px system-ui';
  const placed=[];
  for (const [i,z] of md.zones.entries()) {
    const [x,y]=point(z.x,z.y),name=z.name.replace('Attacker Spawn','Attack').replace('Defender Spawn','Defence');
    const wide=ctx.measureText(name).width+10, a=Math.max(wide/2,Math.min(w-wide/2,x));
    const site=md.site_zones.includes(i);
    const options=(site?[-25,25]:[-14,15,-32,32]).map(off=>y+off).filter(b=>b>=9 && b<=h-9);
    const b=options.find(b=>!placed.some(([xx,yy,ww])=>Math.abs(a-xx)<(ww+wide)/2 && Math.abs(b-yy)<18));
    if (b==null) continue;
    placed.push([a,b,wide]);ctx.fillStyle='#10263deb';ctx.fillRect(a-wide/2,b-9,wide,18);
    ctx.fillStyle=site?'#ffd18f':'#eef8ff';ctx.fillText(name,a,b);
  }
};
