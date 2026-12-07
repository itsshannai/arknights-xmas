// Coordinates are anchor points in the 3:2 hangar painting.
function createTree(stage, records, openLetter) {
  const painting=stage.querySelector(".hangar"),canvas=stage.querySelector("canvas");
  const ctx=canvas.getContext("2d"),container=stage.querySelector(".letters");
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const anchors=[[.709,.248,-7],[.765,.378,8],[.646,.479,-10],[.805,.597,6],[.595,.699,-5],[.734,.758,9]];
  // Bulb positions sampled from the painted strands.
  const lamps=[[0.719, 0.182], [0.716, 0.215], [0.7, 0.28], [0.725, 0.294], [0.697, 0.318], [0.756, 0.322], [0.722, 0.393], [0.725, 0.43], [0.659, 0.463], [0.812, 0.472], [0.706, 0.5], [0.8, 0.495], [0.834, 0.481], [0.738, 0.514], [0.741, 0.514], [0.647, 0.561], [0.734, 0.556], [0.613, 0.579], [0.619, 0.579], [0.669, 0.593], [0.691, 0.579], [0.787, 0.612], [0.703, 0.645], [0.781, 0.668], [0.575, 0.687], [0.812, 0.682], [0.834, 0.701], [0.859, 0.696], [0.566, 0.729], [0.606, 0.724], [0.713, 0.715], [0.778, 0.724], [0.838, 0.706], [0.569, 0.743], [0.681, 0.762], [0.772, 0.738], [0.812, 0.748], [0.831, 0.766], [0.634, 0.79], [0.662, 0.79], [0.666, 0.79], [0.738, 0.771], [0.672, 0.827], [0.706, 0.818], [0.916, 0.804]];
  const bulb=document.createElement("canvas");bulb.width=bulb.height=40;
  const brush=bulb.getContext("2d"),halo=brush.createRadialGradient(20,20,0,20,20,20);
  halo.addColorStop(0,"#fff2be");halo.addColorStop(.21,"#ffce7e");halo.addColorStop(1,"#ff9b4600");
  brush.fillStyle=halo;brush.fillRect(0,0,40,40);
  const snow=Array.from({length:74},()=>({x:Math.random(),y:Math.random(),z:Math.random()}));
  const slots=[],queue=[];
  let w=0,h=0,pw=0,ph=0,left=0,top=0,t=0,frame=0,last=0,suspended=false;
  let wake=null,flight=null,selected=null;
  function drawRecord(){
    if(!queue.length){
      const busy=new Set(slots.map(s=>s.record));
      const refill=records.map((_,i)=>i).filter(i=>!busy.has(i));
      for(let i=refill.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[refill[i],refill[j]]=[refill[j],refill[i]];}
      queue.push(...refill);
    }
    return queue.pop();
  }
  // Feathered crops let individual boughs give slightly in a gust. Their
  // pivot is the inner branch; the rigid gantry and the parcels stay still.
  const boughs=[[.62,.443,.17,.094,-1],[.793,.51,.16,.10,1],[.59,.654,.21,.115,-1],[.823,.697,.22,.13,1]];
  const foliage=[];
  function prepareFoliage(){
    for(const [u,v,bw,bh,side] of boughs){
      const tile=document.createElement("canvas");tile.width=350;tile.height=135;
      const c=tile.getContext("2d");
      c.drawImage(painting,(u-bw/2)*painting.naturalWidth,(v-bh/2)*painting.naturalHeight,bw*painting.naturalWidth,bh*painting.naturalHeight,0,0,350,135);
      c.globalCompositeOperation="destination-in";c.translate(175,67.5);c.scale(175,67.5);
      const mask=c.createRadialGradient(0,0,0,0,0,1);mask.addColorStop(0,"black");mask.addColorStop(.65,"black");mask.addColorStop(1,"transparent");
      c.fillStyle=mask;c.fillRect(-1,-1,2,2);foliage.push({u,v,bw,bh,side,tile});
    }
    draw();
  }
  if(painting.complete&&painting.naturalWidth)prepareFoliage();else painting.addEventListener("load",prepareFoliage,{once:true});
  function disturb(x,y){wake={x,y,start:t};}
  function take(slot){
    if(selected||document.querySelector("dialog[open]"))return;
    selected=slot;
    const b=slot.button.getBoundingClientRect(),paper=slot.button.querySelector(".envelope");
    const from=paper.getBoundingClientRect();
    disturb(b.x+b.width/2,b.y+b.height/2);
    if(motion.matches){openLetter(slot.record,slot.button);return;}
    const copy=paper.cloneNode(true);
    copy.classList.add("in-flight");copy.setAttribute("aria-hidden","true");
    Object.assign(copy.style,{left:from.left+"px",top:from.top+"px",width:from.width+"px",height:from.height+"px"});
    document.body.append(copy);slot.button.classList.add("empty");
    const dx=innerWidth/2-from.left-from.width/2,dy=innerHeight*.48-from.top-from.height/2;
    const anim=copy.animate([
      {transform:'rotate('+slot.angle+'deg)'},
      {transform:'translate('+dx*.36+'px,'+(dy*.36-22)+'px) rotate(-7deg) scale(1.22)',offset:.4},
      {transform:'translate('+dx+'px,'+dy+'px) rotate(0deg) scale(2.25)'}
    ],{duration:520,easing:"cubic-bezier(.26,.68,.32,1)",fill:"forwards"});
    flight={anim,copy};anim.onfinish=()=>{copy.remove();flight=null;openLetter(slot.record,slot.button);};
  }
  anchors.forEach(([u,v,angle],i)=>{
    const button=document.createElement("button");
    button.className="mail-hook";button.type="button";button.setAttribute("aria-label","拆开枝头第"+(i+1)+"封匿名信");
    button.innerHTML='<span class="pendant"><span class="thread"></span><span class="envelope"><span class="flap"></span><span class="wax"></span></span></span>';
    button.style.setProperty("--tilt",angle+"deg");button.style.setProperty("--delay",(-i*.73)+"s");
    const slot={button,u,v,angle,record:drawRecord()};slots.push(slot);container.append(button);
    button.addEventListener("click",()=>take(slot));
    button.addEventListener("pointerenter",()=>disturb(left+u*pw,top+v*ph));
  });
  function layout(){
    w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);
    const narrow=w<=700;
    ph=narrow?Math.min(h*.83,w*1.60):Math.min(h,w*.86);pw=ph*1.5;
    left=(narrow?w*.50:w*.70)-.719*pw;top=narrow?(h-ph)*.31:(h-ph)*.45;
    Object.assign(painting.style,{width:pw+"px",height:ph+"px",left:left+"px",top:top+"px"});
    for(const slot of slots)Object.assign(slot.button.style,{left:(left+slot.u*pw)+"px",top:(top+slot.v*ph)+"px"});
    draw();
  }
  function draw(){
    if(!w||!h)return;
    ctx.clearRect(0,0,w,h);
    const age=wake?t-wake.start:10;
    for(const b of foliage){
      const x=left+b.u*pw,y=top+b.v*ph,bw=b.bw*pw,bh=b.bh*ph;
      const kick=age<1.8?Math.exp(-Math.hypot(wake.x-x,wake.y-y)/110-age*2)*Math.sin(age*13)*.08:0;
      ctx.save();ctx.translate(x-b.side*bw*.34,y);ctx.rotate(motion.matches?0:b.side*(.009*Math.sin(t*1.25+b.v*8)+kick));
      ctx.drawImage(b.tile,b.side*bw*.34-bw/2,-bh/2,bw,bh);ctx.restore();
    }
    // A wave travels through the bulbs nearest the hook that was touched.
    for(const [u,v] of lamps){
      const x=left+u*pw,y=top+v*ph;
      const wave=age<1.55?Math.exp(-Math.pow((Math.hypot(x-wake.x,y-wake.y)-age*ph*.34)/(ph*.044),2)):0;
      const glow=.20+.23*Math.sin(t*1.8+u*78+v*25)+wave*.66;
      if(glow<=0)continue;
      const radius=Math.max(2,ph*.008)*(1+wave*.65);
      ctx.globalAlpha=Math.min(.98,glow);ctx.drawImage(bulb,x-radius,y-radius,radius*2,radius*2);
    }
    ctx.globalAlpha=1;ctx.fillStyle="#e6eff3";
    for(const f of snow){
      const x=(f.x*w+t*(4+f.z*11)+Math.sin(t*.45+f.x*8)*4+w)%w,y=(f.y*h+t*(9+f.z*20))%h;
      ctx.globalAlpha=.13+.39*f.z;ctx.beginPath();ctx.ellipse(x,y,.55+f.z,1+f.z*1.3,-.38,0,Math.PI*2);ctx.fill();
    }
    if(age<1.5&&!motion.matches)for(let i=0;i<24;i++){
      const s=snow[i];ctx.globalAlpha=(1-age/1.5)*(.3+s.z*.5);
      const x=wake.x+(s.x-.5)*(30+age*94),y=wake.y+(s.y-.5)*16-17*Math.sin(Math.PI*age/1.5)+age*age*(21+s.z*28);
      ctx.fillRect(x,y,1+s.z,1+s.z);
    }
    ctx.globalAlpha=1;
  }
  function tick(now){t+=last?Math.min(50,now-last)/1000:0;last=now;draw();frame=requestAnimationFrame(tick);}
  function sync(){cancelAnimationFrame(frame);last=0;draw();if(!document.hidden&&!suspended&&!motion.matches)frame=requestAnimationFrame(tick);}
  function cancelFlight(){if(flight){flight.anim.cancel();flight.copy.remove();flight=null;selected.button.classList.remove("empty");selected=null;}}
  stage.addEventListener("pointermove",e=>{
    if(suspended||selected||motion.matches)return;
    const u=(e.clientX-left)/pw,v=(e.clientY-top)/ph;
    if(v>.18&&v<.86&&Math.abs(u-.72)<(v-.11)*.30&&(!wake||t-wake.start>.22))disturb(e.clientX,e.clientY);
  });
  new ResizeObserver(layout).observe(canvas);motion.addEventListener("change",sync);document.addEventListener("visibilitychange",sync);
  layout();sync();
  return {
    pause(value){suspended=value;stage.classList.toggle("paused",value);sync();},
    cancelFlight,
    replacePicked(){if(selected){selected.record=drawRecord();selected.button.classList.remove("empty");selected=null;}}
  };
}
