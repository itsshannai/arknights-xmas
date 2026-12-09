// Hooks, candle flames and window masks use normalized painting coordinates.
function createTree(stage, records, openLetter) {
  const painting=stage.querySelector(".hangar"),canvas=stage.querySelector("canvas");
  const ctx=canvas.getContext("2d"),container=stage.querySelector(".letters");
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const portraitLayout=matchMedia("(max-aspect-ratio: 1/1)");
  const rooms=[
    {anchors:[[.66,.235,-8],[.739,.355,7],[.585,.461,-7],[.79,.544,10],[.52,.659,-9],[.685,.705,5]],
     lamps:[[.688,.106],[.663,.223],[.6,.296],[.768,.367],[.612,.447],[.503,.499],[.749,.524],[.585,.602],[.452,.624],[.893,.655],[.694,.69]],
     window:[[.43,0],[1,0],[1,.69],[.94,.69],[.70,.145],[.36,.69],[.32,.69]]},
    {anchors:[[.52,.379,-8],[.599,.444,7],[.388,.491,-7],[.667,.553,10],[.321,.632,-9],[.554,.66,5]],
     lamps:[[.535,.315],[.492,.389],[.403,.431],[.669,.469],[.407,.512],[.284,.546],[.635,.559],[.228,.61],[.401,.598],[.856,.63],[.555,.649]],
     window:[[.30,.229],[1,.218],[1,.642],[.94,.642],[.534,.332],[.16,.62]]}
  ];
  const room=()=>rooms[Number(portraitLayout.matches)];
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
  const foliage=[];
  function prepareFoliage(){
    foliage.length=0;
    if(!painting.naturalWidth)return;
    for(const [u,v,angle] of room().anchors){
      const bw=.145,bh=.07,side=Math.sign(angle);
      const tile=document.createElement("canvas");tile.width=350;tile.height=135;
      const c=tile.getContext("2d");
      c.drawImage(painting,(u-bw/2)*painting.naturalWidth,(v-bh/2)*painting.naturalHeight,bw*painting.naturalWidth,bh*painting.naturalHeight,0,0,350,135);
      c.globalCompositeOperation="destination-in";c.translate(175,67.5);c.scale(175,67.5);
      const mask=c.createRadialGradient(0,0,0,0,0,1);mask.addColorStop(0,"black");mask.addColorStop(.65,"black");mask.addColorStop(1,"transparent");
      c.fillStyle=mask;c.fillRect(-1,-1,2,2);foliage.push({u,v,bw,bh,side,tile});
    }
    draw();
  }
  painting.addEventListener("load",prepareFoliage);
  if(painting.complete)prepareFoliage();
  function disturb(x,y){wake={x,y,start:t};}
  function emboss(slot){
    const record=records[slot.record],text=record.name+record.wish;
    const mark=/斯卡蒂|海浪|潮汐|海岸/.test(text)?"✥":/花|梅|兰/.test(text)?"✿":/雪|霜|冰/.test(text)?"❄":/乐|琴|歌/.test(text)?"♫":"✧";
    slot.button.querySelector(".wax").textContent=mark;
    slot.button.dataset.seal=mark;
  }
  function take(slot){
    if(selected||document.querySelector("dialog[open]"))return;
    selected=slot;
    const b=slot.button.getBoundingClientRect(),paper=slot.button.querySelector(".envelope");
    const from=paper.getBoundingClientRect();
    disturb(b.x+b.width/2,b.y+b.height/2);
    slot.button.classList.add("empty");
    if(motion.matches){openLetter(slot.record,slot.button);return;}
    const copy=paper.cloneNode(true);
    copy.classList.add("in-flight");copy.setAttribute("aria-hidden","true");
    Object.assign(copy.style,{left:from.left+"px",top:from.top+"px",width:from.width+"px",height:from.height+"px"});
    document.body.append(copy);slot.button.classList.add("empty");
    const dx=w*.57-from.left-from.width/2,dy=h*.862-from.top-from.height/2;
    const anim=copy.animate([
      {transform:'rotate('+slot.angle+'deg)'},
      {transform:'translate('+dx*.36+'px,'+(dy*.36-22)+'px) rotateY(145deg) rotate(-7deg) scale(1.22)',offset:.4},
      {transform:'translate('+dx+'px,'+dy+'px) rotateY(360deg) rotate(-5deg) scale(2.25)'}
    ],{duration:780,easing:"cubic-bezier(.26,.68,.32,1)",fill:"forwards"});
    flight={anim,copy};anim.onfinish=()=>{copy.remove();flight=null;openLetter(slot.record,slot.button);};
  }
  room().anchors.forEach(([u,v,angle],i)=>{
    const button=document.createElement("button");
    button.className="mail-hook";button.type="button";button.setAttribute("aria-label","拆开枝头第"+(i+1)+"封匿名信");
    button.innerHTML='<span class="pendant"><span class="thread"></span><span class="envelope"><span class="flap"></span><span class="wax"></span></span></span>';
    button.style.setProperty("--tilt",angle+"deg");button.style.setProperty("--delay",(-i*.73)+"s");
    const slot={button,u,v,angle,record:drawRecord()};slots.push(slot);emboss(slot);container.append(button);
    button.addEventListener("click",()=>take(slot));
    button.addEventListener("pointerenter",()=>disturb(left+u*pw,top+v*ph));
  });
  function layout(){
    w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);
    const narrow=portraitLayout.matches;
    const aspect=narrow?9/16:16/9;
    // Limit cropping so that the outer branches and table remain reachable.
    pw=Math.max(w,Math.min(h*aspect,w*1.17));ph=Math.max(h,Math.min(w/aspect,h*1.09));
    left=(w-pw)/2;top=(h-ph)/2;
    Object.assign(painting.style,{width:pw+"px",height:ph+"px",left:left+"px",top:top+"px"});
    slots.forEach((slot,i)=>{
      [slot.u,slot.v,slot.angle]=room().anchors[i];
      Object.assign(slot.button.style,{left:(left+slot.u*pw)+"px",top:(top+slot.v*ph)+"px"});
    });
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
    for(const [u,v] of room().lamps){
      const x=left+u*pw,y=top+v*ph;
      const wave=age<1.55?Math.exp(-Math.pow((Math.hypot(x-wake.x,y-wake.y)-age*ph*.34)/(ph*.044),2)):0;
      const glow=.20+.23*Math.sin(t*1.8+u*78+v*25)+wave*.66;
      if(glow<=0)continue;
      const radius=Math.max(2,ph*.008)*(1+wave*.65);
      ctx.globalAlpha=Math.min(.98,glow);ctx.drawImage(bulb,x-radius,y-radius,radius*2,radius*2);
    }
    ctx.globalAlpha=1;ctx.fillStyle="#e6eff3";
    ctx.save();ctx.beginPath();
    room().window.forEach(([u,v],i)=>ctx[i?"lineTo":"moveTo"](left+pw*u,top+ph*v));
    ctx.closePath();ctx.clip();
    for(const f of snow){
      const x=(f.x*w+t*(4+f.z*11)+Math.sin(t*.45+f.x*8)*4+w)%w,y=(f.y*h+t*(9+f.z*20))%h;
      ctx.globalAlpha=.13+.39*f.z;ctx.beginPath();ctx.ellipse(x,y,.55+f.z,1+f.z*1.3,-.38,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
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
  let previous=null;
  new ResizeObserver(layout).observe(canvas);motion.addEventListener("change",sync);document.addEventListener("visibilitychange",sync);
  layout();sync();
  return {
    pause(value){suspended=value;stage.classList.toggle("paused",value);sync();},
    cancelFlight,
    replacePicked(){
      if(!selected)return;
      if(previous){
        previous.record=drawRecord();emboss(previous);previous.button.hidden=false;
        previous.button.classList.remove("empty");
      }
      const slot=selected;previous=slot;selected=null;
      slot.button.hidden=true;
      disturb(left+slot.u*pw,top+slot.v*ph);
    }
  };
}
