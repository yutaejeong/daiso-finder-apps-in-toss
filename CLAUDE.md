# CLAUDE.md

다이소 파인더의 앱인토스(토스 앱 미니앱) 정적 번들. 개요는 README.md, 출시 절차와
체크리스트 대응은 docs/registration.md.

## Commands

- `pnpm dev` — vite 개발 서버(AIT devtools 가 SDK 를 모킹, `/api` 는 배포 사이트로 프록시)
- `pnpm typecheck`
- `pnpm build` — `tsc` → `vite build` → `ait build` (`daiso-finder.ait`)
- 패키지 매니저는 pnpm. Node 22.

## Rules

- **UI 는 TDS(`@toss/tds-mobile`)로만.** 색은 `@toss/tds-colors` 의 `adaptive.*`, 글자는
  `Paragraph`/`ListRow.Texts` 의 typography(`t1`…`t7`). 다른 UI 라이브러리나 손으로 짠
  버튼·입력창을 들이지 않는다. 컴포넌트 문서: https://tossmini-docs.toss.im/tds-mobile/llms.txt
  (`.../components/<name>/llm.txt`). 문서 예제는 JSX 가 잘려 있으니 props 는
  `node_modules/@toss/tds-mobile/dist/esm/index.d.ts` 에서 확인한다.
- `TDSMobileAITProvider` 가 최상위에 있어야 한다(App.tsx). 라이트 모드로 고정된다.
- TDS 아이콘은 이름(`icon-x-mono` 등)으로 `static.toss.im/icons/svg/<name>.svg` 에서
  불러온다. 없는 이름은 403 이라 빈 칸이 되므로 새 이름은 URL 로 먼저 확인한다.
- `SearchField` 는 Enter 로 폼을 제출하지 않는다. 검색창은 `components/SearchBox.tsx` 를
  쓴다(한글 조합 중 Enter 무시 포함).
- 출시 가이드: 화면에 자체 뒤로가기·로고 머리글을 두지 않는다(토스 네비게이션 바가
  그린다). 핀치 줌 금지(index.html), SSR·iframe·eval 금지, 외부 링크는 `Device.openURL`
  로만, 실패한 요청을 무한 재시도하지 않는다(React Query `retry: 1`).
- `appName` 은 콘솔 등록 후 바꿀 수 없고, 웹 서버의 CORS 허용 출처와 같아야 한다.
- `src/shared/` 는 웹 저장소(daiso-finder)의 API 타입·검색어 처리 사본이다. 서버
  응답이 바뀌면 같이 고친다. 패키지를 import 하지 않는 순수 모듈로 둔다.
- 경로(`/`, `/branch/:code`, `/branch/:code/product/:id`)와 쿼리스트링(`q`, `lat`,
  `lng`)은 웹과 같다. 콘솔 "주요 기능" 딥링크가 이 경로를 쓴다.
