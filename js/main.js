const PAGE = 9;
const view = { items: [], group: "all", keyword: "", sort: "recent", shown: PAGE };
const $ = (selector) => document.querySelector(selector);

// 경력 막대: 각 표의 첫 해부터 끝 해까지를 100% 로 보고 위치를 정한다
const drawTimelines = () => {
  document.querySelectorAll(".timeline").forEach((box) => {
    const from = Number(box.dataset.from);
    const to = Math.max(Number(box.dataset.to), box.id === "teaching" ? new Date().getFullYear() : 0);
    const total = (to - from + 1) * 12;
    const month = (text) => {
      const [y, m] = text.split("-").map(Number);
      return (y - from) * 12 + m - 1;
    };
    const today = new Date();
    const now = (today.getFullYear() - from) * 12 + today.getMonth() + 1;
    const step = to - from > 5 ? 2 : 1;
    const years = [];
    for (let y = from; y <= to; y += step) years.push(y);
    box.querySelectorAll("li").forEach((row) => {
      const start = month(row.dataset.start);
      const end = row.dataset.end ? month(row.dataset.end) + 1 : Math.min(now, total);
      const bar = document.createElement("div");
      bar.className = "bar";
      bar.setAttribute("aria-hidden", "true");
      bar.innerHTML = `<i class="dot--${row.dataset.topic}"></i>`;
      bar.firstChild.style.left = `${(start / total) * 100}%`;
      bar.firstChild.style.width = `${Math.max(((end - start) / total) * 100, 2)}%`;
      row.append(bar);
    });
    const axis = document.createElement("p");
    axis.className = "axis";
    axis.setAttribute("aria-hidden", "true");
    axis.innerHTML = years.map((y) => `<span>${y}</span>`).join("");
    box.querySelector("ol").before(axis);
  });
};

const matches = (item) => {
  if (view.group !== "all" && item.group !== view.group) return false;
  const text = [item.title, item.summary, item.kind, item.tech, GROUPS[item.group]?.name].join(" ").toLowerCase();
  return text.includes(view.keyword.trim().toLowerCase());
};

const render = () => {
  const found = view.items.filter(matches).sort(byDate);
  if (view.sort === "featured") found.sort((a, b) => Boolean(b.featured) - Boolean(a.featured));
  $("#filters").innerHTML = [["all", "전체"], ...Object.entries(GROUPS).map(([key, g]) => [key, g.name])]
    .filter(([key]) => key === "all" || view.items.some((item) => item.group === key))
    .map(([key, name]) => `<button type="button" class="filter${view.group === key ? " active" : ""}" aria-pressed="${view.group === key}" data-group="${key}">${name}</button>`)
    .join("");
  $("#count").textContent = found.length ? `${found.length}개의 작업 기록` : "조건에 맞는 작업이 없습니다.";
  $("#list").innerHTML = found.slice(0, view.shown).map(workCard).join("");
  $("#more").hidden = found.length <= view.shown;
  $("#more").textContent = `더 보기 (${found.length - view.shown}개 남음)`;
};

const change = (values) => {
  Object.assign(view, { shown: PAGE }, values);
  render();
};

const start = async () => {
  drawTimelines();
  try {
    const all = await loadContent();
    view.items = all.filter((item) => item.group !== "sale");
    const open = all.filter((item) => item.group === "sale" && !deadlineState(item.deadline).closed).length;
    $("#open-count").textContent = `지금 신청할 수 있는 수업 ${open}개`;
  } catch (error) {
    console.error(error);
    $("#count").textContent = "작업 기록을 불러오지 못했습니다. 새로고침해 주세요.";
    return;
  }
  document.querySelectorAll("[data-go]").forEach((card) => {
    const count = view.items.filter((item) => item.group === card.dataset.go).length;
    card.querySelector("em").textContent = `작품·활동 ${count}개 보기 →`;
    card.addEventListener("click", () => {
      $("#search").value = "";
      change({ group: card.dataset.go, keyword: "" });
      $("#works").scrollIntoView({ behavior: "smooth" });
    });
  });
  $("#filters").addEventListener("click", ({ target }) => {
    const button = target.closest("[data-group]");
    if (button) change({ group: button.dataset.group });
  });
  $("#search").addEventListener("input", ({ target }) => change({ keyword: target.value }));
  $("#sort").addEventListener("change", ({ target }) => change({ sort: target.value }));
  $("#more").addEventListener("click", () => {
    view.shown += PAGE;
    render();
  });
  render();
  // 목록이 채워지면 위치가 밀리므로, 주소에 #이 있으면 다시 이동한다
  if (window.location.hash) $(window.location.hash)?.scrollIntoView();
};

start();
