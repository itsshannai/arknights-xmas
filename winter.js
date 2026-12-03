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
  portrait.src="assets/operators/"+record.id+".webp";
  portrait.alt=record.name+" · "+(record.skin||"初始立绘");
  document.querySelector("#sender").textContent=record.name;
  document.querySelector("#message").textContent=record.wish;
  const source=document.querySelector("#source");
  source.href="https://prts.wiki/w/"+encodeURIComponent(record.name);
  source.textContent=record.skin?"游戏时装「"+record.skin+"」":"游戏立绘出处";
  if(!letter.open)letter.showModal();
}
const tree=createTree(stage.querySelector("canvas"),wishes,featured,readLetter);
function openWish(index){
  if(library.open)library.close();
  tree.select(index);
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
letter.addEventListener("close",()=>tree.returnHome());
document.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&!letter.open&&!library.open&&tree.busy)tree.returnHome();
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
  tree.returnHome(); search.value="";filterRoster();library.showModal();search.focus();
});
search.addEventListener("input",filterRoster);
document.querySelector("#results").addEventListener("click",event=>{
  const button=event.target.closest("button");if(button)openWish(Number(button.dataset.index));
});
