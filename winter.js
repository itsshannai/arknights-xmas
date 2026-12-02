const greetings = [
  ["阿米娅", "amiya", "阿米娅穿着红色绒边斗篷，手捧金色星星", "博士，把这颗星星挂上去吧。这样晚班的大家一抬头，也能看见我们为他们留的灯。"],
  ["能天使", "exusiai", "能天使围着绿围巾，端来一角苹果派", "博士！企鹅物流的圣诞特快到啦。这块苹果派一路上我都没舍得偷吃，快，趁热许个愿！"],
  ["银灰", "silverash", "银灰身披深蓝色毛领冬装，捧着一份礼物", "盟友，谢拉格的雪落得更早一些。我给你带了一枚初雪时收起的松果。愿来年，我们还能同赏这树灯火。"]
];
const card = document.querySelector("article");
const portrait = document.querySelector("#portrait");
const ornaments = document.querySelectorAll(".scene button");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
ornaments.forEach(button => button.addEventListener("click", () => {
  const [name, asset, description, wish] = greetings[Number(button.dataset.id)];
  portrait.src = "assets/" + asset + ".webp";
  portrait.alt = description;
  document.querySelector("#name").textContent = name;
  document.querySelector("#wish").textContent = wish;
  ornaments.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
  if (!reduced.matches) {
    card.getAnimations().forEach(animation => animation.cancel());
    card.animate([{opacity: .45, transform: "translateY(10px) rotate(1deg)"}, {opacity: 1, transform: "rotate(-2deg)"}], {duration: 430, easing: "ease-out"});
  }
}));
const snow = document.querySelector(".snow");
for (let i = 0; i < 48; i++) {
  const flake = document.createElement("i");
  flake.style.setProperty("--left", Math.random() * 100 + "%");
  flake.style.setProperty("--size", 1 + Math.random() * 3 + "px");
  flake.style.setProperty("--time", 9 + Math.random() * 12 + "s");
  flake.style.setProperty("--delay", -Math.random() * 20 + "s");
  snow.append(flake);
}
