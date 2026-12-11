// 홈, 상세, 관리자 화면이 함께 쓰는 부분
const GROUPS = {
  digital: { name: "디지털 활용교육" },
  space: { name: "운영 공간" },
  project: { name: "프로젝트·연구" },
  swai: { name: "SW·AI·로봇교육" },
  eco: { name: "환경·생태교육" },
  science: { name: "과학 교육" },
  lesson: { name: "수업 프로그램" },
  art: { name: "창작·디자인" },
  sale: { name: "판매 수업" },
};

// 경력·자격·수업에 같이 쓰는 네 가지 분야 (색은 style.css 의 .dot--*)
const TOPICS = { env: "환경교육", eco: "생태교육", ai: "AI/SW교육", etc: "기타" };
const topicOf = (item) => (TOPICS[item.topic] ? item.topic : "etc");

// 신청 마감일(2026-12-31)까지 남은 날. 날짜가 없으면 상시 모집
const deadlineState = (deadline) => {
  if (!deadline) return { label: "상시", closed: false };
  const now = new Date();
  const [y, m, d] = deadline.split("-").map(Number);
  const days = Math.round((new Date(y, m - 1, d) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  if (days < 0) return { label: "마감", closed: true };
  return { label: days === 0 ? "오늘 마감" : `D-${days}`, closed: false };
};

// 오른쪽 아래 '맨 위로' 화살표: 조금 내려가면 나타난다
const addToTop = () => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "to-top";
  button.setAttribute("aria-label", "맨 위로");
  button.textContent = "↑";
  button.hidden = true;
  button.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  document.body.append(button);
  const update = () => { button.hidden = window.scrollY < 300; };
  window.addEventListener("scroll", update, { passive: true });
  update();
};
if (!document.body.classList.contains("admin")) addToTop();

const escapeHtml = (text = "") => String(text).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const safeUrl = (url) => (/^https?:\/\//i.test(url) ? escapeHtml(url) : "#");

const tagList = (item) => String(item.kind ?? "").split(",").map((t) => t.trim()).filter(Boolean);

const loadContent = async () => {
  const response = await fetch("data/content.json", { cache: "no-cache" });
  if (!response.ok) throw new Error(`내용 파일 응답 ${response.status}`);
  const [data, fromSheet] = await Promise.all([response.json(), loadSheet()]);
  return [...fromSheet, ...data.items.filter((item) => item.status !== "draft" && item.visible !== false)];
};

// 구글 시트 '아카이브'의 한 줄을 홈페이지 항목으로 바꾼다
const sheetItem = (row) => {
  const group = Object.keys(GROUPS).find((key) => GROUPS[key].name === row["분류"]) || "lesson";
  const photo = row["사진 주소"].trim();
  const drive = photo.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/);
  const link = row["링크 주소"].trim();
  // 같은 제목·날짜면 같은 주소가 되도록 글자로 번호를 만든다
  const code = [...(row["제목"] + row["날짜"] + group)].reduce((n, c) => (n * 31 + c.codePointAt(0)) >>> 0, 7);
  return {
    id: `sheet-${code.toString(36)}`, group, title: row["제목"], summary: row["짧은 설명"], detail: row["상세 내용"],
    date: row["날짜"], kind: row["태그"], tech: "",
    image: drive ? `https://drive.google.com/thumbnail?id=${drive[1]}&sz=w1200` : (/^https:\/\//i.test(photo) ? photo : ""),
    alt: row["제목"], links: link ? [{ label: "자세히 보기", url: link }] : [], featured: "",
    topic: Object.keys(TOPICS).find((key) => TOPICS[key] === row["수업 분야"]) || "etc",
    target: row["대상"], price: row["수강료"], deadline: row["신청 마감일"], place: row["장소"],
  };
};

// 연결하지 않았거나 구글이 늦으면, 홈페이지에 저장된 내용만 보여 준다
const loadSheet = async () => {
  if (typeof SCRIPT_URL === "undefined" || !SCRIPT_URL) return [];
  try {
    const response = await fetch(SCRIPT_URL, { signal: AbortSignal.timeout(8000) });
    const result = await response.json();
    return result.items.map(sheetItem);
  } catch (error) {
    console.warn("구글 시트를 불러오지 못했습니다.", error);
    return [];
  }
};

// 날짜가 있는 것을 최신순으로 먼저, 날짜가 없는 것은 원래 순서대로
const byDate = (a, b) => (b.date || "").localeCompare(a.date || "");

const workCard = (item) => `
  <li class="work${item.image ? "" : " work--text"}">
    ${item.image ? `<div class="work__img"><img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.alt || item.title)}" loading="lazy"></div>` : ""}
    ${item.featured ? '<span class="work__best">추천 작품</span>' : ""}
    <p class="work__meta"><span>${GROUPS[item.group]?.name ?? ""}</span><span>${escapeHtml(item.date)}</span></p>
    <h3><a href="detail.html?id=${encodeURIComponent(item.id)}">${escapeHtml(item.title)}</a></h3>
    ${item.summary ? `<p class="muted">${escapeHtml(item.summary)}</p>` : ""}
    ${tagList(item).length ? `<p class="work__tags">${tagList(item).map((t) => `#${escapeHtml(t)}`).join(" ")}</p>` : ""}
  </li>`;

const APPLY_STEPS = [
  ["신청", "신청서를 보내 주세요."],
  ["확인 연락", "남겨 주신 연락처로 연락드려요."],
  ["일정·비용 정하기", "날짜, 장소, 수강료를 함께 정해요."],
  ["수업", "정한 날에 만나요."],
];
const applySteps = () => `<section class="steps"><h2>신청하면 이렇게 진행돼요</h2><ol>${APPLY_STEPS
  .map(([name, text]) => `<li><b>${name}</b><span>${text}</span></li>`).join("")}</ol></section>`;
