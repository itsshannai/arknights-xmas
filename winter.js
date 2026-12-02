const hero = document.querySelector(".hero");
const lightButton = document.querySelector(".light-button");
const lightLabel = document.querySelector("#light-label");
const treeStatus = document.querySelector("#tree-status");

lightButton.addEventListener("click", () => {
  const lit = hero.classList.toggle("is-lit");
  lightButton.setAttribute("aria-pressed", String(lit));
  lightLabel.textContent = lit ? "让星灯休息" : "点亮圣诞树";
  treeStatus.textContent = lit ? "星灯已点亮" : "星灯待机";
});

const snow = document.querySelector(".snow");
const snowButton = document.querySelector(".snow-button");
const snowState = document.querySelector("#snow-state");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const flakes = document.createDocumentFragment();
for (let i = 0; i < 45; i += 1) {
  const flake = document.createElement("i");
  flake.className = "flake";
  flake.style.setProperty("--x", `${Math.random() * 100}%`);
  flake.style.setProperty("--size", `${1 + Math.random() * 3}px`);
  flake.style.setProperty("--opacity", String(0.16 + Math.random() * 0.53));
  flake.style.setProperty("--duration", `${11 + Math.random() * 17}s`);
  flake.style.setProperty("--delay", `${-Math.random() * 27}s`);
  flake.style.setProperty("--drift", `${30 + Math.random() * 130}px`);
  flakes.append(flake);
}
snow.append(flakes);

function setSnow(enabled) {
  snow.hidden = !enabled;
  snowButton.setAttribute("aria-pressed", String(enabled));
  snowState.textContent = enabled ? "飘雪开启" : "飘雪关闭";
}

setSnow(!reducedMotion.matches);
snowButton.addEventListener("click", () => {
  if (snow.hidden) snow.classList.add("allow-motion");
  setSnow(snow.hidden);
});
reducedMotion.addEventListener("change", (event) => {
  snow.classList.remove("allow-motion");
  setSnow(!event.matches);
});

const messages = {
  amiya: {
    title: "留给博士的星星",
    text: "博士，大家把树顶的位置留给了您。我本来准备值完班再来看看，刚才路过机库，发现已经有人摆好了礼物。您忙完的话，下来和我们一起点灯吧。",
    from: "阿米娅",
  },
  closure: {
    title: "关于彩灯的报修单",
    text: "有三盏彩灯在闪。工程部已检查过了，那是节日模式……好吧，我承认，是我给它们加的。保温壶就在入口旁，里面有热可可，记得给夜班的留一点！",
    from: "可露希尔",
  },
  exusiai: {
    title: "企鹅物流的节日件",
    text: "博士，有个件签收一下！树底下红丝带的那盒是你的，里面是刚烤好的苹果派。吃的时候别忘了叫我，我可以帮你切一块。说好了，一块！",
    from: "能天使",
  },
};

const dialog = document.querySelector("#message-dialog");
const messageTitle = document.querySelector("#message-title");
const messageText = document.querySelector("#message-text");
const messageFrom = document.querySelector("#message-from");

document.querySelectorAll(".dispatch-card").forEach((card) => {
  card.addEventListener("click", () => {
    const message = messages[card.dataset.message];
    messageTitle.textContent = message.title;
    messageText.textContent = message.text;
    messageFrom.textContent = message.from;
    dialog.showModal();
    card.classList.add("is-read");
    card.querySelector(".card-open").textContent = "✓";
  });
});

dialog.addEventListener("click", (event) => {
  if (event.target !== dialog) return;
  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
    dialog.close();
  }
});
