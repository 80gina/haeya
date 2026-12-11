// 디자인 모드 3가지. 고른 것은 이 브라우저에 기억해 둔다.
const THEMES = { gallery: "미니멀 갤러리", nature: "자연 매거진", color: "컬러 보드" };
const saved = (() => { try { return localStorage.getItem("haeya-theme"); } catch { return null; } })();
const asked = new URLSearchParams(window.location.search).get("theme");
document.documentElement.dataset.theme = [asked, saved].find((key) => THEMES[key]) || "gallery";

document.addEventListener("DOMContentLoaded", () => {
  const bar = document.createElement("div");
  bar.className = "themes wrap";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "디자인 선택");
  bar.innerHTML = "<span>디자인</span>" + Object.entries(THEMES)
    .map(([key, name]) => `<button type="button" class="filter" data-theme-key="${key}">${name}</button>`).join("");
  const mark = () => bar.querySelectorAll("button").forEach((button) => {
    const on = button.dataset.themeKey === document.documentElement.dataset.theme;
    button.classList.toggle("active", on);
    button.setAttribute("aria-pressed", on);
  });
  bar.addEventListener("click", ({ target }) => {
    const key = target.dataset.themeKey;
    if (!key) return;
    document.documentElement.dataset.theme = key;
    try { localStorage.setItem("haeya-theme", key); } catch { /* 저장이 막혀도 화면은 바뀐다 */ }
    mark();
  });
  document.querySelector(".header").after(bar);
  mark();
});
