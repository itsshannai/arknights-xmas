const stage=document.querySelector(".stage");
const featured=[["能天使","企鹅物流"],["银灰","喀兰贸易"],["阿米娅","罗德岛"]].map(([name,post],i)=>{
  const index=wishes.findIndex(record=>record.name===name);
  const button=document.createElement("button");
  button.className="mail mail-"+i;
  button.setAttribute("aria-label",name+"的来信");
  const office=document.createElement("small");office.textContent=post;
  const signature=document.createElement("strong");signature.textContent=name;
  const stamp=document.createElement("img");stamp.alt="";stamp.src="assets/operators/"+wishes[index].id+".webp";
  button.append(office,signature,stamp);stage.append(button);
  button.addEventListener("click",()=>openWish(index));
  return {index,button};
});
const tree=createTree(stage.querySelector("canvas"),wishes,featured);
const pick = document.querySelector("#pick");
const letter = document.querySelector("#letter");
const library = document.querySelector("#library");
const search = document.querySelector("#search");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const dust=createPostDust(reduced);
let flight;
const flyingSlip=document.createElement("div");
flyingSlip.className="flying-slip";
flyingSlip.setAttribute("aria-hidden","true");
document.body.append(flyingSlip);
function cancelFlight(){
  dust.clear(document.body);
  if(flight){flight.cancel();flight=null;}
  flyingSlip.hidden=true;
}
cancelFlight();
function openWish(index) {
  cancelFlight();
  if (library.open) library.close();
  const record = wishes[index];
  const slip=tree.burst(index);
  const portrait = document.querySelector("#portrait");
  portrait.src = "assets/operators/" + record.id + ".webp";
  portrait.alt = record.name + " · " + (record.skin || "初始立绘");
  document.querySelector("#sender").textContent = record.name;
  document.querySelector("#message").textContent = record.wish;
  const source = document.querySelector("#source");
  source.href = "https://prts.wiki/w/" + encodeURIComponent(record.name);
  source.textContent = record.skin ? "游戏时装「" + record.skin + "」" : "游戏立绘出处";
  if(reduced.matches){letter.showModal();return;}
  const address=document.createElement("span");address.textContent="博士亲启";
  const name=document.createElement("strong");name.textContent=record.name+"  寄";
  flyingSlip.replaceChildren(address,name);
  flyingSlip.hidden=false;
  const rect=pick.getBoundingClientRect();
  const dx=rect.left+slip.x-innerWidth/2,dy=rect.top+slip.y-innerHeight/2;
  dust.send(rect.left+slip.x,rect.top+slip.y);dust.route(rect.left+slip.x,rect.top+slip.y);
  flight=flyingSlip.animate([
    {transform:`translate(-50%,-50%) translate(${dx}px,${dy}px) rotate(${slip.rotation}rad) scale(.24)`,opacity:.6},
    {transform:`translate(-50%,-50%) translate(${dx*.5}px,${dy*.5-45}px) rotate(-8deg) scale(.8)`,opacity:1,offset:.42},
    {transform:"translate(-50%,-50%) rotate(2deg) scale(1)",opacity:1,offset:.75},
    {transform:"translate(-50%,-50%) rotate(0deg) scale(1.08)",opacity:1}
  ],{duration:850,easing:"cubic-bezier(.25,.7,.32,1)",fill:"both"});
  flight.onfinish=()=>{
    cancelFlight();
    letter.classList.add("opening");
    letter.showModal();
    letter.append(flyingSlip);
    flyingSlip.hidden=false;
    const release=flyingSlip.animate([
      {transform:"translate(-50%,-50%) scale(1.08)",opacity:1},
      {transform:"translate(-50%,-48%) scale(1.08)",opacity:1,offset:.43},
      {transform:"translate(-50%,48%) scale(1.12)",opacity:0}
    ],{duration:620,easing:"ease-in-out",fill:"both"});
    flight=release;
    dust.unseal(letter);
    release.onfinish=()=>{cancelFlight();letter.classList.remove("opening");document.body.append(flyingSlip);};
  };
}
let dragStart=null,lastX=0,dragged=false;
pick.addEventListener("pointerdown",event=>{
  if(!event.isPrimary)return;
  dragStart=event.clientX;lastX=dragStart;dragged=false;
  pick.setPointerCapture(event.pointerId);
});
pick.addEventListener("pointermove",event=>{
  if(dragStart===null||!event.isPrimary)return;
  if(Math.abs(event.clientX-dragStart)>6)dragged=true;
  if(dragged){tree.turn(event.clientX-lastX);dust.trail(event.clientX,event.clientY);}
  lastX=event.clientX;
});
pick.addEventListener("lostpointercapture",()=>{dragStart=null;});
letter.addEventListener("close",()=>{
  cancelFlight();
  letter.classList.remove("opening");
  document.body.append(flyingSlip);
  dust.clear(letter);
  tree.gather();
});
pick.addEventListener("click", event => {
  if(event.detail && dragged){dragged=false;return;}
  const rect = pick.getBoundingClientRect();
  const index = event.detail ? tree.pick(event.clientX-rect.left,event.clientY-rect.top) : null;
  openWish(index ?? Math.floor(Math.random()*wishes.length));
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
  cancelFlight(); search.value="";filterRoster();library.showModal();search.focus();
});
search.addEventListener("input",filterRoster);
document.querySelector("#results").addEventListener("click",event=>{
  const button=event.target.closest("button");if(button)openWish(Number(button.dataset.index));
});
