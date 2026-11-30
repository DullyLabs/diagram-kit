// Lanes by what they do for this system; the old positional names still work.
const LANE={feeds:'feeds',from:'feeds',upstream:'feeds',source:'feeds',sources:'feeds',input:'feeds',inputs:'feeds',external:'feeds',
  system:'system',main:'system',ours:'system',part:'part',parts:'part',internal:'part',component:'part',inside:'part',
  serves:'serves',for:'serves',downstream:'serves',consumer:'serves',consumers:'serves',output:'serves',outputs:'serves',sink:'serves',
  runs:'runs',above:'runs',top:'runs',people:'runs',users:'runs',actors:'runs',checks:'checks',below:'checks',bottom:'checks',watchers:'checks',observers:'checks',
  stores:'stores',store:'stores',data:'stores',db:'stores',database:'stores',databases:'stores',cache:'stores',queue:'stores',storage:'stores'};
const LANE_ROLE={feeds:'blue',system:'green',part:'green',serves:'plum',stores:'slate',runs:'amber',checks:'amber'};
const STATUS={new:'● New',changed:'◇ Changed',unsure:'? Guess'};
const STATUSES={new:'new',added:'new',changed:'changed',modified:'changed',updated:'changed',unsure:'unsure',guess:'unsure',unknown:'unsure',maybe:'unsure'};
popOpts={obstacles:'.box,.more,.chip,.wire-label,.lane>h2,h1'};
boot('nodes',data=>{
  const board=el('section','board'),plan=el('section','plan'),shell=role(el('div','shell'),'green'),parts=el('div','parts'),crumbs=el('nav','crumbs tag'),boxes={},wraps={},cols={system:shell,part:parts};
  const nodes=list(data.nodes).map(item).map(n=>({...n,lane:pick(n.lane,LANE,'feeds'),id:slug(n.id||n.label),group:txt(n.group??n.cluster??n.category)}));
  // No system box given: the title names it, so wires to an unknown 'system' still land.
  if(!nodes.some(n=>n.lane==='system'))nodes.unshift({id:'system',lane:'system',label:txt(data.title)||'The system'});
  const edges=list(data.edges).map(item).map(e=>({...e,from:slug(e.from??e.source),to:slug(e.to??e.target)}));
  // Boxes that share a group name in one lane are a set. In a lane of more than 8 boxes a set folds into one box, which opens on click; small lanes stay flat.
  const sets={},size=lane=>nodes.filter(n=>n.lane===lane).length;
  nodes.forEach(n=>{if(n.group&&n.lane!=='system')(sets[n.lane+'/'+slug(n.group)]??=[]).push(n)});
  const folds=Object.entries(sets).filter(([,m])=>m.length>1&&size(m[0].lane)>8).map(([id,m])=>{m.forEach(n=>n.g=id);return{id,lane:m[0].lane,label:m[0].group,detail:m.map(n=>n.label).join('\n'),size:m.length}});
  // Lane headings say what each lane is in this story; without them, they are built from the system's own name.
  const names={},lanesIn=data.lanes??data.bands,sys=nodes.find(n=>n.lane==='system')?.label||'it';
  for(const k in Object(lanesIn))names[pick(k,LANE,k)]=txt(lanesIn[k]);
  const fallback={runs:'Who runs '+sys,feeds:'What feeds '+sys,system:'Inside '+sys,serves:'Who '+sys+' serves',stores:'Where '+sys+' keeps data',checks:'What checks '+sys};
  board.append(crumbs);
  ['runs','feeds','system','serves','stores','checks'].forEach(key=>{
    if(['runs','stores','checks'].includes(key)&&!nodes.some(n=>n.lane===key))return; // the top and bottom bands draw only when used; data stores sit right under the parts that use them
    const lane=role(el('div','lane '+key),LANE_ROLE[key]);
    lane.append(el('h2','tag',names[key]||fallback[key]));board.append(lane);
    if(cols[key])lane.append(shell);else cols[key]=lane;
  });
  if(txt(data.summary))header.append(callout('In short',txt(data.summary)));
  const make=(n,tag,cls)=>{const b=box(n,tag,LANE_ROLE[n.lane],cls);b.dataset.id=n.id;b.dataset.lane=n.lane;return boxes[n.id]=b};
  const name=id=>boxes[id]?.querySelector('.label').textContent||id;
  folds.forEach(g=>{
    const b=make(g,g.size+' inside','group');
    b.addEventListener('click',()=>{zoom(g.id);crumbs.firstChild.focus()});
    (wraps[g.id]=el('div','step')).append(b);
  });
  nodes.forEach(n=>{
    const k=pick(n.status,STATUSES,'');
    const b=make(n,STATUS[k],(k==='unsure'?'guess':'')+(n.g?' member':'')); // colour = lane; status = tag text, guesses dashed
    if(n.group&&n.lane!=='system')b.prepend(el('span','tag of',n.group)); // ≡ and print name each box's set
    wraps[n.id]=step(b,{...n,parts:''},n.label); // a node's parts are the part lane
  });
  // What the board shows: every box, but a folded set as one box unless it is the open one (or ≡ or print wants everything). Wires to hidden boxes land on their set and merge.
  let open=null,flat=false,live=[],inner,pair;
  const own=e=>[e.from,e.to].some(id=>boxes[id].dataset.lane==='system')&&[e.from,e.to].some(id=>inner.has(id)); // the system already holds its parts, so a wire between them says nothing
  function layout(){
    const at={},merged={};
    nodes.forEach(n=>at[n.id]=!n.g||flat||n.g===open?n.id:n.g);
    const view=[...folds.filter(g=>!flat&&g.id!==open),...nodes.filter(n=>at[n.id]===n.id)];
    edges.forEach(e=>{const from=at[e.from],to=at[e.to];if(from&&to&&from!==to)(merged[from+'>'+to]??={from,to,all:[]}).all.push(e)});
    const links=Object.values(merged).map(m=>m.all.length<2?{...m.all[0],from:m.from,to:m.to}:
      {...m,label:new Set(m.all.map(e=>e.label)).size<2?m.all[0].label:m.all.length+' flows',detail:m.all.map(e=>name(e.from)+' → '+name(e.to)+(e.label?': '+e.label:'')).join('\n')});
    // Parts flow left to right: a part's column is the longest chain of parts that feed it (loops ignored), at most three.
    const partIds=view.filter(n=>n.lane==='part').map(n=>n.id),rank={},seen={},back=new Set();
    inner=new Set(partIds);
    const visit=id=>{seen[id]=1;links.forEach(e=>{if(e.from!==id||!inner.has(e.to))return;if(seen[e.to]===1)back.add(e);else if(!seen[e.to])visit(e.to)});seen[id]=2};
    inner.forEach(id=>rank[id]=0);inner.forEach(id=>seen[id]||visit(id));
    for(let i=0;i<inner.size;i++)links.forEach(e=>{if(!back.has(e)&&inner.has(e.from)&&inner.has(e.to))rank[e.to]=Math.max(rank[e.to],rank[e.from]+1)});
    // Parts read left to right in the order work flows. Up to 3 steps of at most 5 parts each get a column per step; anything bigger wraps, in that order, row by row. Three columns at most, so a label keeps its words whole.
    const colOf={},row={},ranks=[...new Set(partIds.map(id=>rank[id]))].sort((a,b)=>a-b),stepped=ranks.length<=3&&ranks.every(r=>partIds.filter(id=>rank[id]===r).length<=5);
    const flow=[...partIds].sort((a,b)=>rank[a]-rank[b]),wrap=Math.min(3,Math.ceil(Math.sqrt(flow.length)));
    flow.forEach((id,i)=>{colOf[id]=stepped?ranks.indexOf(rank[id]):i%wrap;if(!stepped)row[id]=1+(i-i%wrap)/wrap;wraps[id].style.order=stepped?'':i});
    parts.classList.toggle('wrap',!stepped);
    const width=Math.max(1,...Object.values(colOf).map(c=>c+1)),columns=[...Array(width)].map(()=>el('div','column'));
    board.querySelectorAll('.step').forEach(s=>s.remove());
    parts.style.setProperty('--cols',width);parts.replaceChildren(...columns);
    // Each outer box sits level with what it links to, so wires run straight instead of crossing: side lanes by row, top and bottom by column. A set's boxes stay together.
    const col=id=>colOf[id],byCol={},lane=Object.fromEntries(view.map(n=>[n.id,n.lane]));
    view.filter(n=>n.lane==='part').forEach(n=>row[n.id]??=1+(byCol[col(n.id)]=(byCol[col(n.id)]??-1)+1));
    const level=n=>{const far=links.flatMap(e=>e.from===n.id?[e.to]:e.to===n.id?[e.from]:[]).filter(id=>inner.has(id)||lane[id]==='system');
      const k=far.map(id=>['runs','stores','checks'].includes(n.lane)?(inner.has(id)?col(id):0):(row[id]??0));return k.length?k.reduce((a,b)=>a+b)/k.length:99};
    const key=new Map(view.map(n=>[n,level(n)])),first={},set=n=>n.lane+'/'+slug(n.group);
    view.forEach(n=>first[set(n)]=Math.min(first[set(n)]??99,key.get(n)));
    const spot=n=>n.g?-1:n.group?first[set(n)]:key.get(n); // the open set leads its lane, under the breadcrumb
    view.sort((a,b)=>a.lane.localeCompare(b.lane)||(a.lane==='part'?rank[a.id]-rank[b.id]:spot(a)-spot(b)||(a.group||'').localeCompare(b.group||'')||key.get(a)-key.get(b)));
    view.forEach(n=>(n.lane==='part'?columns[colOf[n.id]]:cols[n.lane]).append(wraps[n.id]));
    for(const k in cols)if(k!=='system')cols[k].classList.toggle('dense',view.filter(n=>n.lane===k).length>6); // many boxes: tighter boxes, same width
    if(inner.size)shell.append(parts); // system box first, its parts below
    live=links.filter(e=>!own(e));pair=new Set(live.map(e=>e.from+'>'+e.to));
    // Zoomed in: a breadcrumb leads back and the rest of the board steps back.
    const g=!flat&&folds.find(g=>g.id===open),out=el('button','',sys);
    out.type='button';out.addEventListener('click',()=>zoom(null));
    crumbs.hidden=!g;board.classList.toggle('zoomed',!!g);crumbs.replaceChildren(out,' › '+(g?g.label:''));
    draw();
  }
  function zoom(id){
    const was=open;
    hide();board.classList.add('still');open=id;layout();
    if(!id&&was){quiet=true;boxes[was].focus();quiet=false} // back where the reader was, without reopening its popover
  }
  // The plan: a numbered list, or jobs by phase when steps name a phase, an owner or what they need. A job's row is the first box it touches.
  const steps=list(data.plan).map(item),phased=list(data.phases).length||steps.some(s=>s.phase??s.when??s.needs??s.after??s.owner??s.who);
  if(steps.length&&!phased)plan.append(el('h2','tag','The plan'));
  steps.forEach((s,i)=>{
    const lit=list(s.boxes).map(slug),name=boxes[lit.find(id=>boxes[id])]?.querySelector('.label').textContent||'Plan';
    if(phased)return(lanes.find(l=>l.name===name)||lanes[lanes.push({name,work:[]})-1]).work.push(s);
    const b=box(s,String(i+1).padStart(2,'0'));b.lit=lit;plan.append(b);
  });

  // Every connection is drawn faintly at rest. Hover, focus or pin a box: its wires light up in the far end's colour and say what moves.
  const NS='http://www.w3.org/2000/svg',wires=document.createElementNS(NS,'svg');
  wires.setAttribute('class','wires');wires.setAttribute('aria-hidden','true');
  wires.innerHTML=['blue','green','plum','amber','slate'].map(r=>`<marker id="head-${r}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 10 5 0 10z" style="fill:var(--${r}-e)"/></marker>`).join('')+'<g/><g class="leaders"/>';
  board.append(wires);
  const outer=e=>['runs','checks'].includes(boxes[e.from].dataset.lane)||['runs','checks'].includes(boxes[e.to].dataset.lane);
  let current=null,lit=[],labels=[];
  // Where a wire leaves and enters: facing sides when apart sideways, top and bottom when stacked with nothing between, else round the left.
  function route(e,o){
    const a=boxes[e.from].getBoundingClientRect(),b=boxes[e.to].getBoundingClientRect(),twin=pair.has(e.to+'>'+e.from)?(e.from<e.to?-6:6):0; // a two-way pair runs side by side
    const cx=r=>r.left+r.width/2-o.left,cy=r=>r.top+r.height/2-o.top;
    if(a.right+8<b.left||b.right+8<a.left){
      const ax=(a.right<b.left?a.right:a.left)-o.left,bx=(a.right<b.left?b.left:b.right)-o.left,ay=cy(a)+twin,by=cy(b)+twin,m=(ax+bx)/2;
      // Boxes in the way: pass above or below them, whichever is nearer the straight line.
      const lx=Math.min(ax,bx),rx=Math.max(ax,bx),y0=Math.min(ay,by)-6,y1=Math.max(ay,by)+6;
      const block=Object.values(boxes).filter(x=>x!==boxes[e.from]&&x!==boxes[e.to]).map(x=>x.getBoundingClientRect()).filter(q=>q.width&&q.right-o.left>lx&&q.left-o.left<rx&&q.bottom-o.top>y0&&q.top-o.top<y1);
      if(!block.length)return{d:`M${ax} ${ay}C${m} ${ay} ${m} ${by} ${bx} ${by}`,x:m,y:(ay+by)/2};
      const top=Math.min(...block.map(q=>q.top))-o.top-18,bot=Math.max(...block.map(q=>q.bottom))-o.top+18,mid=(ay+by)/2,wy=Math.abs(top-mid)<=Math.abs(bot-mid)?top:bot;
      const dir=bx>ax?1:-1,x1=(dir>0?Math.min(...block.map(q=>q.left)):Math.max(...block.map(q=>q.right)))-o.left,x2=(dir>0?Math.max(...block.map(q=>q.right)):Math.min(...block.map(q=>q.left)))-o.left;
      const k1=(x1-ax)/2,k2=(bx-x2)/2;
      return{d:`M${ax} ${ay}C${ax+k1} ${ay} ${x1-k1} ${wy} ${x1} ${wy}L${x2} ${wy}C${x2+k2} ${wy} ${bx-k2} ${by} ${bx} ${by}`,x:(x1+x2)/2,y:wy,detour:true};
    }
    const lo=Math.min(a.bottom,b.bottom),hi=Math.max(a.top,b.top),l=Math.max(a.left,b.left)-20,r=Math.min(a.right,b.right)+20;
    const clear=Object.values(boxes).every(x=>{const q=x.getBoundingClientRect();return x===boxes[e.from]||x===boxes[e.to]||!q.width||q.bottom<=lo||q.top>=hi||q.right<=l||q.left>=r});
    if(lo+8<hi&&clear){
      const down=a.bottom<b.top,ay=(down?a.bottom:a.top)-o.top,by=(down?b.top:b.bottom)-o.top,ax=cx(a)+twin,bx=cx(b)+twin,m=(ay+by)/2;
      return{d:`M${ax} ${ay}C${ax} ${m} ${bx} ${m} ${bx} ${by}`,x:(ax+bx)/2,y:m};
    }
    // Anything in between: round the left side.
    const ax=a.left-o.left,bx=b.left-o.left,ay=cy(a)+twin,by=cy(b)+twin,m=Math.min(ax,bx)-18;
    return{d:`M${ax} ${ay}C${m} ${ay} ${m} ${by} ${bx} ${by}`,x:(ax+bx)/8+m*.75,y:(ay+by)/2,detour:true};
  }
  function draw(){
    const [g,leaders]=wires.querySelectorAll('g');
    g.replaceChildren();leaders.replaceChildren();
    board.querySelectorAll('.wire-label').forEach(n=>n.remove());labels=[];
    const near=new Set(live.filter(e=>e.from===current||e.to===current).flatMap(e=>[e.from,e.to]));
    for(const id in boxes)boxes[id].classList.toggle('on',id===current||lit.includes(id)||near.has(id));
    board.classList.toggle('dim',!!current||lit.length>0); // something is open: fade what it doesn't touch
    const o=board.getBoundingClientRect(),rest=board.matches('.zoomed')?live.filter(e=>[e.from,e.to].some(id=>boxes[id].matches('.member'))):live; // zoomed in: only the open set's wires
    // At rest only wires with a clear run show: none that go round a box or cross the board to the people who run it and the checks, and past 24 only the flow between parts. Hover shows the rest.
    const routes=new Map(live.filter(e=>boxes[e.from].offsetParent&&boxes[e.to].offsetParent).map(e=>[e,route(e,o)]));
    const clear=rest.filter(e=>routes.has(e)&&!outer(e)&&!routes.get(e).detour),calm=clear.length>24?clear.filter(e=>inner.has(e.from)&&inner.has(e.to)):clear;
    routes.forEach((w,e)=>{
      const hot=current&&(e.from===current||e.to===current);
      if(!hot&&!calm.includes(e))return;
      const r=hot?LANE_ROLE[boxes[e.from===current?e.to:e.from].dataset.lane]:'slate';
      const path=document.createElementNS(NS,'path');
      path.setAttribute('d',w.d);path.setAttribute('marker-end',`url(#head-${r})`);path.style.stroke=`var(--${r}-e)`;
      if(hot){path.setAttribute("class","hot");if(e.label)labels.push({e,r,x:w.x,y:w.y});g.append(path)}else g.prepend(path);
    });
    labels=labels.map(({e,r,x,y})=>{const label=role(tip(el('button','wire-label',e.label),e),r);boxes[current].after(label);return{el:label,r,x,y}});
    afterPlace();
  }
  // Labels sit on their wire if there's room; otherwise they drift to the nearest gap and a thin leader points back.
  afterPlace=()=>{
    if(!labels.length)return;
    const o=board.getBoundingClientRect(),leaders=wires.querySelector('.leaders');
    const spots=settle(labels.map(l=>({el:l.el,anchor:{x:o.left+l.x,y:o.top+l.y}})));
    leaders.replaceChildren();
    labels.forEach((l,i)=>{
      const s=spots[i],w=l.el.offsetWidth/2,h=l.el.offsetHeight/2,ex=Math.max(s.x-w,Math.min(o.left+l.x,s.x+w))-o.left,ey=Math.max(s.y-h,Math.min(o.top+l.y,s.y+h))-o.top;
      if(Math.hypot(ex-l.x,ey-l.y)<6)return;
      const line=document.createElementNS(NS,'path');line.setAttribute('d',`M${l.x} ${l.y}L${ex} ${ey}`);line.style.stroke=`var(--${l.r}-e)`;
      leaders.append(line);
    });
  };
  const shown=id=>boxes[id]?.isConnected?id:nodes.find(n=>n.id===id)?.g; // a hidden box's set stands in for it
  onShow=btn=>{if(btn.classList.contains('wire-label'))return;current=btn.dataset.id||null;lit=(btn.lit||[]).map(shown);draw()};
  onHide=()=>{current=null;lit=[];draw()};
  keepOpen=()=>board.matches(':hover');
  board.addEventListener('pointerleave',later);
  // ≡ and print show every box; Esc steps back out of a set once no popover is open.
  onAll=()=>{hide();flat=document.body.classList.contains('all');layout()};
  addEventListener('beforeprint',()=>{flat=true;layout()});addEventListener('afterprint',onAll);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!active&&open)zoom(null)},true);
  open=nodes.find(n=>boxes[n.id]===tips[(/^#item-(\d+)$/.exec(location.hash)?.[1]||0)-1]?.btn)?.g||null; // a link to a box inside a set opens the set
  layout();
  new ResizeObserver(draw).observe(board);
  // Connections and sets in words, for show-all, print and copy.
  const notes=el('ul','notes');
  Object.values(sets).forEach(m=>{if(m.length>1)notes.append(el('li','',m[0].group+': '+m.map(n=>n.label).join(', ')))});
  edges.forEach(e=>notes.append(el('li','',name(e.from)+' → '+name(e.to)+': '+e.label+(e.detail?' — '+e.detail:''))));
  main.append(board);if(plan.firstChild)main.append(plan);if(notes.firstChild)main.append(notes);
});
