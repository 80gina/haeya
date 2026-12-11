// 해야의 작업실 — 구글 시트로 접수 받고, 작품·활동 아카이브 관리하기
// 쓰는 법은 연결방법.md 를 보세요.

const INBOX = "접수";
const ARCHIVE = "아카이브";
const INBOX_HEAD = ["접수 시각", "종류", "수업 이름", "이름·기관", "연락처", "대상·인원", "원하는 날짜", "내용", "처리 상태"];
const ARCHIVE_HEAD = ["공개", "분류", "제목", "짧은 설명", "상세 내용", "날짜", "태그", "사진 주소", "링크 주소",
  "수업 분야", "대상", "수강료", "신청 마감일", "장소"];
const GROUP_NAMES = ["수업 프로그램", "판매 수업", "디지털 활용교육", "SW·AI·로봇교육", "환경·생태교육",
  "과학 교육", "프로젝트·연구", "창작·디자인", "운영 공간"];
const TOPIC_NAMES = ["환경교육", "생태교육", "AI/SW교육", "기타"];

// 처음 한 번만 실행: 시트 두 개를 만든다
function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const inbox = prepare(book, INBOX, INBOX_HEAD);
  choose(inbox, 9, ["새 접수", "연락함", "확정", "끝"]);
  const archive = prepare(book, ARCHIVE, ARCHIVE_HEAD);
  choose(archive, 1, ["예", "아니요"]);
  choose(archive, 2, GROUP_NAMES);
  choose(archive, 10, TOPIC_NAMES);
}

function prepare(book, name, head) {
  const sheet = book.getSheetByName(name) || book.insertSheet(name);
  sheet.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight("bold").setBackground("#eeeeee");
  sheet.setFrozenRows(1);
  return sheet;
}

function choose(sheet, column, list) {
  const rule = SpreadsheetApp.newDataValidation().requireValueInList(list, true).build();
  sheet.getRange(2, column, 500, 1).setDataValidation(rule);
}

// 홈페이지의 문의·신청 받기
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.website) return reply({ ok: true }); // 사람 눈에 안 보이는 칸을 채우면 광고 로봇
    if (!data.name || !data.contact || !data.agree) return reply({ ok: false, error: "필수 칸이 비었습니다." });

    // 1분에 20건까지만 받는다
    const cache = CacheService.getScriptCache();
    const count = Number(cache.get("count") || 0);
    if (count >= 20) return reply({ ok: false, error: "잠시 뒤에 다시 보내 주세요." });
    cache.put("count", String(count + 1), 60);

    const row = [new Date(), clean(data.type, 20), clean(data.course, 100), clean(data.name, 50),
      clean(data.contact, 100), clean(data.people, 100), clean(data.when, 100), clean(data.message, 1000), "새 접수"];
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      SpreadsheetApp.getActiveSpreadsheet().getSheetByName(INBOX).appendRow(row);
    } finally {
      lock.releaseLock();
    }

    // 내 지메일로 알림. 알림이 실패해도 접수는 남는다
    try {
      MailApp.sendEmail(Session.getEffectiveUser().getEmail(),
        "[해야의 작업실] 새 " + String(data.type || "문의").slice(0, 20),
        "새 접수가 있습니다. 구글 시트에서 확인하세요.\n" + SpreadsheetApp.getActiveSpreadsheet().getUrl());
    } catch (mailError) {
      console.warn(mailError);
    }
    return reply({ ok: true });
  } catch (error) {
    console.error(error);
    return reply({ ok: false, error: "접수하지 못했습니다." });
  }
}

// 홈페이지에 아카이브 내려주기: '공개'가 '예'인 줄만. 접수 시트는 절대 내보내지 않는다
function doGet() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ARCHIVE);
  const rows = sheet ? sheet.getDataRange().getValues().slice(1) : [];
  const items = rows.filter((row) => row[0] === "예" && row[2]).map((row) => {
    const value = {};
    ARCHIVE_HEAD.forEach((name, i) => {
      const cell = row[i];
      value[name] = cell instanceof Date
        ? Utilities.formatDate(cell, Session.getScriptTimeZone(), "yyyy-MM-dd")
        : String(cell);
    });
    return value;
  });
  return reply({ ok: true, items: items });
}

// 길이를 자르고, = + - @ 로 시작하는 글이 수식으로 실행되지 않게 한다
function clean(value, max) {
  const text = String(value || "").slice(0, max);
  return /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
