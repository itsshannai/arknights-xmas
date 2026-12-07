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
  // Sprites are painted once at a larger scale. Lens bloom belongs to the
  // few luminous cores; the finer grains keep their soft individual edges.
  function lens(red,green,blue){
    const tile=document.createElement("canvas");tile.width=tile.height=48;
    const g=tile.getContext("2d"),gradient=g.createRadialGradient(24,24,0,24,24,24);
    for(const [stop,alpha] of [[0,1],[.12,.98],[.25,.70],[.45,.18],[.72,.044],[1,0]]){
      gradient.addColorStop(stop,`rgba(${red},${green},${blue},${alpha})`);
    }
    g.fillStyle=gradient;g.fillRect(0,0,48,48);return tile;
  }
  const jade=[lens(50,145,146),lens(99,204,184),lens(176,241,218)];
  const frost=[lens(82,129,185),lens(141,190,224),lens(217,237,252)];
  const garnet=[lens(177,66,90),lens(224,111,112),lens(251,177,146)];
  const gilt=[lens(200,135,96),lens(247,196,151),lens(255,233,190)];
  const grainCount=135;
  const haze=new Map([[jade,lens(59,190,157)],[frost,lens(111,160,231)],
    [garnet,lens(229,94,124)],[gilt,lens(247,183,112)]]);
  function grains(group){
    const tile=document.createElement("canvas");tile.width=240;tile.height=88;
    const g=tile.getContext("2d");
    const ribbon=Math.cos(group.angle-group.t*tau*2.45);
    const colors=ribbon>.88?garnet:ribbon>.64?gilt:ribbon<-.48?frost:jade;
    g.globalCompositeOperation="lighter";
    g.globalAlpha=.24;
    g.drawImage(haze.get(colors),4,9,232,66);
    // A few hairline needles catch light between the separate motes.
    const glazes=colors===jade?["#48a795","#b6ebca"]:colors===frost?["#679ed3","#c5def6"]:
      colors===garnet?["#d57588","#ffd1b3"]:["#d7a76e","#ffddad"];
    for(let k=0;k<8;k++){
      const x=12+random()*165,y=27+random()*28,len=12+random()*42;
      const gradient=g.createLinearGradient(x,y,x+len,y);
      gradient.addColorStop(0,"transparent");gradient.addColorStop(.48,glazes[k%2]);gradient.addColorStop(1,"transparent");
      g.strokeStyle=gradient;g.lineWidth=1+random();g.globalAlpha=.45+random()*.27;
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+len*.48,y-3,x+len,y-5-random()*6);g.stroke();
    }
    const points=group.glyph.points;
    for(let i=0;i<Math.min(grainCount,points.length);i++){
      const u=points[i].u/group.glyph.width,v=points[i].v/group.glyph.height;
      const x=120+u*220,y=44+v*56+u*u*13;
      const depth=random(),diameter=depth>.96?21:4.6+depth*7.7;
      g.globalAlpha=.63+depth*.37;
      g.drawImage(colors[depth>.86?2:depth>.40?1:0],x-diameter/2,y-diameter/2,diameter,diameter);
      if(group.t<.52 && depth>.86){
        g.globalAlpha=(1-group.t/.52)*.78;
        g.drawImage(colors[2],x-diameter*.63,y-diameter*.63,diameter*1.26,diameter*1.26);
      }
    }
    return tile;
  }
  groups.forEach(group=>{group.texture=grains(group);});
  const sorted=groups.slice();
  const stars=Array.from({length:96},()=>({x:random(),y:random(),depth:random(),phase:random()*tau}));
  const lights=Array.from({length:185},(_,i)=>({t:(i+.5)/185,seed:random(),r:random()}));
  let w,h,height,radius,top,cx,phase=0,inertia=0,frame,last=0,cursor=null;
  let visible=true;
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
      ctx.globalAlpha=(.13+s.depth*.57)*(1-.78*mix);
      const d=1.9+3.6*s.depth;
      ctx.drawImage(s.depth>.8?gilt[1]:frost[1],x-d/2,y-d/2,d,d);
    }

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
    }
    sorted.sort((a,b)=>a.z-b.z);
    const dot=clamp(height*.0018,.8,1.3);
    for(const g of sorted){
      if(g===selected)continue;
      const front=(g.z+1)*.5;
      ctx.globalAlpha=(.23+.77*front**1.2)*(1-.94*mix);
      ctx.save();ctx.translate(g.x,g.y);
      ctx.transform(1,g.slope,0,1,0,0);
      const sw=g.span*240/220,sh=height*.027*88/56;
      ctx.drawImage(g.texture,-sw/2,-sh/2,sw,sh);
      ctx.restore();
    }
    // The copper wire darkens behind the crown. Tiny sealed letters hang on
    // its front-facing turns, with warm light caught on the fold of each flap.
    let lastLamp=null;
    for(const light of lights){
      const angle=light.t*tau*4.3+phase,depth=Math.cos(angle);
      const x=cx+Math.sin(angle)*radius*(.03+light.t*.98);
      const y=top+height*(.047+light.t*.8)+depth*radius*light.t*.17;
      if(lastLamp && depth>.06){
        ctx.globalAlpha=(1-mix)*depth*.72;
        ctx.lineWidth=.7*dot;ctx.strokeStyle="#dca16f";ctx.beginPath();
        ctx.moveTo(lastLamp.x,lastLamp.y);ctx.quadraticCurveTo((lastLamp.x+x)/2,(lastLamp.y+y)/2+dot*2.7,x,y);ctx.stroke();
        if(light.seed>.91){
          const size=(3.7+light.t*3.4)*dot;ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(angle)*.28);
          ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,size*.65);ctx.stroke();
          ctx.fillStyle="#f4dbab";ctx.fillRect(-size*.72,size*.65,size*1.44,size);
          ctx.beginPath();ctx.moveTo(-size*.72,size*.65);ctx.lineTo(0,size*1.22);ctx.lineTo(size*.72,size*.65);ctx.strokeStyle="#9f6854";ctx.stroke();ctx.restore();
        }
      }
      lastLamp={x,y};
    }
    // Fine pin lights define a second, independent helix in the crown.
    for(const l of lights){
      const a=l.t*tau*4.3+phase,z=Math.cos(a);
      const x=cx+Math.sin(a)*radius*(.03+l.t*.98),y=top+height*(.047+l.t*.8)+z*radius*l.t*.17;
      ctx.globalAlpha=(.26+.68*(z+1)/2)*(1-.91*mix)*(.84+.16*Math.sin(sec*1.3+l.seed*20));
      const flare=(l.r>.88?9:4.7)*dot*(1+.32*(1-l.t)*Math.max(0,z));
      ctx.drawImage(gilt[l.r>.6?2:1],x-flare/2,y-flare/2,flare,flare);
      if(l.r>.96){ctx.fillStyle="#ffe1c1";glint(x,y,height*.0055);}
    }
    ctx.globalAlpha=1-.94*mix;const r=height*.039;
    const halo=ctx.createRadialGradient(cx,top,0,cx,top,r*3.3);
    halo.addColorStop(0,"#ffe7c4c9");halo.addColorStop(.27,"#f6af962f");halo.addColorStop(1,"#aa627400");
    ctx.fillStyle=halo;ctx.fillRect(cx-r*3.3,top-r*3.3,r*6.6,r*6.6);ctx.save();ctx.translate(cx,top);ctx.rotate(Math.PI/4);ctx.fillStyle="#d9a58c";glint(0,0,r*.54);ctx.restore();
    ctx.fillStyle="#fff1d7";glint(cx,top,r);
    if(selected){
      const g=selected,points=g.glyph.points,zoom=Math.min(1.45,(w-48)/g.glyph.width);
      const dx=cx-g.x,dy=h*.46-g.y;
      // The particles arrive on the actual glyph strokes. Restore subpixel
      // coverage at rest so fine counters remain open at phone sizes.
      const ink=smooth(clamp((progress-.86)/.14));
      for(let i=0;ink<1 && i<points.length;i++){
        const {u,v}=points[i],ux=u/g.glyph.width,uy=v/g.glyph.height;
        const t=smooth(clamp((progress-(i%17)*.006)/.90));
        if(i>=grainCount && t<.015)continue;
        const curve=Math.sin(Math.PI*t);
        const px=g.x+dx*t+ux*g.span*(1-t)+u*zoom*t+curve*Math.sin(i*.71)*radius*.24;
        const py=g.y+dy*t+(ux*g.span*g.slope+uy*height*.027)*(1-t)+v*zoom*t+curve*(Math.cos(i*.31)*height*.09-height*.11);
        ctx.globalAlpha=(i<grainCount?.98:clamp(t*5))*(1-ink*.97);
        const diameter=(dot*3.2+zoom*2.8*t)*(i%11===0?1.24:1);
        ctx.drawImage(i%11===0?gilt[2]:i%5===0?jade[2]:frost[2],px-diameter/2,py-diameter/2,diameter,diameter);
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
    if(visible&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(tick);
  }
  new ResizeObserver(resize).observe(canvas);document.addEventListener("visibilitychange",resume);reduced.addEventListener("change",resume);
  resize();resume();
  return {
    setVisible(value){
      visible=value;
      if(!value){selected=null;direction=0;progress=0;frozen=false;}
      resume();
    },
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
