# 제초 5급 연습시험 수정 안내

[공개 사이트](https://ppadaovo.github.io/weeding-exam/) · [전체 소스](https://github.com/PPADAovo/weeding-exam/tree/main/docs) · [테스트](test/)

GitHub Pages에서 서비스하는 한국어 연습시험입니다. `docs/` 아래 파일을 직접 수정하면 됩니다. 빌드나 패키지 설치가 필요 없는 HTML, CSS, ES 모듈로 구성되어 있습니다. 별도로 운영하는 ChatGPT 사이트와는 소스 및 기록이 동기화되지 않습니다.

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
| 문제·정답·해설·개념 원문 | [data.js](docs/data.js)의 `practiceQuestions`, `shortQuestions`, `studyChapters`. 참고 링크는 [references.js](docs/references.js) |
| 추첨, 제출, 점수, 합격 기준 | [model.js](docs/model.js). 단답형 정규화와 동의어 처리는 [data.js](docs/data.js)의 `normalizeAnswer`, `matchesShort` |
| 답안 저장, 탭 간 충돌 처리 | [storage.js](docs/storage.js), [app.js](docs/app.js) |
| 내 기록, 기념 자격증, 인쇄 | [records.js](docs/records.js), [records.css](docs/records.css) |
| 문서 구조, 로고, 교재 표지, 장별 삽화 | [index.html](docs/index.html), [grass.svg](docs/grass.svg), [book.svg](docs/book.svg), [chapter-art.js](docs/chapter-art.js) |

## 기존 동작과 호환성

- 객관식 120문항에서 20개를 중복 없이 뽑고 고정 주관식 6개를 붙입니다. 26문항 중 16개 이상 맞히면 합격입니다. 객관식 정답 인덱스는 0부터 시작합니다.
- 문항 번호와 보기 순서는 저장된 답안과 연결됩니다. 저장된 문항 ID로 현재 문제를 불러와 다시 채점하므로 정답이나 보기 순서를 바꾸면 과거 점수도 달라질 수 있습니다. 변경 시 기존 기록에 미치는 영향을 검토하세요.
- 현재 시험과 최근 30회 제출 기록은 해당 브라우저의 `localStorage`에 저장됩니다. 로그인, 서버 DB, 공용 합격자 명단은 사용하지 않습니다. 정적 파일의 내용은 인터넷에 공개됩니다.
- 사이트가 `/weeding-exam/` 하위에 있으므로 이미지, CSS, JS는 상대 경로를 사용합니다. 페이지 이동은 `#exam`, `#study-1`, `#records` 같은 해시 경로를 사용합니다.

## 검증 및 반영

1. 저장소 루트에서 `node --test`로 [채점](test/model.test.mjs), [저장](test/storage.test.mjs), [화면 구성](test/ui.test.mjs)을 확인합니다.
2. 변경한 화면은 데스크톱과 모바일 너비에서 직접 확인합니다. 답안 입력을 수정했다면 미응답 필터를 켜고 21번에 한글을 입력한 뒤 새로고침해 보세요. 제출 취소, 채점, 오답에서 관련 개념을 읽고 뒤로 가기, 내 기록 열기도 유용한 점검 항목입니다.
3. 저장소에 반영할 때는 요청 범위에 따라 브랜치와 PR 또는 직접 커밋을 사용합니다. 쓰기 권한이 없으면 포크에서 PR을 열거나 변경 사항을 패치로 전달할 수 있습니다. 비밀키나 토큰을 소스에 넣지 마세요.
4. 게시 원본은 `main`의 `/docs`입니다. 변경 사항이 반영되면 [GitHub Actions](https://github.com/PPADAovo/weeding-exam/actions)에서 해당 커밋의 Pages 배포 성공을 확인하고 공개 사이트에서 수정한 동작을 점검합니다.
