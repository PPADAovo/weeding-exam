# 제초 5급 연습시험

[연습시험 열기](https://ppadaovo.github.io/weeding-exam/) · [수정할 소스](docs/) · [AI 모델과 개발자를 위한 작업 안내](AGENTS.md)

이 저장소의 `docs/`에는 공개 학습 자료와 로그인 전후의 화면을 구성하는 HTML, CSS, JavaScript가 있습니다. Google 로그인과 시험 출제, 저장, 채점은 기존 시험 서버가 맡습니다. `main` 브랜치의 `docs/` 변경 사항은 GitHub Pages에 자동으로 배포됩니다.

다른 모델에 수정을 맡길 때는 다음 문장에서 마지막 줄만 바꿔 전달하세요.

> https://github.com/PPADAovo/weeding-exam 저장소의 AGENTS.md를 먼저 읽어 주세요.
> docs/에서 해당 기능을 수정하고 node --test와 브라우저로 검증해 주세요. 수정한 파일과 검증 결과를 알려 주세요. 직접 반영할 권한이 없으면 적용 가능한 패치나 PR을 주세요.
>
> 요청 사항을 여기에 적어 주세요.

12장, 45개 단원, 113개 개념을 읽고 연습 문제를 풀어 보는 팬메이드 학습 사이트입니다. 공식 작품 및 국가자격시험과 관련이 없습니다.

## 시험 구성

- 객관식 120문항 중 매번 20문항을 중복 없이 뽑고 주관식 6문항을 함께 풉니다.
- 문항표에서 단원과 미응답 여부로 문제를 찾을 수 있습니다. 작성 중인 문항은 답을 입력해도 바로 사라지지 않습니다.
- 26문항 중 16문항 이상 정답이면 합격입니다. 미응답은 오답으로 처리합니다.
- 채점 후 정답과 해설, 관련 개념을 확인할 수 있습니다. 합격한 회차의 기념 자격증은 내 기록에서 다시 열고 인쇄할 수 있습니다.

## 데이터와 저장

개념 정리는 누구나 볼 수 있습니다. [시험 시작하기](https://weeding-exam-paper-1104.lwh7310.chatgpt.site/room#exam)와 [내 기록](https://weeding-exam-paper-1104.lwh7310.chatgpt.site/room#records)은 기존 시험 서버에서 Google 계정을 확인한 뒤 열립니다. 로그인 시 받은 세션은 시험 서버 전용 HttpOnly 쿠키에 저장됩니다.

현재 답안과 마지막 문항 위치, 이전에 제출한 최대 29회 기록을 계정별로 저장합니다. 과거 비로그인 버전에서 이 브라우저에만 저장한 답안은 계정에 자동으로 합치지 않습니다. 공용 기기에서는 사용을 마친 뒤 로그아웃해 주세요.

## 실행과 관리

빌드 없이 `docs/`를 정적 웹 서버로 제공합니다. GitHub Pages의 게시 원본은 `main` 브랜치의 `/docs`입니다.

```sh
python -m http.server 8742 --bind 127.0.0.1 --directory docs
```

Node.js 22 이상에서 `node --test`로 클라이언트와 모의 통신을 검사합니다. 학습 내용은 `docs/data.js`, 참고 자료는 `docs/references.js`에 있습니다. 로컬 미리보기에서 시험을 누르면 실제 로그인 서버가 열립니다.

## 글꼴

Pretendard와 배달의민족 주아체를 사용합니다. 각 글꼴의 SIL Open Font License는 [Pretendard](docs/fonts/Pretendard-OFL.txt)와 [Jua](docs/fonts/Jua-OFL.txt)에 포함했습니다.
