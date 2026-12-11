// 문의하기 · 메일 보내기 · 수업 신청하기 → 같은 양식 → 구글 시트에 접수
// 구글 스크립트를 아직 연결하지 않았으면(SCRIPT_URL 이 비어 있으면) 원래 링크대로 동작한다.
const formDialog = () => {
  const box = document.createElement("dialog");
  box.className = "apply";
  box.setAttribute("aria-labelledby", "apply-title");
  box.innerHTML = `
    <form novalidate>
      <h2 id="apply-title"></h2>
      <p class="muted" id="apply-course"></p>
      <label>이름 또는 기관 <b>*</b><input name="name" maxlength="50" autocomplete="name" required></label>
      <label>연락처 (전화번호나 이메일) <b>*</b><input name="contact" maxlength="100" required></label>
      <label>대상과 인원<input name="people" maxlength="100" placeholder="예: 초등 3학년 20명"></label>
      <label>원하는 날짜<input name="when" maxlength="100" placeholder="예: 3월 중 수요일 오후"></label>
      <label>내용<textarea name="message" rows="4" maxlength="1000"></textarea></label>
      <label class="apply__trap" aria-hidden="true">비워 두세요<input name="website" tabindex="-1" autocomplete="off"></label>
      <label class="apply__agree"><input type="checkbox" name="agree" required>
        <span>상담을 위해 이름·연락처를 보내는 데 동의합니다. 상담에만 쓰며 1년 뒤 지웁니다.</span></label>
      <p class="apply__state" role="status"></p>
      <div class="actions">
        <button type="submit" class="button">보내기</button>
        <button type="button" class="button button--outline" data-close>닫기</button>
      </div>
    </form>`;
  document.body.append(box);
  const form = box.querySelector("form");
  const state = box.querySelector(".apply__state");
  const send = box.querySelector("[type=submit]");
  box.querySelector("[data-close]").addEventListener("click", () => box.close());
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (!data.name.trim() || !data.contact.trim() || !data.agree) {
      state.textContent = "이름, 연락처를 적고 동의에 표시해 주세요.";
      return;
    }
    send.disabled = true;
    state.textContent = "보내는 중…";
    try {
      const response = await fetch(SCRIPT_URL, {
        method: "POST",
        body: JSON.stringify({ ...data, type: box.dataset.type, course: box.dataset.course }),
      });
      const result = await response.json();
      if (!result.ok) throw new Error(result.error || "접수 실패");
      form.reset();
      state.textContent = "접수했습니다. 확인하는 대로 연락드리겠습니다.";
    } catch (error) {
      console.warn(error);
      state.innerHTML = '보내지 못했습니다. <a href="mailto:yellow_mug@naver.com">yellow_mug@naver.com</a> 으로 메일을 보내 주세요.';
    }
    send.disabled = false;
  });
  return (type, course) => {
    box.dataset.type = type;
    box.dataset.course = course;
    box.querySelector("#apply-title").textContent = type;
    box.querySelector("#apply-course").textContent = course;
    state.textContent = "";
    box.showModal();
  };
};

if (SCRIPT_URL) {
  const open = formDialog();
  document.addEventListener("click", (event) => {
    const link = event.target.closest("[data-form]");
    if (!link) return;
    event.preventDefault();
    open(link.dataset.form, link.dataset.course || "");
  });
}
