function createSky(openLetter) {
  const canvas=document.querySelector('canvas');
  const ctx=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const tall=matchMedia('(max-aspect-ratio:1/1)');
  const anchors=[
    [[.683,.064],[.603,.19],[.785,.23],[.49,.454],[.705,.335],[.866,.525],[.638,.525]],
    [[.5,.32],[.35,.398],[.70,.433],[.155,.564],[.55,.49],[.802,.604],[.411,.611]]
  ];
  const particles=Array.from({length:441},()=>({x:Math.random(),y:Math.random(),z:Math.random()}));
  let width,height,frame,time=0,last=0,flight=null,focus=null;
  const stars=anchors[0].map((_,index)=>{
    const button=document.createElement('button');
    button.className='star';
    button.setAttribute('aria-label','摘取第'+(index+1)+'颗星，阅读来信');
    button.style.setProperty('--delay',-index*.62+'s');
    button.onpointerenter=button.onfocus=()=>focus=index;
    button.onpointerleave=button.onblur=()=>focus=null;
    button.onclick=()=>pick(index);
    document.querySelector('#stars').append(button);
    return button;
  });
  function pick(index){
    if(flight||document.querySelector('dialog[open]'))return;
    const button=stars[index];
    button.classList.add('active');
    flight={index,start:performance.now()};
    if(reduced.matches)land();
  }
  function land(){
    const index=flight.index;
    stars[index].classList.remove('active');
    flight=null;
    openLetter(index);
  }
  function glow(x,y,r,color){
    const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,color);
    gradient.addColorStop(1,'transparent');
    ctx.fillStyle=gradient;
    ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function draw(now){
    time+=last?Math.min(50,now-last)/1000:0;
    last=now;
    ctx.clearRect(0,0,width,height);
    ctx.globalCompositeOperation='lighter';
    const points=anchors[Number(tall.matches)];
    const [cx,cy]=points[0];
    const span=tall.matches?.34:.56;
    for(const [i,dot] of particles.entries()){
      const depth=dot.z;
      if(i<320){
        const v=(dot.y+time*.019)%1;
        const phase=v*22+time*.34+dot.x*.49;
        const x=width*(cx+Math.sin(phase)*v*(tall.matches?.61:.35));
        const y=height*(cy+span*v+Math.cos(phase)*v*.034+depth*.012);
        ctx.fillStyle='rgba(255,212,132,'+(.46+.39*Math.sin(i+time*2))+')';
        ctx.fillRect(x,y,1+depth,1+depth);
      }else{
        const x=(dot.x*width+time*(5+depth*14)+12*Math.sin(time*.65+i)+width)%width;
        const y=(dot.y*height+time*(7+depth*24))%height;
        ctx.fillStyle='rgba(223,244,255,'+(.18+.42*depth)+')';
        ctx.beginPath();ctx.arc(x,y,.4+depth**4*1.65,0,Math.PI*2);ctx.fill();
      }
    }
    if(focus!==null&&!flight){
      const [x,y]=points[focus];
      glow(x*width,y*height,65,'#ffe99499');
    }
    if(flight){
      const p=Math.min(1,(now-flight.start)/790);
      const [x,y]=points[flight.index];
      for(let i=0;i<68;i++){
        const u=Math.max(0,p-i*.005);
        const px=width*(x+(.5-x)*u+.095*Math.sin(u*Math.PI));
        const py=height*(y+(.53-y)*u-.14*Math.sin(Math.PI*u));
        glow(px,py,i===0?35:5*(1-i/70),'#ffdfa5');
      }
      if(p>.65)glow(width*.5,height*.53,Math.max(width,height)*(p-.65)*2,'#fff4db');
      if(p>=1)land();
    }
    if(!reduced.matches&&!document.hidden&&!document.querySelector('dialog[open]'))frame=requestAnimationFrame(draw);
  }
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    const ratio=Math.min(2,devicePixelRatio);
    canvas.width=width*ratio;canvas.height=height*ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    anchors[Number(tall.matches)].forEach(([x,y],i)=>{
      stars[i].style.left=x*100+'%';stars[i].style.top=y*100+'%';
    });
    refresh();
  }
  function refresh(){
    cancelAnimationFrame(frame);
    if(reduced.matches&&flight)land();
    draw(performance.now());
  }
  new ResizeObserver(resize).observe(canvas);
  document.addEventListener('visibilitychange',refresh);
  reduced.addEventListener('change',refresh);
  resize();
  return {pick,refresh,busy:()=>Boolean(flight)};
}
