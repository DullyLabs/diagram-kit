'use strict';
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
// Forgive sloppy JSON: anything outside the outer { } (code fences, prose), trailing commas, HTML, markdown, wrong types.
const txt=v=>v==null||v===false?'':Array.isArray(v)?v.map(txt).filter(Boolean).join('\n'):typeof v==='object'?txt(v.label??v.text??v.name??v.title):String(v).replace(/<\/?(?:a|b|i|u|em|strong|code|pre|p|br|div|span|ul|ol|li|h[1-6]|img|script|style|table|tr|td|th|font|small|sup|sub)\b[^>]*>/gi,'').replace(/(^|[^\w])(\*\*|__)(\S(?:.*?\S)?)\2(?!\w)/g,'$1$3').replace(/`/g,'').trim();
const list=v=>Array.isArray(v)?v.filter(x=>x!=null&&x!==''):v==null||v===''||v===false?[]:typeof v==='object'?Object.values(v):String(v).split(/\s*[;\n]\s*|,\s+/).filter(Boolean);
const item=v=>{
  if(v==null||typeof v!=='object'||Array.isArray(v))return{label:txt(v),detail:''};
  const detail=txt(v.detail??v.details??v.description??v.desc??v.note);
  return{...v,label:txt(v.label??v.name??v.title??v.text??v.id)||detail.slice(0,40),detail};
};
const pick=(v,map,dflt)=>{const k=txt(v).toLowerCase();return Object.hasOwn(map,k)?map[k]:dflt};
const slug=s=>txt(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-'); // ids: case, spaces and punctuation don't matter
const yes=v=>v===true||/^(true|yes|y|1)$/i.test(txt(v));

let onShow=()=>{},onHide=()=>{},onAll=()=>{},keepOpen=()=>false,popOpts;
const main=el('main'),header=el('header'),footer=el('footer');
// One popover for boxes and arrows: hover or focus shows, click or Enter pins, Esc or × closes.
const pop=el('aside','detail'),popTitle=el('h2'),popBody=el('p'),closer=el('button','close','×');
pop.id='detail';pop.hidden=true;closer.type='button';closer.setAttribute('aria-label','Close');pop.append(popTitle,popBody,closer);
let active=null,pinned=false,timer,quiet=false;
// Put a position:fixed element in the emptiest spot near target: least overlap with obstacles, then nearest. Reusable for any floating label.
function nestle(el,target,opts={}){ // target: an element, or any object with getBoundingClientRect()
  const {gap=8,margin=12,pull=10,stick=2000,obstacles='.box,.arrow,.wire-label,table,h1,h2,.tools,.callout,.caption,.legend,[data-obstacle]'}=opts;
  const t=target.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight,last=el._nestle||{};
  const fit=(v,size,max)=>Math.max(margin,Math.min(v,max-size-margin));
  const cover=(x,y,r)=>Math.max(0,Math.min(x+w,r.right)-Math.max(x,r.left))*Math.max(0,Math.min(y+h,r.bottom)-Math.max(y,r.top));
  const rects=[...document.querySelectorAll(obstacles)].filter(o=>!(target instanceof Node&&(o.contains(target)||target.contains(o)))&&!el.contains(o)&&o!==el).map(o=>o.getBoundingClientRect());
  // Candidates per axis: beside the target, aligned with it, centred on it, or against a viewport edge. Order breaks ties: below, right, left, above.
  // Also try just past each nearby obstacle, which finds gaps like the space under a short column.
  const near=rects.filter(r=>Math.abs(r.top-t.top)<2*h+t.height&&Math.abs(r.left-t.left)<2*w+t.width);
  const xs=[t.left,t.right+gap,t.left-w-gap,t.right-w,t.left+(t.width-w)/2,0,innerWidth,...near.flatMap(r=>[r.left,r.right+gap])].map(v=>fit(v,w,innerWidth));
  const ys=[t.bottom+gap,t.top,t.top-h-gap,t.bottom-h,t.top+(t.height-h)/2,0,innerHeight,...near.flatMap(r=>[r.top,r.bottom+gap])].map(v=>fit(v,h,innerHeight));
  let best,low=Infinity;
  ys.forEach((y,j)=>xs.forEach((x,i)=>{
    const k=x+','+y,away=Math.hypot(Math.max(t.left-x-w,x-t.right,0),Math.max(t.top-y-h,y-t.bottom,0));
    const score=rects.reduce((s,r)=>s+cover(x,y,r),4*cover(x,y,t))+pull*away-(last.target===target&&last.k===k?stick:0); // stick: no side-hopping on scroll
    if(score<low){low=score;best={x,y,k}}
  }));
  el._nestle={target,k:best.k};
  el.style.left=best.x+'px';el.style.top=best.y+'px';
}
// Settle many position:fixed labels: gravity keeps each as close to its anchor {x,y} as it can be; boxes, other labels and the viewport edge repel it.
// Each label takes the nearest free spot on a spiral out from its anchor, the most crowded first. Returns resting centres, for leaders back to the anchor.
function settle(items,opts={}){
  const {pad=4,margin=8,reach=360,obstacles='.box,.more,.chip,.lane>h2,h1,.tools,.detail:not([hidden])'}=opts;
  const rects=[...document.querySelectorAll(obstacles)].map(o=>o.getBoundingClientRect()).filter(r=>r.width); // labels join it as they land
  const cover=(x,y,w,h)=>rects.reduce((s,r)=>s+Math.max(0,Math.min(x+w/2+pad,r.right)-Math.max(x-w/2-pad,r.left))*Math.max(0,Math.min(y+h/2+pad,r.bottom)-Math.max(y-h/2-pad,r.top)),0);
  const inside=(x,y,w,h)=>x-w/2>=margin&&x+w/2<=innerWidth-margin&&y-h/2>=margin&&y+h/2<=innerHeight-margin;
  const ls=items.map(({el,anchor})=>({el,anchor,w:el.offsetWidth,h:el.offsetHeight}));
  ls.map(l=>[l,cover(l.anchor.x,l.anchor.y,l.w,l.h)]).sort((p,q)=>q[1]-p[1]).forEach(([l])=>{
    const {x:ax,y:ay}=l.anchor,off=l.el._settle;let best,low=Infinity;
    const tryAt=(x,y)=>{if(!inside(x,y,l.w,l.h))return;const c=cover(x,y,l.w,l.h)*100+Math.hypot(x-ax,y-ay);if(c<low){low=c;best={x,y}}};
    if(off&&!cover(ax+off.x,ay+off.y,l.w,l.h))tryAt(ax+off.x,ay+off.y); // same spot beside its wire still free: stay, no hopping on scroll
    for(let r=0;r<=reach&&low>=r;r+=6)for(let k=0,n=Math.max(1,Math.round(r/4));k<n;k++){const t=2*Math.PI*k/n;tryAt(ax+r*Math.cos(t)*1.6,ay+r*Math.sin(t))} // wider than tall, like the labels
    best??={x:Math.max(margin+l.w/2,Math.min(ax,innerWidth-margin-l.w/2)),y:Math.max(margin+l.h/2,Math.min(ay,innerHeight-margin-l.h/2))};
    l.el._settle={x:best.x-ax,y:best.y-ay};l.at=best;l.el.style.left=best.x-l.w/2+'px';l.el.style.top=best.y-l.h/2+'px';
    rects.push({left:best.x-l.w/2,right:best.x+l.w/2,top:best.y-l.h/2,bottom:best.y+l.h/2});
  });
  return ls.map(l=>l.at);
}
let afterPlace=()=>{};
function place(){
  if(!active)return;
  if(innerWidth>=600)nestle(pop,active,popOpts);
  else{const r=active.getBoundingClientRect(),h=pop.offsetHeight; // phone: dock away from the target
    pop.style.left='12px';pop.style.top=(r.bottom>innerHeight-h-24?12:innerHeight-h-12)+'px'}
  afterPlace();
}
function release(btn){btn.setAttribute('aria-expanded','false');btn.removeAttribute('aria-describedby')}
function hide(refocus){
  clearTimeout(timer);
  const old=active;
  if(!old)return;
  release(old);active=null;pinned=false;pop.hidden=true;onHide();
  if(refocus){quiet=true;old.focus();quiet=false}
}
function show(btn,it,pin){
  if(quiet||(pinned&&!pin))return;
  clearTimeout(timer);
  if(active)release(active);
  active=btn;pinned=pin;
  btn.setAttribute('aria-expanded','true');btn.setAttribute('aria-describedby','detail');
  popTitle.textContent=it.label;popBody.textContent=it.detail;popBody.hidden=!it.detail;
  pop.classList.toggle('pinned',pin);pop.hidden=false;onShow(btn);place(); // after onShow, so the popover also avoids anything onShow drew
  if(pin&&btn.dataset.n)history.replaceState(null,'','#item-'+btn.dataset.n); // a pinned item becomes a link
}
function later(){clearTimeout(timer);timer=setTimeout(()=>{if(!pinned&&!keepOpen())hide()},200)}
const tips=[];
function tip(btn,it){
  if(!btn.classList.contains('wire-label')){tips.push({btn,it});btn.dataset.n=tips.length} // no id, so the browser's own #jump never hides the title
  btn.type='button';btn.setAttribute('aria-expanded','false');btn.dataset.tip='';
  if(it.detail)btn.append(el('span','note',it.detail));
  btn.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show(btn,it,false)});
  btn.addEventListener('pointerleave',later);
  btn.addEventListener('focus',()=>show(btn,it,false));
  btn.addEventListener('blur',later);
  btn.addEventListener('click',()=>active===btn&&pinned?hide():show(btn,it,true));
  return btn;
}
const role=(n,r)=>{if(r)n.dataset.role=r;return n};
function box(it,tag,r,cls){
  const b=role(el('button','box'+(cls?' '+cls:'')),r);
  if(tag)b.append(el('span','tag',tag));
  b.append(el('span','label',it.label));
  return tip(b,it);
}
const arrow=(it,r)=>tip(role(el('button','arrow',it.label),r),it);
const legend=rows=>{const l=el('p','legend');rows.forEach(([r,glyph,text])=>{const s=role(el('span'),r);s.append(el('span','glyph',glyph),' '+text);l.append(s)});return l};
const callout=(tag,text,r)=>{const c=role(el('p','callout'),r||'green');c.append(el('span','tag',tag),text);return c};
// Depth, the same in every template: an item opens into its parts and risks, and its jobs join the plan below the diagram.
const lanes=[],count=(a,word)=>a.length?a.length+' '+word+(a.length>1?'s':''):'';
function depth(host,head,it,name,part,word='part'){ // part(p) draws one part into host; leave it out where parts don't fit
  const parts=part?list(it.parts).map(item):[],risks=list(it.risks).map(item),work=list(it.work??it.jobs).map(item);
  if(work.length)lanes.push({name,work});
  if(!parts.length&&!risks.length)return;
  const more=el('button','more',[count(parts,word),count(risks,'risk')].filter(Boolean).join(' · ')),chip=head.querySelector('.chip');
  more.type='button';more.setAttribute('aria-expanded','false');
  more.addEventListener('click',()=>more.setAttribute('aria-expanded',host.classList.toggle('open')));
  chip?chip.before(more):head.append(more);
  host.classList.add('deep');
  parts.forEach(p=>part(p));
  if(risks.length){
    const r=el('div','risks part');r.append(el('span','tag','Risks'));
    risks.forEach(x=>r.append(tip(role(el('button','chip','▲ '+x.label),'clay'),x)));host.append(r);
  }
}
// A box that can open: the box, then its parts and risks.
function step(b,it,name,word){
  const s=el('div','step');s.append(b);
  depth(s,s,it,name,p=>s.append(box(p,'',b.dataset.role,'part')),word);
  return s;
}
// The plan: one row per item that has jobs, one column per phase. A job names what it needs; lines join them.
function jobs(data){
  if(!lanes.length)return;
  const phases=list(data.phases).map(item),all=lanes.flatMap(l=>l.work),byId={};
  all.forEach(w=>{
    const k=slug(w.phase??w.when);
    w.id=slug(w.id||w.label);byId[w.id]=w;
    w.col=phases.findIndex(p=>slug(p.label)===k);
    if(w.col<0)w.col=+k>0&&+k<=phases.length?k-1:k||!phases.length?phases.push(item(k?w.phase??w.when:'Plan'))-1:0;
  });
  all.forEach(w=>{w.needs=list(w.needs??w.after).map(slug).filter(id=>byId[id]&&id!==w.id)});
  all.forEach(w=>{
    const names=ws=>ws.map(o=>o.label).join(', ');
    w.unlocks=all.filter(o=>o.needs.includes(w.id));
    w.detail=[w.detail,w.needs.length&&'Needs: '+names(w.needs.map(id=>byId[id])),w.unlocks.length&&'Unlocks: '+names(w.unlocks)].filter(Boolean).join('\n');
  });
  const plan=el('section','jobs'),scroll=el('div','scroll'),grid=el('div','lanes'),NS='http://www.w3.org/2000/svg',wires=document.createElementNS(NS,'svg');
  grid.style.setProperty('--n',phases.length);grid.append(el('span'));
  phases.forEach(p=>{const b=el('button','phase');b.append(el('span','label',p.label),el('span','tag',txt(p.when)));grid.append(tip(b,p))});
  lanes.forEach(l=>{
    const cells=phases.map(()=>el('div','cell'));
    l.work.forEach(w=>{w.b=box(w,txt(w.owner??w.who??w.team),'','job');w.b.dataset.job=w.id;w.b.lit=list(w.boxes).map(slug);cells[w.col].append(w.b)});
    grid.append(el('h3','tag',l.name),...cells);
  });
  wires.setAttribute('class','links');wires.setAttribute('aria-hidden','true');
  wires.innerHTML='<marker id="head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 10 5 0 10z"/></marker><marker id="hot" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 10 5 0 10z"/></marker><g/>';
  grid.append(wires);
  let current;
  function draw(){
    const o=grid.getBoundingClientRect(),on=byId[current];
    wires.lastChild.replaceChildren();
    grid.classList.toggle('dim',!!on); // a job is open: fade everything it doesn't touch
    all.forEach(w=>w.b.classList.toggle('on',!!on&&(w===on||on.needs.includes(w.id)||on.unlocks.includes(w))));
    all.forEach(w=>w.needs.forEach(id=>{
      const a=byId[id].b.getBoundingClientRect(),b=w.b.getBoundingClientRect(),hot=on&&(w===on||id===on.id);
      const ay=a.top+a.height/2-o.top,by=b.top+b.height/2-o.top,across=a.right<b.left||b.right<a.left;
      // Different phases: curve across the gap. Same phase: curve down the left side.
      const ax=(across&&a.right<b.left?a.right:a.left)-o.left,bx=(across&&b.right<a.left?b.right:b.left)-o.left,bend=across?(ax+bx)/2:Math.min(ax,bx)-12;
      const path=document.createElementNS(NS,'path');
      path.setAttribute('d','M'+ax+' '+ay+'C'+bend+' '+ay+' '+bend+' '+by+' '+bx+' '+by);
      path.setAttribute('marker-end',hot?'url(#hot)':'url(#head)');if(hot)path.setAttribute('class','hot');
      wires.lastChild[hot?'append':'prepend'](path);
    }));
  }
  const show0=onShow,hide0=onHide; // keep the template's own hover behaviour
  onShow=btn=>{show0(btn);current=btn.dataset.job;draw()};
  onHide=()=>{hide0();current=null;draw()};
  new ResizeObserver(draw).observe(grid);
  scroll.append(grid);plan.append(el('h2','tag','The plan'),scroll);main.append(plan);
}
closer.addEventListener('click',()=>hide(true));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')return hide(true);
  // Arrow keys step through the boxes and arrows in reading order.
  const step={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key],here=document.activeElement;
  if(!step||!here?.matches('[data-tip]:not(.wire-label)'))return;
  const all=[...main.querySelectorAll('[data-tip]:not(.wire-label)')].filter(n=>n.offsetParent),next=all[all.indexOf(here)+step];
  if(next){e.preventDefault();next.focus();if(pinned)next.click()}
});
document.addEventListener('pointerdown',e=>{if(!e.target.closest?.('.detail,[aria-expanded]'))hide()});
let frame;const soon=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(place)}; // at most once a frame
addEventListener('resize',soon);addEventListener('scroll',soon,{passive:true});

function fallback(text,done){const t=el('textarea');t.value=text;document.body.append(t);t.select();document.execCommand('copy');t.remove();done()}
function card(title,lines,snippet,r){
  const c=role(el('section','card'),r||'clay');
  c.append(el('h1','',title));lines.forEach(l=>c.append(el('p','',l)));
  if(snippet)c.append(el('pre','',snippet));
  document.title=title;document.body.replaceChildren(c);
}
function parse(src){
  const a=src.indexOf('{'),b=src.lastIndexOf('}');
  const s=a<0||b<a?src.trim():src.slice(a,b+1).replace(/,(\s*[}\]])/g,'$1');
  try{return JSON.parse(s)}catch(e){
    const m=/position (\d+)/.exec(e.message),at=m?+m[1]:-1;
    e.snippet=at<0?s.slice(0,240):s.slice(Math.max(0,at-80),at)+' ⟵ HERE ⟶ '+s.slice(at,at+60);
    throw e;
  }
}
// key: the list that must have items; render(data) adds the template's sections to main.
function boot(key,render){
  let data;
  try{data=parse(document.getElementById('diagram-data').textContent)}
  catch(e){return card('This diagram could not load',['The JSON block in this file is broken. Fix the JSON block; change nothing else.','Problem: '+e.message],e.snippet)}
  if(Array.isArray(data))data={[key]:data};
  if(!data||typeof data!=='object')data={};
  for(const k in Object(data.style))if(k.startsWith('--'))document.documentElement.style.setProperty(k,txt(data.style[k])); // look tweaks: any variable from the top of the stylesheet
  const title=txt(data.title)||'Untitled';
  if(/^REPLACE.ME$/.test(title))return card('No diagram yet',['Replace the JSON block in this file with your JSON, in the format SKILL.md shows. Change nothing else.'],'','amber'); // the placeholder's own text is not spelled out here, so a filled page never contains it
  if(!list(data[key]).length)return card(title,['This diagram is empty. Add items to "'+key+'" in the JSON block, as SKILL.md shows.'],'','amber');
  try{
    document.title=title;
    const bar=el('div','bar'),h1=el('h1',title.length>40?'long':'',title),all=el('button','toggle','≡');all.title=all.ariaLabel='Show all details';
    all.type='button';all.setAttribute('aria-pressed','false');
    all.addEventListener('click',()=>{all.setAttribute('aria-pressed',document.body.classList.toggle('all'));onAll()});
    const copy=el('button','toggle','⧉');copy.type='button';copy.title=copy.ariaLabel='Copy as Markdown';
    copy.addEventListener('click',()=>{
      const one=s=>s.replace(/\s*\n+\s*/g,' ').trim(),tag=b=>b.querySelector('.tag')?.textContent;
      const md=['# '+title,...[...header.querySelectorAll('.callout')].map(c=>'> '+one(c.lastChild.textContent)),
        tips.map(({btn,it},i)=>(i+1)+'. **'+(tag(btn)?tag(btn)+': ':'')+it.label+'**'+(it.detail?' — '+one(it.detail):'')).join('\n'),
        ...[...main.querySelectorAll('.checks li,.same .chip,.notes li')].map(n=>'- '+one(n.textContent))].join('\n\n')+'\n'; // tags, summary, checks and connections keep their context
      const done=()=>{copy.textContent='✓';setTimeout(()=>copy.textContent='⧉',1500)};
      navigator.clipboard?.writeText(md).then(done,()=>fallback(md,done))??fallback(md,done);
    });
    const tools=el('div','tools');tools.append(all,copy);
    bar.append(el('p','eyebrow',txt(data.eyebrow)),tools);
    header.append(bar,h1);
    if(txt(data.caption))header.append(el('p','caption',txt(data.caption)));
    if(txt(data.footnote))footer.append(el('span','',txt(data.footnote)));
    list(data.sources).map(item).forEach(s=>{const url=txt(s.url??s.href??s.link);if(/^https:\/\//.test(url)){const a=el('a','',s.label||url);a.href=url;footer.append(a)}});
    main.append(header);render(data);jobs(data);main.append(footer);
    document.body.append(main,pop);
    main.querySelectorAll('.box,.arrow').forEach((n,i)=>n.style.setProperty('--i',Math.min(i,12))); // staggered entrance, ~0.8 s at most
    const linked=tips[(/^#item-(\d+)$/.exec(location.hash)?.[1]||0)-1]?.btn; // deep link: open that item
    linked?.closest('.deep:not(.open)')?.querySelector('.more')?.click(); // a linked part opens its item
    if(linked)setTimeout(()=>{const r=linked.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)linked.scrollIntoView({block:'center'});linked.click()},700);
  }catch(e){card('This diagram could not be drawn',['Something in the JSON block has an unexpected shape. Fix the JSON block; change nothing else.','Problem: '+e.message])}
}
