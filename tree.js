// Each textured slip retains its author's index throughout projection and selection.
function createTree(canvas, records) {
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
    const wash = g.createLinearGradient(0,0,100,62);
    wash.addColorStop(0,color[1]);wash.addColorStop(.34,color[0]);wash.addColorStop(.78,color[0]);wash.addColorStop(1,color[1]);
    g.fillStyle=wash;g.beginPath();g.moveTo(1,3);
    g.bezierCurveTo(42,14,121,-9,171,8);g.lineTo(154,25);g.lineTo(168,38);
    g.bezierCurveTo(113,23,62,50,8,32);g.closePath();g.fill();
    g.beginPath();g.moveTo(2,3);g.bezierCurveTo(56,15,120,-8,170,8);
    g.strokeStyle=color[1];g.lineWidth=2.2;g.stroke();
    g.fillStyle="#fff3cd";g.font='15px "Songti SC",serif';g.fillText(record.wish.slice(0,9),13,27,129);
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
  const order = slips.slice();
  const snow = Array.from({length:105},()=>({x:random(),y:random(),r:.45+random()*1.4,s:random()+.3}));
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
      const x=(flake.x*w+Math.sin(clock*.19+flake.y*26)*12+w)%w,y=(flake.y*h+clock*flake.s*8)%h;
      ctx.fillStyle='rgba(231,238,209,.42)';ctx.fillRect(x,y,flake.r,flake.r);
    }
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
