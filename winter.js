const stage=document.querySelector(".stage"),letter=document.querySelector("#letter"),library=document.querySelector("#library");
const search=document.querySelector("#search"),find=document.querySelector("#find");
const finish=document.querySelector("#finish-reading");
const desk=document.querySelector("#desk-letter");
const deskName=document.querySelector("#desk-name");
let trigger=null,fromLibrary=false,currentIndex=-1,deskIndex=-1;
function placeOnDesk(index){
  deskIndex=index;desk.hidden=false;
  deskName.textContent=wishes[index].name+" 的信";
}
try{
  const saved=localStorage.getItem("winter-desk-letter");
  const index=wishes.findIndex(record=>record.id===saved);
  if(index>=0)placeOnDesk(index);
}catch{}
desk.addEventListener("click",()=>{
  tree.cancelFlight();
  if(deskIndex>=0)showLetter(deskIndex,desk);
});
const tree=createTree(stage,wishes,showLetter);

// Locations follow the subject of the letter, with explicit places for
// characters whose home or profession is part of the illustration.
function letterScene(record){
  const text=record.name+" "+record.wish;
  if(/银灰|初雪|谢拉格|雪线|雪峰|雪原|极光|山麓|风雪/.test(text))return 1;
  if(/酒神|丰川祥子|浊心斯卡蒂|演奏|乐谱|舞台|琴弦|谢幕|歌声|曲子|音乐/.test(text))return 2;
  if(/Lancet|Castle|THRM|工程|维修|机械|设备|零件|电路|检修|仪器|引擎|终端/i.test(text))return 3;
  if(/炉|餐|饼|派|粥|咖啡|厨房|奶油|茶|晚饭/.test(text))return 0;
  if(/甲板|舰桥|巡逻|岗哨|值夜/.test(text))return 4;
  return 0;
}
function showLetter(index,button){
  const record=wishes[index],portrait=document.querySelector("#portrait"),scene=letterScene(record);
  currentIndex=index;
  fromLibrary=library.open;
  trigger=button;
  if(fromLibrary)library.close();
  tree.pause(true);
  const art=document.querySelector(".art");
  art.classList.toggle("scenic",record.scenic===true);
  art.style.backgroundImage=record.scenic?"none":'url("assets/'+(scene===4?"winter-deck.webp":"letter-scene-"+scene+".webp")+'")';
  portrait.src="assets/"+(record.scenic?"christmas-scenes":record.christmasSkin?"christmas":"operators")+"/"+record.id+".webp";
  portrait.alt=record.name+" · "+(record.christmasSkin||record.skin||"初始立绘");
  document.querySelector("#sender").textContent=record.name;
  document.querySelector("#message").textContent=record.wish;
  const source=document.querySelector("#source");
  source.href="https://prts.wiki/w/"+encodeURIComponent(record.name);
  source.textContent=record.christmasSkin?"圣诞同人立绘 · 原角色资料":"游戏立绘出处";
  finish.firstChild.textContent=fromLibrary?"返回查找结果 ":"读完了，回到树下 ";
  letter.showModal();
}
letter.addEventListener("close",()=>{
  if(currentIndex>=0){
    placeOnDesk(currentIndex);
    try{localStorage.setItem("winter-desk-letter",wishes[currentIndex].id);}catch{}
  }
  if(fromLibrary){
    fromLibrary=false;library.showModal();trigger?.focus({preventScroll:true});
  }else{
    tree.replacePicked();tree.pause(false);(trigger?.hidden?desk:trigger)?.focus({preventScroll:true});
  }
});
library.addEventListener("close",()=>{if(!letter.open&&!library.open)tree.pause(false);});
function filterRoster(){
  const query=search.value.trim().toLowerCase(),fragment=document.createDocumentFragment();
  wishes.forEach((record,index)=>{
    if(!(record.name+" "+record.alias).toLowerCase().includes(query))return;
    const button=document.createElement("button");button.textContent=record.name;button.dataset.index=index;fragment.append(button);
  });
  document.querySelector("#count").textContent=fragment.childElementCount?fragment.childElementCount+" 封祝福":"没有找到这位干员";
  document.querySelector("#results").replaceChildren(fragment);
}
find.addEventListener("click",()=>{
  tree.cancelFlight();tree.pause(true);search.value="";filterRoster();library.showModal();search.focus();
});
search.addEventListener("input",filterRoster);
document.querySelector("#results").addEventListener("click",event=>{
  const button=event.target.closest("button");if(button)showLetter(Number(button.dataset.index),button);
});
for(const dialog of [letter,library]){
  dialog.querySelector(".close").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",event=>{
    if(event.target!==dialog)return;
    const b=dialog.getBoundingClientRect();
    if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)dialog.close();
  });
}
finish.addEventListener("click",()=>letter.close());

// Review links can open a single illustration without adding featured senders to the tree.
function letterFromLink(){
  const id=new URLSearchParams(location.hash.slice(1)).get("letter");
  const index=wishes.findIndex(record=>record.id===id);
  if(index>=0&&!letter.open&&!library.open)showLetter(index,stage.querySelector(".mail-hook"));
}
letterFromLink();
window.addEventListener("hashchange",letterFromLink);
