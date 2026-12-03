// Short-lived particles use transform/opacity animations. The scene and the
// modal each own a layer so a burst remains visible above the native backdrop.
function createPostDust(reduced) {
  const layers=new Map();
  let lastTrail=0;
  function layerFor(host) {
    if(!layers.has(host)){
      const layer=document.createElement("div");
      layer.className="post-dust";
      layer.setAttribute("aria-hidden","true");
      host.append(layer);
      layers.set(host,layer);
    }
    return layers.get(host);
  }
  function scatter(host,x,y,count,reach,kind) {
    if(reduced.matches)return;
    const layer=layerFor(host);
    for(let i=0;i<count;i++){
      if(layer.childElementCount>=90)layer.firstElementChild.remove();
      const particle=document.createElement("i");
      const angle=Math.random()*Math.PI*2;
      const speed=(.28+Math.random()*.72)*reach;
      const dx=Math.cos(angle)*speed,dy=Math.sin(angle)*speed;
      particle.className=kind+" p"+(i%3);
      particle.style.left=x+"px";particle.style.top=y+"px";
      layer.append(particle);
      const flight=particle.animate([
        {opacity:0,transform:"scale(.25)"},
        {opacity:1,offset:.12},
        {opacity:.85,transform:`translate(${dx*.68}px,${dy*.7}px) rotate(95deg)`,offset:.55},
        {opacity:0,transform:`translate(${dx}px,${dy+16}px) scale(.15) rotate(200deg)`}
      ],{duration:420+Math.random()*600,easing:"ease-out"});
      flight.onfinish=()=>particle.remove();
    }
  }
  return {
    trail(x,y){
      const now=performance.now();
      if(now-lastTrail<32)return;
      lastTrail=now;scatter(document.body,x,y,4,26,"gold");
    },
    send(x,y){scatter(document.body,x,y,28,95,"gold");},
    route(x,y){
      if(reduced.matches)return;
      const layer=layerFor(document.body),dx=innerWidth*.5-x,dy=innerHeight*.5-y;
      for(let i=0;i<15;i++){
        const grain=document.createElement("i");grain.className="gold p1";
        grain.style.left=x+"px";grain.style.top=y+"px";layer.append(grain);
        const flight=grain.animate([
          {transform:"scale(.2)",opacity:0},{opacity:1,offset:.15},
          {transform:`translate(${dx*.51}px,${dy*.48-52+i}px)`,opacity:.9,offset:.46},
          {transform:`translate(${dx}px,${dy}px) scale(.1)`,opacity:0}
        ],{duration:600,delay:i*10,easing:"ease-in-out",fill:"both"});
        flight.onfinish=()=>grain.remove();
      }
    },
    unseal(dialog){scatter(dialog,dialog.clientWidth*.5,dialog.clientHeight*.57,38,Math.min(180,dialog.clientWidth*.42),"seal");},
    clear(host){layers.get(host)?.replaceChildren();}
  };
}
