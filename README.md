# data_survey

문과·예대 학부생에게 취업과 대학원 중 무엇을 생각하는지 묻는 1분 설문. https://gradsurvey.vercel.app 에 배포하고(main에 푸시하면 자동 배포), 응답은 구글 시트에 쌓는다. 예전 GitHub Pages 주소는 새 주소로 넘긴다.

## 데이터 흐름

```
설문 페이지(Vercel)  →  POST(JSON)  →  구글 앱스 스크립트(gas/Code.gs)  →  구글 시트 '응답' 탭
```

1. 참가자가 들어오면 무작위 번호(`p` + 16자리)를 만들어 그 브라우저에만 저장한다.
2. 아래 네 순간에 한 줄씩 보낸다.

| event | 보내는 순간 | 실패하면 |
|---|---|---|
| `start` | 전공·학년을 고른 뒤 | 설문은 계속한다 |
| `screened` | 졸업생·대학원생이라 끝날 때 | 무시한다 |
| `assigned` | 정보 화면을 보여 줄 때 | 설문은 계속한다 |
| `complete` | 마지막 질문에 답한 뒤(모든 답 포함) | 세 번 다시 보내고, 그래도 안 되면 "다시 보내기"를 보여 준다 |

3. 앱스 스크립트는 정해진 값이 아니면 거절하고, 같은 번호와 event가 다시 오면 한 번만 적는다.

## 저장하는 항목

`받은 시각, id, event, variant, field, year, pre, post, helpful, viewMs, totalMs, test, ver`

이름, 학번, 연락처, IP 주소, 기기 정보는 받지 않는다.

## 시트 연결

1. 구글 시트 > 확장 프로그램 > Apps Script에 `gas/Code.gs`를 붙여 넣는다.
2. 배포 > 새 배포 > 웹 앱(실행: 나, 액세스: 모든 사용자)으로 배포한다.
3. 나온 주소(`https://script.google.com/macros/s/.../exec`)를 `config.js`의 `endpoint`에 넣는다. 비어 있는 동안에는 "준비 중" 화면이 나온다.

## 시험

`?test=1`로 들어오면 응답에 `test=1`이 붙어 분석에서 빠진다. `?test=1&v=A`, `?test=1&v=B`로 화면을 고를 수 있다.
