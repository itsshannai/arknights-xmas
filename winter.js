const stage=document.querySelector(".stage");
const pick=document.querySelector("#pick");
const letter=document.querySelector("#letter");
const library=document.querySelector("#library");
const search=document.querySelector("#search");
const featured=[["能天使","企鹅物流"],["银灰","喀兰贸易"],["阿米娅","罗德岛"]].map(([name,office])=>{
  const index=wishes.findIndex(record=>record.name===name);
  const button=document.createElement("button");
  button.className="cluster-name";
  button.setAttribute("aria-label",name+"的来信");
  button.title=office+" · "+name;
  button.textContent=name;
  stage.append(button);
  button.addEventListener("click",()=>openWish(index));
  return {index,button};
});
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
visit.addEventListener("click",()=>{
  room.hidden=true;
  stage.hidden=false;
  document.body.classList.add("on-deck");
  if(!tree)tree=createTree(stage.querySelector("canvas"),wishes,featured,readLetter);
  else tree.setVisible(true);
  back.focus({preventScroll:true});
});
back.addEventListener("click",()=>{
  tree.setVisible(false);
  stage.hidden=true;
  room.hidden=false;
  document.body.classList.remove("on-deck","reading-sky");
  visit.focus({preventScroll:true});
});
for(const button of document.querySelectorAll("#first-letter,#seal")){
  button.addEventListener("click",()=>openWish(wishes.findIndex(r=>r.id==="char_002_amiya")));
}
const senders=document.querySelector(".senders");
for(const [name,office] of [["能天使","企鹅物流"],["银灰","喀兰贸易"],["阿米娅","罗德岛"]]){
  const index=wishes.findIndex(r=>r.name===name);
  const button=document.createElement("button");
  button.className="sender";
  button.innerHTML='<span class="stamp"><img alt="" src="assets/post-'+wishes[index].id+'.webp"></span><span><strong>'+name+'</strong><small>'+office+'</small></span><i aria-hidden="true">↗</i>';
  button.setAttribute("aria-label","拆开"+name+"的来信");
  button.addEventListener("click",()=>openWish(index));
  senders.append(button);
}
function openWish(index){
  letterTrigger=library.open?document.querySelector("#find"):document.activeElement;
  if(library.open)library.close();
  if(stage.hidden)readLetter(index);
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
  tree.touch(event.clientX,event.clientY);
  if(!start)return;
  if(Math.hypot(event.clientX-start.x,event.clientY-start.y)>6)dragged=true;
  if(dragged)tree.turn(event.clientX-lastX);
  lastX=event.clientX;
});
pick.addEventListener("lostpointercapture",()=>{start=null;});
letter.addEventListener("close",()=>{
  if(!stage.hidden)tree.returnHome();
  if(letterTrigger?.isConnected)letterTrigger.focus({preventScroll:true});
});
document.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&!letter.open&&!library.open&&tree?.busy)tree.returnHome();
});
pick.addEventListener("click",event=>{
  if(event.detail&&dragged){dragged=false;return;}
  if(tree.busy)return;
  const index=event.detail?tree.pick(event.clientX,event.clientY):Math.floor(Math.random()*wishes.length);
  if(index!==null)openWish(index);
});
for (const dialog of [letter,library]) {
  dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if(event.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();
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
