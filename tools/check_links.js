// Collegamenti (uscite e portali): destinazione, arrivo, ritorno. Uso: node tools/check_links.js
const fs=require('fs'),vm=require('vm'),root=__dirname+'/../js/';
const src=['core/Utils','core/Collide','data/lore','data/world','data/palazzo','data/zoneLoader','data/zones'].map(f=>fs.readFileSync(root+f+'.js','utf8')).join('\n;')+';this.o={W:WORLD_ZONES,C:Collide}';
const c={};c.window=c;vm.runInNewContext(src,c);const{W,C}=c.o;
const links=Z=>[...(Z.exits||[]),...(Z.portal?[Z.portal]:[])];
for(const[id,Z]of Object.entries(W))for(const e of links(Z)){const T=W[e.to],m=t=>console.log(`${id} -> ${e.to}: ${t}`);
  if(!T){m('destinazione inesistente');continue}
  if(T.col){const p=C.resolve(T.col,e.sx,e.sy,11);if(Math.hypot(p[0]-e.sx,p[1]-e.sy)>2)m('arrivo dentro un ostacolo')}
  for(const b of links(T))if(Math.hypot(b.x-e.sx,b.y-e.sy)<=b.r)m('arrivo dentro il raggio di '+b.to);
  if(!links(T).some(b=>b.to===id))m('senza ritorno')}
