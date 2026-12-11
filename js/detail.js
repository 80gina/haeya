const show = async () => {
  const box = document.querySelector("#detail");
  let items;
  try {
    items = await loadContent();
  } catch (error) {
    console.error(error);
    box.innerHTML = "<p>내용을 불러오지 못했습니다. 새로고침해 주세요.</p>";
    return;
  }
  const id = new URLSearchParams(window.location.search).get("id");
  const item = items.find((entry) => entry.id === id);
  const isClass = item?.group === "sale";
  if (!item) {
    box.innerHTML = "<h1>찾는 작품이 없습니다.</h1>";
  } else {
    document.title = `${item.title} | 해야의 작업실`;
    // 비어 있는 칸은 아예 만들지 않는다
    const meta = [GROUPS[item.group]?.name, item.date].filter(Boolean).join(" · ");
    const paragraphs = String(item.detail ?? "").split(/\n\s*\n/).filter((p) => p.trim());
    const links = (item.links ?? []).map(({ label, url }) =>
      `<a class="button button--outline" href="${safeUrl(url)}" target="_blank" rel="noopener">${escapeHtml(label)} ↗</a>`).join("");
    const state = isClass ? deadlineState(item.deadline) : null;
    const facts = isClass ? [
      ["분야", TOPICS[topicOf(item)]], ["대상", item.target || "협의"], ["장소", item.place || "협의"],
      ["수강료", item.price || "문의"], ["신청 마감", item.deadline || "상시 모집"],
    ] : [];
    const subject = encodeURIComponent(`[수업 신청] ${item.title}`);
    const mailBody = encodeURIComponent("기관(이름):\n대상과 인원:\n원하는 날짜:\n장소:\n궁금한 점:\n");
    const apply = isClass ? `
      <dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${escapeHtml(v)}</dd></div>`).join("")}</dl>
      <div class="actions">${state.closed ? "<p><b>신청이 마감된 수업입니다.</b></p>"
        : `<a class="button" data-form="수업 신청" data-course="${escapeHtml(item.title)}" href="mailto:yellow_mug@naver.com?subject=${subject}&body=${mailBody}">✉ 이 수업 신청하기</a>`}</div>
      ${state.closed ? "" : applySteps()}` : "";
    box.innerHTML = `
      <p class="eyebrow">${escapeHtml(meta)}</p>
      <h1>${escapeHtml(item.title)}</h1>
      ${item.summary ? `<p class="lead">${escapeHtml(item.summary)}</p>` : ""}
      ${tagList(item).length ? `<ul class="pills">${tagList(item).map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>` : ""}
      ${item.image ? `<img class="item__img" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.alt || item.title)}">` : ""}
      ${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
      ${item.tech ? `<p class="muted">사용한 것: ${escapeHtml(item.tech)}</p>` : ""}
      ${links ? `<div class="actions">${links}</div>` : ""}
      ${apply}`;
  }
  if (isClass) {
    const back = document.querySelector("#back");
    back.href = "classes.html";
    back.textContent = "← 수업 목록";
    document.querySelector("#others-title").hidden = true;
    return;
  }
  const others = items.filter((entry) => entry.id !== id && entry.group !== "sale");
  const same = others.filter((entry) => entry.group === item?.group);
  document.querySelector("#others").innerHTML =
    [...same, ...others.filter((entry) => !same.includes(entry))].slice(0, 3).map(workCard).join("");
};

show();
