const stage=document.querySelector(".stage");
const pick=document.querySelector("#pick");
const letter=document.querySelector("#letter");
const library=document.querySelector("#library");
const search=document.querySelector("#search");
function readLetter(index){
  const record=wishes[index],portrait=document.querySelector("#portrait");
  const collection=record.christmasSkin?"christmas":"operators";
  portrait.src="assets/"+collection+"/"+record.id+".webp";
  portrait.alt=record.name+" · "+(record.christmasSkin||record.skin||"初始立绘");
  document.querySelector("#sender").textContent=record.name;
  document.querySelector("#message").textContent=record.wish;
  const source=document.querySelector("#source");
  source.href="https://prts.wiki/w/"+encodeURIComponent(record.name);
  source.textContent=record.christmasSkin?"圣诞同人立绘「"+record.christmasSkin+"」 · 原角色资料":record.skin?"游戏时装「"+record.skin+"」":"游戏立绘出处";
  if(!letter.open)letter.showModal();
}
const room=document.querySelector("#mailroom");
const visit=document.querySelector("#visit-deck");
const back=document.querySelector("#return-room");
let tree;
let letterTrigger;
const reduceMotion=matchMedia("(prefers-reduced-motion: reduce)");
let onDeck=false;
let sceneAnimation;
function changeScene(toDeck){
  if(toDeck===onDeck)return;
  onDeck=toDeck;
  sceneAnimation?.cancel();
  const arriving=toDeck?stage:room, leaving=toDeck?room:stage;
  leaving.inert=true;arriving.inert=false;arriving.hidden=false;
  document.body.classList.toggle("on-deck",toDeck);
  if(toDeck){
    if(!tree)tree=createTree(stage.querySelector("canvas"),wishes,readLetter);
    tree.setVisible(true);
  }else tree.setVisible(false);
  document.querySelector("header small").textContent=toDeck?"罗德岛 · 甲板":"罗德岛邮务室";
  (toDeck?pick:visit).focus({preventScroll:true});
  if(reduceMotion.matches){leaving.hidden=true;return;}
  arriving.style.zIndex=2;leaving.style.zIndex=1;
  sceneAnimation=arriving.animate([
    {opacity:0,transform:toDeck?"scale(1.025)":"scale(.988)"},
    {opacity:1,transform:"scale(1)"}
  ],{duration:460,easing:"cubic-bezier(.22,.65,.3,1)"});
  sceneAnimation.onfinish=()=>{leaving.hidden=true;};
}
visit.addEventListener("click",()=>changeScene(true));
document.querySelector("#seal").addEventListener("click",()=>changeScene(true));
back.addEventListener("click",()=>changeScene(false));
function openWish(index){
  const fromSearch=library.open;
  letterTrigger=fromSearch?document.querySelector("#find"):pick;
  if(fromSearch)library.close();
  if(fromSearch||!onDeck)readLetter(index);
  else tree.select(index);
}
let start=null,lastX=0,dragged=false;
pick.addEventListener("pointerdown",event=>{
  if(!event.isPrimary)return;
  start={x:event.clientX,y:event.clientY};lastX=start.x;dragged=false;
  pick.setPointerCapture(event.pointerId);
});
pick.addEventListener("pointermove",event=>{
  if(!event.isPrimary||tree.busy)return;
  const rect=pick.getBoundingClientRect();
  tree.touch(event.clientX-rect.left,event.clientY-rect.top);
  if(!start)return;
  if(Math.hypot(event.clientX-start.x,event.clientY-start.y)>6)dragged=true;
  if(dragged)tree.turn(event.clientX-lastX);
  lastX=event.clientX;
});
pick.addEventListener("lostpointercapture",()=>{start=null;});
letter.addEventListener("close",()=>{
  if(onDeck)tree.returnHome();
  if(letterTrigger?.isConnected)letterTrigger.focus({preventScroll:true});
});
document.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&!letter.open&&!library.open&&tree?.busy)tree.returnHome();
});
pick.addEventListener("click",event=>{
  if(event.detail&&dragged){dragged=false;return;}
  if(tree.busy)return;
  const rect=pick.getBoundingClientRect();
  const index=event.detail?tree.pick(event.clientX-rect.left,event.clientY-rect.top):Math.floor(Math.random()*wishes.length);
  if(index!==null)openWish(index);
});
for(const dialog of [letter,library]){
  let closing=false;
  function dismiss(){
    if(closing||!dialog.open)return;
    if(reduceMotion.matches){dialog.close();return;}
    closing=true;
    const fold=dialog.animate([{opacity:1,transform:"none"},{opacity:0,transform:"translateY(7px) scale(.985)"}],
      {duration:140,easing:"ease-in"});
    fold.onfinish=()=>{closing=false;if(dialog.open)dialog.close();};
  }
  dialog.querySelector(".close").addEventListener("click",dismiss);
  dialog.addEventListener("cancel",e=>{e.preventDefault();dismiss();});
  dialog.addEventListener("click",event=>{
    if(event.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dismiss();
  });
}
function filterRoster() {
  const query = search.value.trim().toLowerCase(), fragment=document.createDocumentFragment();
  wishes.forEach((record,index) => {
    if(!(record.name+" "+record.alias).toLowerCase().includes(query))return;
    const button=document.createElement("button");
    button.textContent=record.name;button.dataset.index=index;fragment.append(button);
  });
  document.querySelector("#count").textContent=fragment.childElementCount ? fragment.childElementCount+" 封祝福" : "没有找到这位干员";
  document.querySelector("#results").replaceChildren(fragment);
}
document.querySelector("#find").addEventListener("click", () => {
  tree?.returnHome(); search.value="";filterRoster();library.showModal();search.focus();
});
search.addEventListener("input",filterRoster);
document.querySelector("#results").addEventListener("click",event=>{
  const button=event.target.closest("button");if(button)openWish(Number(button.dataset.index));
});

// Snow lives outside the illustrated window. Project the window through the
// same cover crop as the photograph so the flakes stay behind the glass.
function animateWindow(){
  const canvas=document.querySelector("#weather"),img=canvas.previousElementSibling;
  const ctx=canvas.getContext("2d"),motion=matchMedia("(prefers-reduced-motion: reduce)");
  const flakes=Array.from({length:75},()=>({x:Math.random(),y:Math.random(),z:Math.random()}));
  let frame=0,t=0,last=0;
  function paint(now){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h||document.hidden||motion.matches||room.hidden||letter.open||library.open)return;
    const ratio=Math.min(devicePixelRatio||1,2);
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
    const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight);
    const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
    const position=getComputedStyle(img).objectPosition.split(" ").map(parseFloat);
    const x=(w-iw)*position[0]/100,y=(h-ih)*position[1]/100;
    t+=last?Math.min(now-last,50)*.001:0;last=now;
    ctx.save();ctx.translate(x,y);ctx.scale(iw,ih);
    ctx.beginPath();ctx.moveTo(.292,.04);ctx.lineTo(.54,.014);ctx.lineTo(.535,.405);ctx.lineTo(.48,.53);ctx.lineTo(.29,.55);ctx.closePath();ctx.clip();
    for(const f of flakes){
      const px=.29+((f.x+t*(.009+.01*f.z))%1)*.26;
      const py=((f.y+t*(.05+.052*f.z))%1)*.56;
      ctx.fillStyle='rgba(225,240,252,'+(.18+.55*f.z)+')';
      ctx.beginPath();ctx.ellipse(px,py,.00045+.0006*f.z,.0012+.0017*f.z,-.24,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();frame=requestAnimationFrame(paint);
  }
  function placeSeal(){
    if(!img.naturalWidth||room.hidden)return;
    const w=canvas.clientWidth,h=canvas.clientHeight,scale=Math.max(w/img.naturalWidth,h/img.naturalHeight);
    const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
    const [px,py]=getComputedStyle(img).objectPosition.split(" ").map(parseFloat);
    const seal=document.querySelector("#seal");
    seal.style.left=((w-iw)*px/100+iw*.53)+"px";
    seal.style.top=((h-ih)*py/100+ih*.818)+"px";
    seal.style.setProperty("--seal-size",Math.max(38,iw*.064)+"px");
  }
  function sync(){cancelAnimationFrame(frame);last=0;placeSeal();if(img.naturalWidth)frame=requestAnimationFrame(paint);}
  new ResizeObserver(placeSeal).observe(canvas);
  for(const el of [room,letter,library])new MutationObserver(sync).observe(el,{attributes:true,attributeFilter:["open","hidden"]});
  img.addEventListener("load",sync);document.addEventListener("visibilitychange",sync);motion.addEventListener("change",sync);sync();
}
animateWindow();
