const KIND={fetch:['blue','↓','Fetch'],check:['amber','◇','Check'],change:['green','●','Change'],save:['green','●','Save'],send:['plum','↗','Send'],stop:['clay','▲','Stop']};
const KINDS={...Object.fromEntries(Object.keys(KIND).map(k=>[k,k])),read:'fetch',load:'fetch',get:'fetch',query:'fetch',input:'fetch',receive:'fetch',validate:'check',verify:'check',test:'check',decide:'check',decision:'check',if:'check',transform:'change',update:'change',compute:'change',process:'change',convert:'change',write:'save',store:'save',persist:'save',emit:'send',publish:'send',notify:'send',output:'send',error:'stop',fail:'stop',end:'stop',abort:'stop',exit:'stop'};
const BANDS=['amber','clay','slate','blue','plum']; // one tint per phase, in order
boot('steps',data=>{
  const steps=list(data.steps).map(item),used=new Set(),sides=item(data.sides??data.columns);
  const side=(s,k)=>list(k==='left'?s.left??s.manual??s.by_hand:s.right??s.uses??s.needs).map(item);
  // Sides: the left column is work done by hand or that changes every run, the right is what the step relies on.
  const wide=steps.some(s=>side(s,'left').length||side(s,'right').length);
  const heads={left:txt(sides.left)||'By hand',middle:txt(sides.middle)||'Steps',right:txt(sides.right)||'Relies on'};
  const flow=el('section','flow stack'+(wide?' wide':'')),spine=el('i','spine');
  if(txt(data.summary))header.append(callout('In short',txt(data.summary)));
  if(wide){const h=el('div','row heads');h.append(role(el('h2','tag left',heads.left),'blue'),role(el('h2','tag',heads.middle),'green'),role(el('h2','tag right',heads.right),'plum'));flow.append(h)}
  let host=flow,phase='',bands=0;
  const row=(...cells)=>{const r=el('div','row');r.append(...cells);host.append(r)};
  steps.forEach((s,i)=>{
    const p=txt(s.phase),k=pick(s.kind??s.type,KINDS,''),kind=KIND[k];
    if(p&&p!==phase){host=role(el('div','band'),BANDS[bands++%BANDS.length]);host.append(el('h2','phase',phase=p));flow.append(host)}
    if(kind)used.add(k);
    const n=String(i+1).padStart(2,'0'),cells=[step(box(s,n+(kind?' · '+kind[1]+' '+kind[2]:''),kind?.[0]),s,n+' · '+s.label)];
    if(wide)[['left','blue'],['right','plum']].forEach(([k,r])=>{
      const items=side(s,k);if(!items.length)return;
      const col=el('div','side '+k);items.forEach(x=>col.append(box(x,n+' · '+heads[k],r,'aside'))); // the hidden tag keeps the step and column in copies
      cells.push(col,el('i','tie '+k));
    });
    row(...cells);
    if(s.branch){
      const b=item(s.branch),out=el('div','branch');
      if(b.arrow)out.append(arrow(item(b.arrow),'amber'));
      out.append(box(b,'◇ Or','amber'));row(out);
    }
    if(i<steps.length-1)row(s.arrow?arrow(item(s.arrow)):el('div','arrow'));
  });
  // One line runs behind every step and arrow, across the phase bands.
  const draw=()=>{const b=flow.querySelectorAll('.step>.box:first-child'),a=flow.querySelector('.arrow'),f=flow.getBoundingClientRect();
    spine.hidden=b.length<2||!a;if(spine.hidden)return;
    const top=b[0].getBoundingClientRect(),end=b[b.length-1].getBoundingClientRect();
    Object.assign(spine.style,{left:a.getBoundingClientRect().left-f.left+parseFloat(getComputedStyle(a).paddingLeft)+4+'px',top:top.top+top.height/2-f.top+'px',height:end.top-top.top+'px'})};
  flow.append(spine);new ResizeObserver(draw).observe(flow);
  if(used.size)header.append(legend([...used].map(k=>KIND[k])));
  main.append(flow);
});
