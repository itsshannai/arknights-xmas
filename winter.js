const greetings = [
  ["阿米娅", "amiya", "阿米娅穿着红色绒边斗篷，手捧金色星星", "博士，把这颗星星挂上去吧。这样晚班的大家一抬头，也能看见我们为他们留的灯。"],
  ["能天使", "exusiai", "能天使围着绿围巾，端来一角苹果派", "博士！企鹅物流的圣诞特快到啦。这块苹果派一路上我都没舍得偷吃，快，趁热许个愿！"],
  ["银灰", "silverash", "银灰身穿深蓝大衣，围着金纹围巾，丹增停在手臂上", "盟友，今晚就让那盘棋停在这里吧。酒已经温好了。待雪停后，你我再看看，这下一手该落在哪里。圣诞快乐。"],
  ["德克萨斯", "texas", "德克萨斯围着红围巾，递出一袋巧克力棒", "最后一单送到了。巧克力棒，给你的。……今晚不用赶路，博士。要一起走回去吗？"],
  ["铃兰", "suzuran", "铃兰披着绿色斗篷，举起一片纸雪花", "博士，这片雪花是我自己剪的！有一个角歪了，不过这样您就能一眼认出它。我们一起把它挂上去，好吗？"],
  ["星熊", "hoshiguma", "星熊拎着红色保温壶，壶口冒出热气", "博士，手都冻红了。来，杯子拿稳，这壶热茶刚泡好。今晚的巡逻有我，您慢慢喝，喝暖了咱们再走。"]
];
const card = document.querySelector("article");
const portrait = document.querySelector("#portrait");
const treeButton = document.querySelector(".wish-tree");
const tree = createWishTree(treeButton.querySelector("canvas"), greetings.map(entry => entry[3]));
const nav = document.querySelector(".operators");
const ornaments = greetings.map(([name], index) => {
  const button = document.createElement("button");
  button.textContent = name;
  button.dataset.id = index;
  button.setAttribute("aria-pressed", String(index === 0));
  nav.append(button);
  return button;
});
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const pictures = greetings.map(([, asset]) => {
  const image = new Image();
  image.src = "assets/" + asset + ".webp";
  return image;
});
let selection = 0;
const sparks = document.querySelector(".sparks");

function sendStarlight(button) {
  const from = button.getBoundingClientRect();
  const to = portrait.getBoundingClientRect();
  const x = from.left + from.width / 2;
  const y = from.top + from.height / 2;
  const dx = to.left + to.width * .65 - x;
  const dy = to.top + to.height * .4 - y;
  sparks.replaceChildren();
  for (let i = 0; i < 6; i++) {
    const star = document.createElement("i");
    star.textContent = "✦";
    star.style.left = x + "px";
    star.style.top = y + "px";
    sparks.append(star);
    const flight = star.animate([
      {transform: "translate(-50%, -50%) scale(0)", opacity: 0},
      {transform: "translate(-50%, -50%) scale(1)", opacity: 1, offset: .12},
      {transform: "translate(" + dx * .46 + "px," + (dy * .46 - 54) + "px) scale(.8)", opacity: .95, offset: .51},
      {transform: "translate(" + dx + "px," + dy + "px) scale(.2)", opacity: 0}
    ], {duration: 490, delay: i * 24, easing: "ease-in-out", fill: "both"});
    flight.onfinish = () => star.remove();
  }
}

async function openGreeting(button, source = button) {
  const ticket = ++selection;
  const index = Number(button.dataset.id);
  const [name, , description, wish] = greetings[index];
  ornaments.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
  const animated = !reduced.matches && typeof card.animate === "function";
  card.getAnimations().forEach(animation => animation.cancel());
  if (animated) {
    tree.burst();
    sendStarlight(source);
    const fold = card.animate([
      {transform: "perspective(900px) rotate(-2deg)"},
      {transform: "perspective(900px) rotateY(-84deg) rotate(-4deg)", opacity: .45}
    ], {duration: 350, easing: "cubic-bezier(.6,.02,.9,.55)", fill: "forwards"});
    await fold.finished.catch(() => {});
  }
  await pictures[index].decode().catch(() => {});
  if (ticket !== selection) return;
  card.getAnimations().forEach(animation => animation.cancel());
  portrait.src = pictures[index].src;
  portrait.alt = description;
  document.querySelector("#name").textContent = name;
  document.querySelector("#wish").textContent = wish;
  if (animated && !reduced.matches) {
    card.animate([
      {transform: "perspective(900px) rotateY(82deg) rotate(3deg)", opacity: .5},
      {transform: "perspective(900px) rotateY(-4deg) rotate(-2.5deg)", opacity: 1, offset: .82},
      {transform: "perspective(900px) rotate(-2deg)"}
    ], {duration: 550, easing: "cubic-bezier(.16,.78,.22,1)"});
  }
}
ornaments.forEach(button => button.addEventListener("click", () => openGreeting(button)));
treeButton.addEventListener("click", () => {
  const current = ornaments.findIndex(button => button.getAttribute("aria-pressed") === "true");
  openGreeting(ornaments[(current + 1) % ornaments.length], treeButton);
});
const snow = document.querySelector(".snow");
for (let i = 0; i < 48; i++) {
  const flake = document.createElement("i");
  flake.style.setProperty("--left", Math.random() * 100 + "%");
  flake.style.setProperty("--size", 1 + Math.random() * 3 + "px");
  flake.style.setProperty("--time", 9 + Math.random() * 12 + "s");
  flake.style.setProperty("--delay", -Math.random() * 20 + "s");
  snow.append(flake);
}
