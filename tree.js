// Positions live in the painting's coordinates, so paper tags and lamps stay
// attached to the same branches on a phone, a wide screen, or while panning.
function createTree(canvas, records, onRead) {
  const stage=canvas.parentElement, painting=stage.querySelector(".hangar");
  const ctx=canvas.getContext("2d"), motion=matchMedia("(prefers-reduced-motion: reduce)");
  const tau=2*Math.PI;
  let seed=1225;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const branches=records.map((_,index)=>{
    const level=Math.sqrt((index+.5)/records.length);
    return {u:.719+(random()-.5)*.43*level,v:.178+level*.672,phase:random()*tau};
  });
  const snow=Array.from({length:44},()=>({x:random(),y:random(),depth:random(),phase:random()*tau}));
  let w,h,pw,ph,left,top,frame=0,previous=0,time=0,pan=0,targetPan=0,visible=false,selection=null;
  let pointer=null, lamps=[];
  function warmLamps(){
    // Sample practical bulbs in the scene once, rather than inventing a second garland.
    const tile=document.createElement("canvas");tile.width=300;tile.height=200;
    const pen=tile.getContext("2d",{willReadFrequently:true});
    pen.drawImage(painting,0,0,300,200);
    let data;
    try{data=pen.getImageData(0,0,300,200).data;}catch{ return; } // Local file preview may isolate images.
    const spots=[];
    for(let y=36;y<168;y+=5)for(let x=148;x<282;x+=5){
      const level=(y-34)/136;
      if(Math.abs(x/300-.719)>.215*level)continue;
      let best=0,px,py;
      for(let j=y;j<y+5;j++)for(let i=x;i<x+5;i++){
        const k=(j*300+i)*4,r=data[k],g=data[k+1],b=data[k+2];
        const score=r>165 && g>105 && r>b*1.35 ? r+g-b : 0;
        if(score>best){best=score;px=i;py=j;}
      }
      if(best>265)spots.push({u:(px+.5)/300,v:(py+.5)/200,phase:random()*tau});
    }
    lamps=spots;
  }
  if(painting.complete&&painting.naturalWidth)warmLamps();else painting.addEventListener("load",warmLamps,{once:true});
  function layout(){
    w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    const narrow=w<701;
    ph=narrow?Math.min(h*.87,w*1.67):Math.min(h,w*.86);
    pw=ph*1.5;left=narrow?w*.50-.719*pw:w*.70-.719*pw;
    top=narrow?(h-ph)*.40:(h-ph)*.49;
    painting.style.width=pw+"px";painting.style.height=ph+"px";
    painting.style.left=left+"px";painting.style.top=top+"px";
    draw();
  }
  function ink(phrase){
    const tile=document.createElement("canvas");tile.width=460;tile.height=60;
    const pen=tile.getContext("2d",{willReadFrequently:true});
    pen.font='26px "Songti SC",serif';pen.textAlign="center";pen.textBaseline="middle";
    pen.fillText(phrase,230,30,440);
    const data=pen.getImageData(0,0,460,60).data,points=[];
    for(let y=3;y<58;y+=2)for(let x=2;x<458;x+=2)if(data[(460*y+x)*4+3]>55)points.push([x-230,y-30,random()]);
    return points;
  }
  function draw(){
    if(!w||!h)return;
    ctx.clearRect(0,0,w,h);
    painting.style.transform='translateX('+pan+'px)';
    const ox=left+pan;
    const breath=1-Math.min(1,(selection?.elapsed||0)/800);
    ctx.fillStyle="#ffdfa5";
    for(const light of lamps){
      const wave=.5+.5*Math.sin(time*.85+light.phase);
      ctx.globalAlpha=(.08+.30*wave**3)*breath;
      ctx.beginPath();ctx.arc(ox+pw*light.u,top+ph*light.v,Math.max(.65,ph*.0015),0,tau);ctx.fill();
    }
    // Each operator has a folded note in the canopy. Only the nearest
    // folds catch the light; their locations remain stable for picking.
    for(const b of branches){
      const x=ox+b.u*pw,y=top+b.v*ph;
      const near=pointer?Math.max(0,1-Math.hypot(pointer.x-x,pointer.y-y)/35):0;
      const size=(.65+.17*b.phase+near)*ph/650;
      ctx.globalAlpha=(.24+.33*Math.max(0,Math.cos(b.phase))+near*.26)*breath;
      ctx.fillStyle=b.phase<2?"#a87e50":"#f1d49c";
      ctx.beginPath();ctx.moveTo(x-size,y);ctx.lineTo(x+size,y-size*.45);
      ctx.lineTo(x+size*.52,y+size*.65);ctx.closePath();ctx.fill();
    }
    for(const flake of snow){
      const x=((flake.x*w+time*(2+flake.depth*8)+Math.sin(time*.34+flake.phase)*5)%w+w)%w;
      const y=(flake.y*h+time*(8+flake.depth*18))%h;
      ctx.globalAlpha=.09+flake.depth*.32;ctx.fillStyle="#d9e3e8";
      ctx.beginPath();ctx.ellipse(x,y,.45+.65*flake.depth,.75+flake.depth,-.34,0,tau);ctx.fill();
    }
    // A brushed branch sheds a few cold grains and briefly catches lamplight.
    if(pointer&&!motion.matches){
      const age=time-pointer.time;
      if(age<1.15)for(const [i,b] of branches.entries()){
        const x=ox+b.u*pw,y=top+b.v*ph;
        const strength=Math.max(0,1-Math.hypot(x-pointer.x,y-pointer.y)/46)*(1-age/1.15);
        if(!strength)continue;
        ctx.globalAlpha=strength*.85;ctx.fillStyle=i%4?"#dce4df":"#e9bd79";
        ctx.fillRect(x+Math.sin(b.phase)*age*12,y+age*age*(16+i%24),1.3,1.5);
      }
    }
    if(selection){
      const s=selection,p=Math.min(1,s.elapsed/760),ease=p*p*(3-2*p);
      const start=branches[s.index],sx=ox+start.u*pw,sy=top+start.v*ph;
      const tx=w*.5,ty=h*.48,scale=Math.min(1.35,(w-48)/460);
      ctx.globalAlpha=.58*ease;ctx.fillStyle="#08141d";ctx.fillRect(0,0,w,h);
      ctx.fillStyle="#ffe2ac";
      if(p<1)for(const [u,v,r] of s.points){
        const spread=Math.sin(Math.PI*p);
        const x=sx+(tx-sx+u*scale)*ease+Math.sin(r*tau)*spread*35;
        const y=sy+(ty-sy+v*scale)*ease-spread*(12+r*31);
        ctx.globalAlpha=.30+.56*p;ctx.fillRect(x,y,1.35,1.45);
      }
      if(p>.76){
        ctx.globalAlpha=(p-.76)/.24;ctx.fillStyle="#fff0d4";ctx.font=(26*scale)+'px "Songti SC",serif';
        ctx.textAlign="center";ctx.fillText(s.phrase,tx,ty+8*scale,440*scale);
      }
    }
    ctx.globalAlpha=1;
  }
  function tick(now){
    const dt=previous?Math.min(50,now-previous):0;previous=now;time+=dt/1000;
    pan+=(targetPan-pan)*(1-Math.exp(-dt/115));
    if(selection)selection.elapsed+=dt;
    draw();
    if(selection&&selection.elapsed>=1120&&!selection.open){
      selection.open=true;onRead(selection.index);return;
    }
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);previous=0;
    if(!visible||document.hidden)return;
    draw();
    if(motion.matches&&selection&&!selection.open){selection.open=true;onRead(selection.index);}
    if(!motion.matches&&!selection?.open)frame=requestAnimationFrame(tick);
  }
  new ResizeObserver(layout).observe(canvas);motion.addEventListener("change",sync);document.addEventListener("visibilitychange",sync);
  return {
    setVisible(value){visible=value;selection=null;pointer=null;pan=targetPan=0;stage.classList.remove("lifting");if(value)layout();sync();},
    touch(x,y){pointer={x,y,time};},
    turn(dx){if(!motion.matches)targetPan=Math.max(-pw*.045,Math.min(pw*.045,targetPan+dx*.28));},
    pick(x,y){
      let index=null,best=Math.min(45,ph*.07);
      branches.forEach((b,i)=>{const d=Math.hypot(left+pan+b.u*pw-x,top+b.v*ph-y);if(d<best){best=d;index=i;}});
      return index;
    },
    select(index){
      const phrase=records[index].wish.split(/[，。！？；：]/u).find(Boolean)?.slice(0,17)||records[index].name;
      selection={index,phrase,points:motion.matches?[]:ink(phrase),elapsed:0,open:false};
      stage.classList.add("lifting");sync();
    },
    returnHome(){selection=null;stage.classList.remove("lifting");sync();},
    get busy(){return !!selection;}
  };
}
