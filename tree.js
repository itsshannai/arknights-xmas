// Each textured slip retains its author's index throughout projection and selection.
function createTree(canvas, records, featured) {
  const ctx = canvas.getContext("2d");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const tau = Math.PI * 2;
  const palette = [["#326568","#a5cfc0"],["#527366","#d3decc"],["#9d865b","#f9ddb0"],["#915450","#f6c8aa"],["#34554f","#b1c3a1"]];
  let seed = 715;
  function random() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  function texture(record, color) {
    const tile = document.createElement("canvas");
    tile.width = 174; tile.height = 42;
    const g = tile.getContext("2d");
    const ink = "#293b32";
    g.fillStyle=color[1];g.fillRect(2,2,170,38);
    g.fillStyle=color[0];g.fillRect(2,2,170,4);
    g.beginPath();g.moveTo(2,7);g.lineTo(85,28);g.lineTo(172,7);
    g.strokeStyle=ink;g.globalAlpha=.4;g.stroke();g.globalAlpha=1;
    g.fillStyle="#983d31";g.fillRect(147,8,17,13);
    g.fillStyle=ink;g.font='bold 13px "Songti SC",serif';
    g.fillText(record.name,8,22,72);
    g.font='9px sans-serif';g.fillText(record.wish.slice(0,11),8,35,117);
    return tile;
  }
  const slips = records.map((record,index) => {
    const t = Math.sqrt((index+.5)/records.length);
    const band = (t*6)%1;
    const level = (Math.floor(t*6)+band*.72)/6;
    const radius = (.042+t*.96)*(.62+.38*band);
    const angle = index*2.399963+random()*.16;
    const color = palette[index%19===0?3:index%4===0?2:index%3===0?4:index%2];
    return {index,t,level,radius,angle,tilt:(random()-.4)*.34,drift:random()*tau,tile:texture(record,color)};
  });
  featured.forEach(({index,button},i)=>{
    const slip=slips[index];
    Object.assign(slip,{t:[.44,.66,.83][i],level:[.40,.60,.81][i],radius:[.32,.54,.71][i],
      angle:[-.72,.75,-.48][i],button});
  });
  const order = slips.slice();
  const snow = Array.from({length:145},()=>({x:random(),y:random(),r:.45+random()*1.4,s:random()+.3}));
  // Reuse one premultiplied light sprite for the drifting halo: no per-frame blur.
  const ember=document.createElement("canvas");
  ember.width=ember.height=40;
  const ec=ember.getContext("2d"), light=ec.createRadialGradient(20,20,0,20,20,20);
  light.addColorStop(0,"#fff6cc");light.addColorStop(.14,"#ffdfa9d9");
  light.addColorStop(.4,"#ecb76c40");light.addColorStop(1,"#edbd7500");
  ec.fillStyle=light;ec.fillRect(0,0,40,40);
  const stardust=Array.from({length:76},()=>({offset:random(),jitter:random()-.5,size:random()}));
  let w,h,dpr,cx,top,height,radius,frame,phase=0,last=0,burstTime=-10000,selected=-1,spin=0;
  const scale = (n,min,max) => Math.max(min,Math.min(max,n));
  function metrics() {
    const box=canvas.getBoundingClientRect(); w=box.width; h=box.height;
    dpr=Math.min(devicePixelRatio||1,1.75); canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0); cx=w/2;
    top=Math.max(69,h*.115); height=Math.min(h-top-Math.max(104,h*.17),w*1.32); top+=(h-top-Math.max(104,h*.17)-height)*.44;
    radius=Math.min(w*.42,height*.52);
    render(performance.now());
  }
  function star(x,y,r,angle=0) {
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.beginPath();
    for(let i=0;i<8;i++){const a=i*Math.PI/4;const rr=i%2?r*.24:r;ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}
    ctx.closePath();ctx.fill();ctx.restore();
  }
  function render(now) {
    if(!w||!h)return;
    const clock=motion.matches?0:now/1000;
    const age=scale((now-burstTime)/1700,0,1);
    const burst=motion.matches?0:Math.sin(Math.PI*age)**2;
    ctx.clearRect(0,0,w,h);
    for(const flake of snow){
      const depth=flake.s, x=(flake.x*w+Math.sin(clock*.21+flake.y*28)*depth*18+clock*depth*3+w)%w;
      const y=(flake.y*h+clock*depth*12)%h;
      ctx.globalAlpha=.18+.38*depth;
      ctx.fillStyle=depth>1.05?"#fff0cb":"#cbe3dc";
      if(depth>1.19)star(x,y,flake.r*2.25,clock*.22+flake.x);
      else {ctx.beginPath();ctx.arc(x,y,flake.r*depth,0,tau);ctx.fill();}
    }
    ctx.globalAlpha=1;
    // Two slow streams of golden motes rise from the post and wind around the canopy.
    ctx.globalCompositeOperation="lighter";
    for(const mote of stardust){
      const t=(mote.offset+clock*.032)%1;
      const angle=t*tau*1.65+phase*.55+(mote.offset>.5?Math.PI:0);
      const orbit=radius*(1.14-.98*t);
      const wind=burst*(.7+mote.size);
      const x=cx+Math.sin(angle)*orbit*(1+wind*.5)+mote.jitter*24;
      const y=top+height*(.94-.94*t)+Math.cos(angle)*orbit*.10-wind*25;
      const r=(2.4+mote.size*5)*(1+wind);
      ctx.globalAlpha=Math.sin(Math.PI*t)*(.35+.48*mote.size);
      ctx.drawImage(ember,x-r,y-r,r*2,r*2);
    }
    ctx.globalCompositeOperation="source-over";ctx.globalAlpha=1;
    const base=top+height*.95;
    ctx.save();ctx.translate(cx,base);ctx.scale(1,.16);
    const glow=ctx.createRadialGradient(0,0,0,0,0,radius*1.16);
    glow.addColorStop(0,"#e5c88136");glow.addColorStop(.65,"#8bc6aa21");glow.addColorStop(1,"#b5e2c100");
    ctx.fillStyle=glow;ctx.fillRect(-radius*1.16,-radius*1.16,radius*2.32,radius*2.32);ctx.restore();
    for(const p of slips){
      const a=p.angle+phase;const z=Math.cos(a);p.z=z;
      const waveAge=scale((age-.18*Math.abs(p.t-(slips[selected]?.t??.5)))/.82,0,1);
      const spread=(motion.matches?0:Math.sin(Math.PI*waveAge)**2)*(.2+.9*p.t);
      p.x=cx+Math.sin(a)*radius*p.radius*(1+spread*.62)+Math.cos(p.drift)*spread*radius*.51;
      p.y=top+height*(.06+.84*p.level)+z*radius*p.radius*.19+Math.sin(p.drift)*spread*height*.27;
      p.width=scale(height*.119,25,82)*(.65+.35*p.t)*(.52+.48*Math.abs(z));
      p.height=scale(height*.031,7,22)*(.64+.36*p.t)*(.80+.20*z);
      p.rotation=p.tilt+Math.sin(a)*.49+spread*Math.cos(p.drift)*1.45;
    }
    order.sort((a,b)=>a.z-b.z);
    for(const p of order){
      ctx.globalAlpha=.22+.77*((p.z+1)/2)**1.5;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rotation);
      if(p.button){
        const visible=p.z>-.12;
        p.button.style.visibility=visible?"visible":"hidden";
        if(visible){
          p.button.style.transform=`translate(${p.x}px,${p.y}px) translate(-50%,-50%) rotate(${p.rotation*.23}rad)`;
          ctx.restore();continue;
        }
      }
      ctx.drawImage(p.tile,-p.width/2,-p.height/2,p.width,p.height);
      ctx.restore();
    }
    ctx.globalAlpha=1;
    // Pin lights wrap around the tree; the back half is dimmed by depth.
    ctx.lineWidth=Math.max(.7,height*.0019);
    ctx.strokeStyle="#edc981";
    ctx.beginPath();
    let penDown=false;
    for(let i=0;i<=190;i++){
      const t=i/190,a=t*tau*4.3+phase,z=Math.cos(a);
      const x=cx+Math.sin(a)*radius*(.07+.91*t)*(1+burst*.48);
      const y=top+height*(.06+.8*t)+z*radius*t*.14;
      if(z<.1){penDown=false;continue;}
      if(penDown)ctx.lineTo(x,y);else ctx.moveTo(x,y);
      penDown=true;
    }
    ctx.globalAlpha=.64*(1-burst);ctx.stroke();
    for(let i=0;i<115;i++){
      const t=i/114,a=t*tau*4.3+phase,z=Math.cos(a);
      const x=cx+Math.sin(a)*radius*(.07+.91*t)*(1+burst*.48);
      const y=top+height*(.06+.8*t)+z*radius*t*.14+burst*Math.sin(i)*height*.11;
      ctx.globalAlpha=(.4+.6*(z+1)/2)*(.83+.17*Math.sin(clock*1.4+i));ctx.fillStyle="#ffe0a1";
      ctx.beginPath();ctx.arc(x,y,Math.max(1,height*.003),0,tau);ctx.fill();
      if(i%11===0)star(x,y,height*.011);
    }
    ctx.globalAlpha=1; const r=height*.049;
    if(burst>.005 && selected>=0){
      const origin=slips[selected];
      ctx.save();ctx.translate(origin.x,origin.y);ctx.rotate(origin.rotation*.3);
      ctx.strokeStyle="#ffdfa1";ctx.lineWidth=1.4;
      for(let ring=0;ring<2;ring++){
        ctx.globalAlpha=burst*(1-age)*(.65-ring*.16);
        ctx.beginPath();ctx.ellipse(0,0,8+age*radius*(.78+ring*.18),5+age*radius*(.5+ring*.13),0,0,tau);ctx.stroke();
      }
      ctx.restore();
    }
    const halo=ctx.createRadialGradient(cx,top,0,cx,top,r*1.85);
    halo.addColorStop(0,"#ffe8acb0");halo.addColorStop(.28,"#edd9a056");halo.addColorStop(1,"#ead09300");
    ctx.fillStyle=halo;ctx.fillRect(cx-r*1.85,top-r*1.85,r*3.7,r*3.7);
    ctx.fillStyle="#dca766";star(cx,top,r*.72,Math.PI/4);
    ctx.fillStyle="#fff0bb";star(cx,top,r*(1+.04*Math.sin(clock*1.5)));
    if(selected>=0 && burst>.02){
      const p=slips[selected];ctx.globalAlpha=burst;ctx.fillStyle="#fff0b2";star(p.x,p.y,r*.6,clock);ctx.globalAlpha=1;
    }
  }
  function tick(now){
    if(last){
      const delta=Math.min(now-last,48);
      phase+=delta*(.00012+spin);
      spin*=Math.exp(-delta/240);
    }
    last=now;render(now);frame=requestAnimationFrame(tick);
  }
  function resume(){
    cancelAnimationFrame(frame);last=0;render(performance.now());
    if(!document.hidden&&!motion.matches)frame=requestAnimationFrame(tick);
  }
  new ResizeObserver(metrics).observe(canvas);motion.addEventListener("change",resume);document.addEventListener("visibilitychange",resume);
  metrics();resume();
  return {
    pick(x,y){
      for(let i=order.length-1;i>=0;i--){
        const p=order[i],dx=x-p.x,dy=y-p.y,c=Math.cos(p.rotation),s=Math.sin(p.rotation);
        if(Math.abs(dx*c+dy*s)<=p.width/2+2&&Math.abs(dy*c-dx*s)<=p.height/2+2)return p.index;
      }
      let nearest=null,dist=Infinity;
      for(const p of slips){const d=Math.hypot(p.x-x,p.y-y);if(d<dist){nearest=p;dist=d;}}
      return dist<Math.max(22,radius*.14)?nearest.index:null;
    },
    turn(dx){phase+=dx*.009;spin=motion.matches?0:dx*.00008;render(performance.now());},
    gather(){burstTime=performance.now()-850;},
    burst(index){selected=index;burstTime=performance.now();return slips[index];}
  };
}
