# 제초 5급 연습시험 수정 안내

[공개 사이트](https://ppadaovo.github.io/weeding-exam/) · [전체 소스](https://github.com/PPADAovo/weeding-exam/tree/main/docs) · [테스트](test/)

GitHub Pages는 공개 홈과 개념 정리, 로그인 후 시험 화면에 쓰는 정적 파일을 제공합니다. `docs/`를 수정하면 별도 빌드 없이 배포됩니다. Google 로그인, 계정별 시험과 채점은 기존 시험 서버가 담당합니다. 이 저장소에 실제 문제은행이나 계정 데이터를 추가하지 마세요.

## 작업 시작

이미 저장소를 열었다면 복제 단계를 건너뛰세요.

```sh
git clone https://github.com/PPADAovo/weeding-exam.git
cd weeding-exam
git status --short --branch
node --test
python -m http.server 8742 --bind 127.0.0.1 --directory docs
```

Node.js 22 이상을 사용합니다. 브라우저에서 [로컬 홈](http://127.0.0.1:8742/)을 열면 됩니다. ES 모듈을 사용하므로 HTTP 서버로 미리 봅니다. 서버는 Ctrl+C로 종료합니다.

## 수정할 파일

| 작업 | 파일과 확인할 부분 |
| --- | --- |
| 첫 화면, 목차, 개념 설명 | [study.js](docs/study.js), [style.css](docs/style.css), [reader.css](docs/reader.css) |
| 버튼이 반응하지 않거나 이동이 잘못된 경우 | [app.js](docs/app.js)의 `render`, `move`, `filter`, `updateAnswer`와 클릭·입력 이벤트. [ui.js](docs/ui.js)의 `btn`이 생성하는 `data-action` 값과 연결됩니다. |
| 시험지, 선택지, 문항표, 오답 복습 | [exam.js](docs/exam.js), [exam.css](docs/exam.css) |
| 개념 원문과 참고 링크 | [data.js](docs/data.js)의 `studyChapters`와 [references.js](docs/references.js) |
| 응시 경로와 로그인 필요 여부 | [routes.js](docs/routes.js), [app.js](docs/app.js), [room.js](docs/room.js), [account.css](docs/account.css) |
| 답안 표시, 서버가 채점한 점수 계산 | [model.js](docs/model.js)에서 서버의 `isCorrect`를 합산합니다. 문제 선정과 정오 판정은 서버에서 처리합니다. |
| 시험 로딩과 저장, 세션 만료 및 충돌 처리 | [room-client.js](docs/room-client.js), [app.js](docs/app.js) |
| 내 기록, 기념 자격증, 인쇄 | [records.js](docs/records.js), [records.css](docs/records.css) |
| 문서 구조, 로고, 교재 표지, 장별 삽화 | [index.html](docs/index.html), [grass.svg](docs/grass.svg), [book.svg](docs/book.svg), [chapter-art.js](docs/chapter-art.js) |

## 기존 동작과 호환성

- 객관식 120문항에서 20개를 중복 없이 뽑고 고정 주관식 6개를 붙입니다. 26문항 중 16개 이상 맞히면 합격입니다. 객관식 정답 인덱스는 0부터 시작합니다.
- 문항 번호와 보기 순서는 저장된 답안과 연결됩니다. 저장된 문항 ID로 현재 문제를 불러와 다시 채점하므로 정답이나 보기 순서를 바꾸면 과거 점수도 달라질 수 있습니다. 변경 시 기존 기록에 미치는 영향을 검토하세요.
- 비로그인 화면에서 시험, 내 기록, 회차별 해설을 열면 `routes.js`의 고정된 시험 서버 `/room`으로 이동합니다. 로그인 화면과 세션 검증은 시험 서버에서 제공하고, 로그인한 화면은 GitHub Pages에서 `room.js`를 불러옵니다. 인증 토큰은 주소나 GitHub에 전달하지 않습니다.
- `/api/practice?room=1`은 시험 서버와 같은 출처에서만 호출합니다. 비로그인은 401, 오래된 답안을 저장하려는 경우 409로 응답합니다. 현재 회차와 이전에 제출한 최대 29개 회차가 유지됩니다. 저장한 이전 비로그인 데이터는 계정과 연결하지 않습니다.
- 서버 변경에는 원본 ChatGPT Sites 프로젝트의 별도 배포가 필요합니다. 관련 파일은 `app/room/route.ts`, `public/exam-signin.js`, `app/api/auth/`, `app/api/practice/route.ts`, `lib/server.ts`입니다. 공개 저장소의 `fixtures/`는 합성 데이터만 사용합니다.
- 사이트가 `/weeding-exam/` 하위에 있으므로 이미지, CSS, JS는 상대 경로를 사용합니다. 페이지 이동은 `#exam`, `#study-1`, `#records` 같은 해시 경로를 사용합니다.

## 검증 및 반영

1. 저장소 루트에서 `node --test`로 [로그인 경로](test/login.test.mjs), [채점 결과](test/model.test.mjs), [저장](test/room-client.test.mjs), [화면 구성](test/ui.test.mjs)을 확인합니다.
2. 변경한 화면은 데스크톱과 모바일 너비에서 직접 확인합니다. 답안 입력을 수정했다면 미응답 필터를 켜고 21번에 한글을 입력한 뒤 새로고침해 보세요. 제출 취소, 채점, 오답에서 관련 개념을 읽고 뒤로 가기, 내 기록 열기도 유용한 점검 항목입니다.
3. 저장소에 반영할 때는 요청 범위에 따라 브랜치와 PR 또는 직접 커밋을 사용합니다. 쓰기 권한이 없으면 포크에서 PR을 열거나 변경 사항을 패치로 전달할 수 있습니다. 비밀키나 토큰을 소스에 넣지 마세요.
4. 게시 원본은 `main`의 `/docs`입니다. 변경 사항이 반영되면 [GitHub Actions](https://github.com/PPADAovo/weeding-exam/actions)에서 해당 커밋의 Pages 배포 성공을 확인하고 공개 사이트에서 수정한 동작을 점검합니다.
