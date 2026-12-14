const $=id=>document.getElementById(id);
const letter=$('letter'),library=$('library'),portrait=$('portrait');
const search=$('search'),results=$('results');
let previous=null,origin=null,queue=[];
function nextRecord(){
  if(!queue.length){
    queue=wishes.slice();
    for(let i=queue.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [queue[i],queue[j]]=[queue[j],queue[i]];
    }
    if(queue.at(-1)===previous)queue.reverse();
  }
  return queue.pop();
}
function remember(record){
  previous=record;
  $('last').hidden=false;
  $('last').textContent='重读 · '+record.name;
}
try{
  const id=localStorage.getItem('winter-desk-letter');
  const saved=wishes.find(item=>item.id===id);
  if(saved)remember(saved);
}catch{}
const assigned=Array.from({length:7},nextRecord);
const sky=createSky(index=>{
  show(assigned[index]);
  assigned[index]=nextRecord();
});
$('random').onclick=()=>sky.pick(Math.floor(Math.random()*assigned.length));
$('last').onclick=()=>show(previous);
portrait.onload=()=>portrait.classList.add('ready');
portrait.onerror=()=>$('retry').hidden=false;
$('retry').onclick=()=>{
  $('retry').hidden=true;
  portrait.src=portrait.src;
};
function show(record,button=null){
  if(sky.busy()||letter.open)return;
  origin=button;
  if(library.open)library.close();
  $('sender').textContent=record.name;
  $('message').textContent=record.wish;
  $('source').href='https://prts.wiki/w/'+encodeURIComponent(record.name);
  $('finish-reading').textContent=origin?'返回查找结果':'回到星空　↗';
  portrait.classList.remove('ready');
  $('retry').hidden=true;
  portrait.alt=record.name+' · 圣诞立绘';
  portrait.src='assets/christmas-scenes/'+record.id+'.webp';
  if(portrait.complete&&portrait.naturalWidth)portrait.classList.add('ready');
  remember(record);
  try{localStorage.setItem('winter-desk-letter',record.id);}catch{}
  letter.showModal();
  letter.scrollTop=0;
}
letter.onclose=()=>{
  if(origin){
    library.showModal();origin.focus({preventScroll:true});origin=null;
  }
  sky.refresh();
};
library.onclose=sky.refresh;
$('finish-reading').onclick=()=>letter.close();
for(const modal of [library,letter]){
  modal.querySelector('.close').onclick=()=>modal.close();
  modal.onclick=event=>{
    if(event.target!==modal)return;
    const rect=modal.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)modal.close();
  };
}
function filter(){
  const term=search.value.trim().toLowerCase();
  const fragment=document.createDocumentFragment();
  for(const record of wishes){
    if(!(record.name+' '+record.alias).toLowerCase().includes(term))continue;
    const button=document.createElement('button');
    button.textContent=record.name;
    button.onclick=()=>show(record,button);
    fragment.append(button);
  }
  $('count').textContent=fragment.childElementCount?fragment.childElementCount+' 封来信':'没有找到这位干员';
  results.replaceChildren(fragment);results.scrollTop=0;
}
$('find').onclick=()=>{
  if(sky.busy())return;
  search.value='';filter();library.showModal();search.focus();
};
search.oninput=filter;
function linkedLetter(){
  const id=new URLSearchParams(location.hash.slice(1)).get('letter');
  const record=wishes.find(item=>item.id===id);
  if(record)show(record);
}
window.addEventListener('hashchange',linkedLetter);
linkedLetter();

// A quiet music box with a second, softer overtone on each strike.
let audio,timer,beat=0;
const melody=[72,79,83,86,84,79,76,null,69,76,79,83,81,null,76,null,65,72,76,79,81,84,79,76,67,74,77,81,79,null,74,null];
function chime(){
  const note=melody[beat++%melody.length];
  if(!note)return;
  const now=audio.currentTime;
  for(const partial of [1,2.01]){
    const tone=audio.createOscillator(),volume=audio.createGain();
    tone.frequency.value=440*2**((note-69)/12)*partial;
    volume.gain.setValueAtTime(0,now);
    volume.gain.linearRampToValueAtTime(.047/partial,now+.012);
    volume.gain.exponentialRampToValueAtTime(.0001,now+2.7/partial);
    tone.connect(volume).connect(audio.destination);
    tone.start(now);tone.stop(now+2.8);
  }
}
$('sound').onclick=()=>{
  if(timer){
    clearInterval(timer);timer=null;audio.suspend();
  }else{
    audio??=new AudioContext();
    audio.resume();chime();timer=setInterval(chime,515);
  }
  $('sound').setAttribute('aria-pressed',String(Boolean(timer)));
  $('sound').setAttribute('aria-label',timer?'暂停八音盒':'播放八音盒');
};
