/* 본전 계산기 A/B 테스트.
   A: 석사와 학사의 평균 소득만 보여 준다 / B: 응답자 전공의 덜 번 돈·등록금·본전 나이를 보여 준다.
   같은 질문(진학 의향 1~5점)을 보기 전과 본 뒤에 묻고, 답이 바뀐 사람의 비율을 비교한다.
   데이터 흐름은 README.md에 적어 두었다. 이름·학번·연락처는 묻지도 저장하지도 않는다.
   시험: ?test=1 (저장할 때 test로 표시), ?test=1&v=A 로 화면을 고를 수 있다. 실제 참가자는 화면을 고를 수 없다. */
(() => {
  const VER = "3";
  // 발표 자료의 계산값과 같아야 한다(dataLiteracyFinal 저장소의 scripts/survey/check_numbers.js가 확인한다).
  const AVG = {ba: 314.6, ma: 496.2};
  const FIELDS = {
    biz: {name: "경영·행정·법", hint: "경영·회계·행정·법", gap: 2790, tuition: 942, age: 37},
    soc: {name: "사회과학", hint: "사회·경제·심리·언론", gap: 2790, tuition: 942, age: 41},
    hum: {name: "인문", hint: "어문·역사·철학", gap: 5793, tuition: 942, age: 59},
    art: {name: "예술·디자인", hint: "미술·음악·디자인", gap: 2790, tuition: 1302, age: 49},
  };
  window.SURVEY_NUMBERS = {AVG, FIELDS};
  if (typeof document === "undefined") return;

  const q = new URLSearchParams(location.search), TEST = q.get("test") === "1";
  const KEY = TEST ? "gradsurvey.test" : "gradsurvey.v" + VER;
  const app = document.getElementById("app"), won = (n) => n.toLocaleString("ko-KR");
  const MIN_VIEW = 3000; // 정보를 읽기 전에 넘기지 못하게 하는 최소 시간
  const store = {
    get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
    set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저 */ } },
  };
  const coin = () => crypto.getRandomValues(new Uint8Array(1))[0] < 128 ? "A" : "B";
  const newId = () => "p" + [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");
  let S = TEST ? {} : store.get();
  S.id ||= newId();
  const save = () => store.set(S);

  async function send(event) {
    const url = window.SURVEY?.endpoint;
    if (!url) return true; // 주소가 없을 때는 시험 화면만 들어올 수 있다
    const body = JSON.stringify({id: S.id, event, variant: S.variant || "", field: S.field || "", year: S.year || "", pre: S.pre || "", post: S.post || "",
      helpful: S.helpful || "", viewMs: S.viewMs || "", totalMs: S.t0 ? Date.now() - S.t0 : "", test: TEST ? 1 : 0, ver: VER});
    for (let i = 0; ; i++) {
      try {
        const c = new AbortController(), timer = setTimeout(() => c.abort(), 12000);
        // text/plain이라야 앱스 스크립트가 사전 요청 없이 받는다
        const r = await fetch(url, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body, signal: c.signal});
        const j = await r.json(); clearTimeout(timer);
        if (j.ok) return true;
        throw new Error(j.error || "rejected");
      } catch (e) { if (i >= 2) throw e; await new Promise((r) => setTimeout(r, 800 * (i + 1))); }
    }
  }
  const quiet = (event) => send(event).catch(() => {}); // 중간 기록은 실패해도 설문을 막지 않는다

  function show(pct, html) {
    app.innerHTML = html; scrollTo(0, 0);
    const bar = document.getElementById("bar"); bar.setAttribute("aria-valuenow", pct); bar.firstElementChild.style.width = pct + "%";
    const h = app.querySelector("h1"); if (h) { h.tabIndex = -1; h.focus({preventScroll: true}); }
  }
  const radios = (name, list, cls = "") => `<div class="opts ${cls}">${list.map(([v, t, n]) => `<label><input type="radio" name="${name}" value="${v}">${n ? `<b>${n}</b>` : ""}${t}</label>`).join("")}</div>`;
  const val = (name) => app.querySelector(`input[name=${name}]:checked`)?.value;
  function form(names, next) {
    const btn = app.querySelector("button");
    app.onchange = () => { btn.disabled = !names.every(val); };
    btn.onclick = () => { if (names.every(val)) { app.onchange = null; next(); } };
  }
  const WILL = [[1, "전혀 없어요"], [2, "별로 없어요"], [3, "반반이에요"], [4, "조금 있어요"], [5, "많이 있어요"]].map(([v, t]) => [v, t, v]);
  const HELP = [[1, "전혀 안 됐어요"], [2, "별로 안 됐어요"], [3, "그냥 그래요"], [4, "조금 됐어요"], [5, "많이 됐어요"]].map(([v, t]) => [v, t, v]);

  const bar = (label, text, pct, hi) => `<div><dt>${label}<b>${text}</b></dt><dd><i class="${hi ? "hi" : ""}" style="width:${pct}%"></i></dd></div>`;
  // 두 카드는 제목 한 문장, 막대 두 개, 설명 두 문장으로 모양과 분량을 맞췄다
  const cardA = () => `<section class="card"><h2>석사는 학사보다 한 달에<br>평균 <em>약 ${Math.round((AVG.ma - AVG.ba) / 10) * 10}만 원</em> 더 벌어요</h2>
    <dl>${bar("학사", `월 ${AVG.ba}만 원`, AVG.ba / AVG.ma * 100)}${bar("석사", `월 ${AVG.ma}만 원`, 100, true)}</dl>
    <p>2024년 졸업자의 월평균 소득을 비교했어요. 평균이라 사람마다 달라요.</p></section>`;
  const cardB = (k) => { const f = FIELDS[k], top = Math.max(f.gap, f.tuition);
    return `<section class="card"><h2>${f.name} 전공은 석사를 하면<br><em>${f.age}세</em>에 본전이에요</h2>
    <dl>${bar("졸업하고 10년간 덜 버는 돈", `${won(f.gap)}만 원`, f.gap / top * 100, true)}${bar("석사 2년 등록금(부산대 예시)", `${won(f.tuition)}만 원`, f.tuition / top * 100)}</dl>
    <p>석사로 더 받는 월급이 이 두 금액을 넘어서는 나이를 추정했어요. 등록금은 부산대를 예로 든 거라 학교와 사람마다 달라요.</p></section>`; };

  function intro() {
    show(0, `<p class="who">1분 설문</p><h1>문과·예대생,<br>취업할까 대학원 갈까?</h1>
      <p>데이터 수업 기말 발표에 쓸 설문이에요. 인문, 사회, 경영, 행정, 법, 예술, 디자인을 전공하는 학부생만 참여해 주세요.</p>
      <p class="small">이름, 학번, 연락처는 안 물어봐요. 답변은 발표에서 다 합친 숫자로만 보여줘요. 하다가 그만둬도 괜찮아요.</p>
      <div class="grow"></div><button type="button">시작하기</button>`);
    app.querySelector("button").onclick = () => { S.t0 = Date.now(); save(); about(); };
  }
  function about() {
    show(15, `<h1>전공이랑 학년을<br>알려주세요</h1>
      <fieldset><legend>전공</legend>${radios("field", Object.entries(FIELDS).map(([k, f]) => [k, `<span>${f.name}<small>${f.hint}</small></span>`]), "two")}</fieldset>
      <fieldset><legend>학년</legend>${radios("year", [["1", "1학년"], ["2", "2학년"], ["3", "3학년"], ["4", "4학년 이상"], ["grad", "졸업생·대학원생"]], "two")}</fieldset>
      <div class="grow"></div><button type="button" disabled>다음</button>`);
    form(["field", "year"], () => {
      S.field = val("field"); S.year = val("year"); save();
      if (S.year === "grad") { S.done = "out"; save(); quiet("screened"); return out(); }
      quiet("start"); pre();
    });
  }
  function out() {
    show(100, `<h1>들어와 줘서<br>고마워요</h1><p>이번에는 문과·예대 학부생 답변만 받고 있어요.</p>`);
  }
  const ask = (pct, title, name, next) => {
    show(pct, `<h1>${title}</h1><fieldset><legend class="sr">하나만 골라주세요</legend>${radios(name, name === "helpful" ? HELP : WILL)}</fieldset><div class="grow"></div><button type="button" disabled>다음</button>`);
    form([name], () => { S[name] = val(name); save(); next(); });
  };
  const pre = () => ask(35, "지금 대학원 갈 생각이<br>얼마나 있어요?", "pre", info);
  function info() {
    // 정보를 보여 주는 순간에 동전을 던진다. 다시 들어와도 처음 배정된 화면을 유지한다.
    S.variant ||= TEST && /^[AB]$/.test(q.get("v") || "") ? q.get("v") : coin(); save();
    quiet("assigned");
    show(55, `<h1>이거 한번<br>읽어보세요</h1>${S.variant === "A" ? cardA() : cardB(S.field)}<div class="grow"></div><button type="button" disabled>다음</button>`);
    const t = performance.now(), btn = app.querySelector("button");
    setTimeout(() => { btn.disabled = false; }, MIN_VIEW);
    btn.onclick = () => { S.viewMs = Math.round(performance.now() - t); save(); post(); };
  }
  const post = () => ask(75, "다시 물어볼게요.<br>지금 대학원 갈 생각이<br>얼마나 있어요?", "post", help);
  const help = () => ask(90, "방금 읽은 내용이<br>진로 정하는 데<br>도움이 됐어요?", "helpful", finish);
  async function finish() {
    show(96, `<h1>답변 보내는 중이에요</h1><p>잠깐만 기다려주세요.</p>`);
    try { await send("complete"); S.done = "yes"; save(); debrief(); }
    catch { show(96, `<h1>답변이 안 보내졌어요</h1><p class="err">인터넷 연결을 확인하고 다시 눌러주세요.</p><div class="grow"></div><button type="button">다시 보내기</button>`); app.querySelector("button").onclick = finish; }
  }
  function debrief() {
    show(100, `<h1>끝났어요!<br>고마워요</h1>
      <p>사실 이 설문은 A/B 테스트였어요. 아래 둘 중 하나만 무작위로 보여주고, 뭘 봤느냐에 따라 대학원 갈 생각이 달라지는지 비교해요. 아직 안 한 친구한테는 비밀로 해주세요.</p>
      ${cardA()}${FIELDS[S.field] ? cardB(S.field) : ""}
      <p class="small">위는 모든 전공 졸업자의 평균이고, 아래는 공공 통계로 추정한 값이에요. 둘 다 내 미래를 맞히는 숫자는 아니니 참고만 해주세요.</p>
      <p class="small">자료: 교육부 2024년 졸업자 취업통계, 한국고용정보원 청년패널, 한국노동패널, 국가데이터처 지역별고용조사, 부산대 2024학년도 등록금표. 예술·디자인의 덜 버는 돈은 사회계열 값을 썼어요.</p>`);
  }

  if (TEST) document.body.insertAdjacentHTML("beforeend", '<span class="test">시험 중</span>');
  if (!window.SURVEY?.endpoint && !TEST) return show(0, `<h1>설문을<br>준비하고 있어요</h1><p>조금 있다가 다시 들어와 주세요.</p>`);
  if (S.done === "yes") debrief(); else if (S.done === "out") out(); else if (!S.t0) intro();
  else if (S.helpful) finish(); // 마지막 전송 전에 창을 닫았다면 다시 보낸다
  else if (S.post) help(); else if (S.viewMs) post(); else if (S.pre) info(); else if (S.field) pre(); else about();
})();
