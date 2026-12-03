// Each point is sampled from its author's writing. Idle rendering draws a
// scattered subset; bringing a cluster forward reveals its finer strokes.
function createTree(canvas, records, featured, onRead) {
  const ctx=canvas.getContext("2d");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const raster=document.createElement("canvas");
  const pen=raster.getContext("2d",{willReadFrequently:true});
  const tau=Math.PI*2;
  const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x));
  const smooth=t=>t*t*(3-2*t);
  let seed=1225;
  function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  function opening(wish){
    const first=wish.match(/^[^。！？]+[。！？]?/)?.[0]||wish;
    return first.length<=34?first:(first.match(/^.{4,30}?[，；：]/)?.[0]||first.slice(0,30)+"…");
  }
  function sample(text){
    const limit=innerWidth<600?14:21, lines=[];
    let row="";
    for(const part of text.match(/[^，。！？；：、]+[，。！？；：、]*/gu)||[text]){
      if(row && row.length+part.length>limit){lines.push(row);row="";}
      row+=part;
      while(row.length>limit){lines.push(row.slice(0,limit));row=row.slice(limit);}
    }
    if(row)lines.push(row);
    raster.width=Math.max(...lines.map(line=>line.length))*30+10;
    raster.height=lines.length*39+6;
    pen.textAlign="center";pen.textBaseline="middle";
    pen.font='500 28px "Songti SC","Noto Serif CJK SC",serif';pen.fillStyle="white";
    lines.forEach((line,i)=>pen.fillText(line,raster.width/2,i*39+21));
    const pixels=pen.getImageData(0,0,raster.width,raster.height).data,points=[];
    for(let y=1;y<raster.height;y+=2)for(let x=1;x<raster.width;x+=2){
      if(pixels[(y*raster.width+x)*4+3]>62)points.push({u:x-raster.width/2,v:y-raster.height/2});
    }
    // Shuffle once so the low-detail tree uses strokes from every glyph.
    for(let i=points.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[points[i],points[j]]=[points[j],points[i]];}
    return {points,lines,width:raster.width,height:raster.height};
  }
  const groups=records.map((record,index)=>{
    const t=Math.sqrt((index+.45)/records.length),level=t*7,fringe=level%1;
    const glyph=sample(opening(record.wish));
    return {index,t,level:(Math.floor(level)+.75*fringe)/7,
      radius:(.026+.96*t)*(.64+.36*fringe),angle:index*2.39996+random()*.17,
      tint:random(),jitter:random(),glyph,x:0,y:0,z:0,ox:0,oy:0,vx:0,vy:0};
  });
  featured.forEach(({index,button},i)=>Object.assign(groups[index],{
    t:[.35,.60,.80][i],level:[.33,.56,.78][i],radius:[.32,.58,.70][i],angle:[-.85,.87,-.67][i],button
  }));
  const palette=["#557c73","#739c84","#91be9a","#b3d8b1","#dde8b7","#e7c886","#ffdf9e","#ffefcb","#cf947e"];
  const bins=palette.map(()=>[]);
  const stars=Array.from({length:96},()=>({x:random(),y:random(),depth:random(),phase:random()*tau}));
  const lights=Array.from({length:185},(_,i)=>({t:(i+.5)/185,seed:random(),r:random()}));
  let w,h,height,radius,top,cx,phase=0,inertia=0,frame,last=0,cursor=null;
  let selected=null,progress=0,direction=0,readyAt=0,frozen=false;
  function resize(){
    const b=canvas.getBoundingClientRect();w=b.width;h=b.height;cx=w/2;
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    const room=h-Math.max(65,h*.09)-Math.max(99,h*.15);
    height=Math.min(room,w*1.42);radius=Math.min(w*.41,height*.47);
    top=Math.max(65,h*.09)+(room-height)*.45;draw(performance.now(),0);
  }
  function glint(x,y,r){
    ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+r*.10,y-r*.13,x+r*.78,y);
    ctx.quadraticCurveTo(x+r*.10,y+r*.10,x,y+r);ctx.quadraticCurveTo(x-r*.10,y+r*.10,x-r*.78,y);
    ctx.quadraticCurveTo(x-r*.10,y-r*.10,x,y-r);ctx.fill();
  }
  function draw(now,dt){
    if(!w||!h)return;
    const sec=reduced.matches?0:now*.001;
    if(direction){
      progress=clamp(progress+direction*dt/(direction>0?1050:880));
      if(progress===1&&direction>0){direction=0;readyAt=now;}
      if(progress===0&&direction<0){direction=0;selected=null;document.body.classList.remove("reading-sky");}
    }
    const mix=smooth(progress);
    ctx.clearRect(0,0,w,h);
    for(const s of stars){
      const x=(w*s.x+Math.sin(sec*.13+s.phase)*7+w)%w,y=(s.y*h+sec*(2+s.depth*6))%h;
      ctx.fillStyle=s.depth>.85?"#ecd5a1":"#b9cacc";ctx.globalAlpha=(.1+s.depth*.4)*(1-.78*mix);
      ctx.fillRect(x,y,1+s.depth*.7,1+s.depth*.7);
    }
    for(const bin of bins)bin.length=0;
    for(const g of groups){
      const a=g.angle+phase,z=Math.cos(a),sx=Math.sin(a);
      g.z=z;
      const x=cx+sx*radius*g.radius,y=top+height*(.05+.80*g.level)+z*radius*g.radius*.17;
      if(dt && !reduced.matches){
        const dx=x+g.ox-(cursor?.x??-10000),dy=y+g.oy-(cursor?.y??-10000);
        const reach=Math.min(104,radius*.37),distance=Math.max(1,Math.hypot(dx,dy));
        const force=cursor&&now-cursor.time<220?Math.max(0,1-distance/reach):0;
        const step=dt/16.667;
        g.vx=(g.vx+(dx/distance*force*2.3-g.ox*.037)*step)*Math.pow(.83,step);
        g.vy=(g.vy+(dy/distance*force*2.3-g.oy*.037)*step)*Math.pow(.83,step);
        g.ox+=g.vx*step;g.oy+=g.vy*step;
      }
      g.x=x+g.ox;g.y=y+g.oy;
      g.span=height*(.071+.070*g.t)*(.56+.44*Math.abs(z));
      g.slope=sx*.56-.09;
      if(g.button){
        g.button.style.visibility=z>-.05&&progress<.06?"visible":"hidden";
        g.button.style.transform=`translate(${g.x}px,${g.y}px) translate(-50%,-50%)`;
      }
      if(g===selected)continue;
      const lit=(z+1)/2;
      const bin=g.tint>.92?8:g.tint>.76?5+Math.floor(lit*2):Math.min(4,Math.floor(lit*4.8));
      const dest=bins[bin];
      const points=g.glyph.points;
      for(let i=0;i<Math.min(points.length,42);i++){
        const u=points[i].u/g.glyph.width,v=points[i].v/g.glyph.height;
        dest.push(g.x+u*g.span,g.y+u*g.span*g.slope+v*height*.027);
      }
    }
    const dot=clamp(height*.0027,1.05,1.9);
    bins.forEach((bin,i)=>{
      ctx.fillStyle=palette[i];ctx.globalAlpha=(.55+Math.min(i,4)*.085)*(1-.91*mix);
      const r=i>4?dot*1.12:dot;
      for(let j=0;j<bin.length;j+=2)ctx.fillRect(bin[j],bin[j+1],r,r);
    });
    // Fine pin lights define a second, independent helix in the crown.
    for(const l of lights){
      const a=l.t*tau*4.3+phase,z=Math.cos(a);
      const x=cx+Math.sin(a)*radius*(.03+l.t*.98),y=top+height*(.047+l.t*.8)+z*radius*l.t*.17;
      ctx.globalAlpha=(.26+.68*(z+1)/2)*(1-.91*mix)*(.84+.16*Math.sin(sec*1.3+l.seed*20));
      ctx.fillStyle="#ffe3aa";ctx.fillRect(x,y,dot+1,dot+1);
      if(l.r>.89)glint(x,y,height*.007);
    }
    ctx.globalAlpha=1-.94*mix;const r=height*.043;
    const halo=ctx.createRadialGradient(cx,top,0,cx,top,r*2.5);
    halo.addColorStop(0,"#ffdb8dcc");halo.addColorStop(.32,"#ffca7d41");halo.addColorStop(1,"#eab25a00");
    ctx.fillStyle=halo;ctx.fillRect(cx-r*2.5,top-r*2.5,r*5,r*5);ctx.fillStyle="#ffedbc";glint(cx,top,r);
    if(selected){
      const g=selected,points=g.glyph.points,zoom=Math.min(1.45,(w-48)/g.glyph.width);
      const dx=cx-g.x,dy=h*.46-g.y;
      // The particles arrive on the actual glyph strokes. Restore subpixel
      // coverage at rest so fine counters remain open at phone sizes.
      const ink=smooth(clamp((progress-.86)/.14));
      for(let i=0;i<points.length;i++){
        const {u,v}=points[i],ux=u/g.glyph.width,uy=v/g.glyph.height;
        const t=smooth(clamp((progress-(i%17)*.006)/.90));
        if(i>=42 && t<.015)continue;
        const curve=Math.sin(Math.PI*t);
        const px=g.x+dx*t+ux*g.span*(1-t)+u*zoom*t+curve*Math.sin(i*.71)*radius*.24;
        const py=g.y+dy*t+(ux*g.span*g.slope+uy*height*.027)*(1-t)+v*zoom*t+curve*(Math.cos(i*.31)*height*.09-height*.11);
        ctx.globalAlpha=(i<42?.98:clamp(t*5))*(1-ink*.97);
        ctx.fillStyle=i%7===0?"#ffdaa3":"#fff0ca";
        const diameter=dot*(1-t)+2.25*zoom*t;ctx.fillRect(px,py,diameter,diameter);
      }
      if(ink>.001){
        ctx.save();ctx.translate(cx,h*.46);ctx.scale(zoom,zoom);
        ctx.globalAlpha=ink;ctx.fillStyle="#fff0cd";ctx.textAlign="center";ctx.textBaseline="middle";
        ctx.font='500 28px "Songti SC","Noto Serif CJK SC",serif';
        g.glyph.lines.forEach((line,i)=>ctx.fillText(line,0,i*39+21-g.glyph.height/2));
        ctx.restore();
      }
      if(progress>.81){
        ctx.globalAlpha=clamp((progress-.81)/.19);ctx.fillStyle="#e6c897";ctx.textAlign="center";
        ctx.font='16px "Songti SC",serif';ctx.fillText("—— "+records[g.index].name,cx,h*.46+g.glyph.height*zoom/2+32);
      }
    }
    ctx.globalAlpha=1;
    if(selected && !direction && progress===1 && !frozen && now-readyAt>Math.max(1500,opening(records[selected.index].wish).length*82)){
      frozen=true;onRead(selected.index);
    }
  }
  function tick(now){
    const dt=last?Math.min(40,now-last):0;last=now;
    if(!selected){phase+=dt*(.000085+inertia);inertia*=Math.exp(-dt/230);}
    draw(now,dt);frame=requestAnimationFrame(tick);
  }
  function resume(){
    cancelAnimationFrame(frame);last=0;
    if(reduced.matches && selected){if(direction<0){selected=null;progress=0;}else if(!frozen){frozen=true;progress=1;onRead(selected.index);}direction=0;}
    if(!selected)document.body.classList.remove("reading-sky");
    draw(performance.now(),0);
    if(!document.hidden&&!reduced.matches)frame=requestAnimationFrame(tick);
  }
  new ResizeObserver(resize).observe(canvas);document.addEventListener("visibilitychange",resume);reduced.addEventListener("change",resume);
  resize();resume();
  return {
    touch(x,y){cursor={x,y,time:performance.now()};},
    turn(dx){phase+=dx*.006;inertia=reduced.matches?0:dx*.00005;draw(performance.now(),0);},
    pick(x,y){
      let best=null,min=Infinity;
      for(const g of groups){
        const score=Math.hypot((x-g.x)*.7,y-g.y)+(1-g.z)*3;
        if(score<min){min=score;best=g;}
      }
      return min<Math.max(25,radius*.19)?best.index:null;
    },
    select(index){
      selected=groups[index];direction=1;progress=0;frozen=false;readyAt=0;cursor=null;
      document.body.classList.add("reading-sky");if(reduced.matches)resume();
    },
    returnHome(){
      if(!selected)return;
      frozen=false;direction=-1;if(reduced.matches)resume();
    },
    get busy(){return !!selected;},
    get active(){return selected?.index??null;}
  };
}
