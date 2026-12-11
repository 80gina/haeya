// 수업 신청 화면: 달력 + 분야 탭 + 대상 고르기 + 목록
const $ = (selector) => document.querySelector(selector);
const TARGETS = ["유아", "초등", "중등", "성인", "시니어", "장애인"];
const today = new Date();
const view = { items: [], topic: "all", target: "all", day: "", year: today.getFullYear(), month: today.getMonth() };

const pad = (n) => String(n).padStart(2, "0");
const todayText = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;

const filtered = () => view.items.filter((item) =>
  (view.topic === "all" || topicOf(item) === view.topic)
  && (view.target === "all" || String(item.target).includes(view.target)));

const drawCalendar = () => {
  const first = new Date(view.year, view.month, 1).getDay();
  const last = new Date(view.year, view.month + 1, 0).getDate();
  $("#month").textContent = `${view.year}년 ${view.month + 1}월`;
  const cells = Array.from({ length: first }, () => "<td></td>");
  for (let d = 1; d <= last; d += 1) {
    const date = `${view.year}-${pad(view.month + 1)}-${pad(d)}`;
    const found = filtered().filter((item) => item.deadline === date);
    const names = found.slice(0, 2).map((item) =>
      `<span class="calendar__event"><i class="dot dot--${topicOf(item)}"></i>${escapeHtml(item.title)}</span>`).join("");
    const more = found.length > 2 ? `<span class="calendar__more">${found.length - 2}건 더</span>` : "";
    const inside = found.length
      ? `<button type="button" data-day="${date}" aria-label="${view.month + 1}월 ${d}일 수업 ${found.length}건 보기"><b>${d}</b>${names}${more}</button>`
      : `<b>${d}</b>`;
    cells.push(`<td class="${date === todayText ? "is-today" : ""}${date === view.day ? " is-picked" : ""}">${inside}</td>`);
  }
  while (cells.length % 7) cells.push("<td></td>");
  const rows = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(`<tr>${cells.slice(i, i + 7).join("")}</tr>`);
  $("#days").innerHTML = rows.join("");
};

// 마감일이 가까운 것부터, 상시 모집, 마감된 것 순서
const order = (item) => {
  if (!item.deadline) return "1";
  return item.deadline >= todayText ? `0${item.deadline}` : `2${item.deadline}`;
};

const classRow = (item) => {
  const state = deadlineState(item.deadline);
  const info = [item.target && `대상 ${item.target}`, item.place, item.price || "수강료 문의"].filter(Boolean);
  return `<li class="class-row${state.closed ? " class-row--closed" : ""}">
    <div class="class-row__img">${item.image ? `<img src="${escapeHtml(item.image)}" alt="" loading="lazy">` : `<span class="dot dot--${topicOf(item)} dot--big"></span>`}</div>
    <div class="class-row__body">
      <p class="class-row__badge"><i class="dot dot--${topicOf(item)}"></i>${TOPICS[topicOf(item)]} · ${state.closed ? "마감" : "모집"}</p>
      <h3><a href="detail.html?id=${encodeURIComponent(item.id)}">${escapeHtml(item.title)}</a></h3>
      <p class="muted">${info.map(escapeHtml).join(" · ")}</p>
    </div>
    <p class="class-row__day">${state.label}</p>
  </li>`;
};

const chip = (kind, key, label, count) =>
  `<button type="button" class="filter${view[kind] === key ? " active" : ""}" aria-pressed="${view[kind] === key}" data-${kind}="${key}">${label} <small>${count}</small></button>`;

const render = () => {
  $("#topics").innerHTML = chip("topic", "all", "전체", view.items.length)
    + Object.entries(TOPICS).map(([key, name]) =>
      chip("topic", key, `<i class="dot dot--${key}"></i>${name}`, view.items.filter((i) => topicOf(i) === key).length)).join("");
  $("#targets").innerHTML = chip("target", "all", "대상 전체", view.items.length)
    + TARGETS.map((t) => [t, view.items.filter((i) => String(i.target).includes(t)).length])
      .filter(([, n]) => n).map(([t, n]) => chip("target", t, t, n)).join("");
  drawCalendar();
  const rows = filtered().filter((item) => !view.day || item.deadline === view.day)
    .sort((a, b) => order(a).localeCompare(order(b)));
  $("#list-title").innerHTML = view.day
    ? `${Number(view.day.slice(5, 7))}월 ${Number(view.day.slice(8))}일 마감 수업 ${rows.length}건 <button type="button" class="filter" id="all-days">전체 보기</button>`
    : `전체 수업 ${rows.length}건`;
  $("#list").innerHTML = rows.map(classRow).join("") || '<li class="muted">조건에 맞는 수업이 없습니다.</li>';
};

const moveMonth = (step) => {
  const next = new Date(view.year, view.month + step, 1);
  Object.assign(view, { year: next.getFullYear(), month: next.getMonth(), day: "" });
  render();
};

const start = async () => {
  try {
    view.items = (await loadContent()).filter((item) => item.group === "sale");
  } catch (error) {
    console.error(error);
    $("#list").innerHTML = "<li>수업 목록을 불러오지 못했습니다. 새로고침해 주세요.</li>";
    return;
  }
  $("#prev").addEventListener("click", () => moveMonth(-1));
  $("#next").addEventListener("click", () => moveMonth(1));
  document.querySelector("main").addEventListener("click", ({ target }) => {
    const button = target.closest("button");
    if (!button) return;
    if (button.dataset.topic) view.topic = button.dataset.topic;
    else if (button.dataset.target) view.target = button.dataset.target;
    else if (button.dataset.day) view.day = button.dataset.day;
    else if (button.id === "all-days") view.day = "";
    else return;
    render();
  });
  render();
};

start();

document.querySelector("#steps").innerHTML = applySteps();
