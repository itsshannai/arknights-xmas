const tree = createTree(document.querySelector("canvas"), wishes);
const pick = document.querySelector("#pick");
const letter = document.querySelector("#letter");
const library = document.querySelector("#library");
const search = document.querySelector("#search");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let pending;
function openWish(index) {
  clearTimeout(pending);
  if (library.open) library.close();
  const record = wishes[index];
  tree.burst(index);
  const portrait = document.querySelector("#portrait");
  portrait.src = "assets/operators/" + record.id + ".webp";
  portrait.alt = record.name + " · " + (record.skin || "初始立绘");
  document.querySelector("#sender").textContent = record.name;
  document.querySelector("#message").textContent = record.wish;
  const source = document.querySelector("#source");
  source.href = "https://prts.wiki/w/" + encodeURIComponent(record.name);
  source.textContent = record.skin ? "游戏时装「" + record.skin + "」" : "游戏立绘出处";
  pending = setTimeout(() => { if (!letter.open) letter.showModal(); }, reduced.matches ? 0 : 630);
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
  if(dragged)tree.turn(event.clientX-lastX);
  lastX=event.clientX;
});
pick.addEventListener("lostpointercapture",()=>{dragStart=null;});
letter.addEventListener("close",()=>tree.gather());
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
  clearTimeout(pending); search.value="";filterRoster();library.showModal();search.focus();
});
search.addEventListener("input",filterRoster);
document.querySelector("#results").addEventListener("click",event=>{
  const button=event.target.closest("button");if(button)openWish(Number(button.dataset.index));
});
