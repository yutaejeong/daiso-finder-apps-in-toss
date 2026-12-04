# 다이소 파인더 — 앱인토스 미니앱

토스 앱 안에서 열리는 [다이소 파인더](https://www.daiso-finder.kr) 미니앱이다.
다이소 매장을 찾고, 매장 안에서 상품의 재고와 진열 위치(층·구역)를 확인한다.

- 화면: React 18 + [토스 디자인 시스템(TDS Mobile)](https://tossmini-docs.toss.im/tds-mobile/start/)
- 플랫폼: [앱인토스](https://developers-apps-in-toss.toss.im/) WebView, `@apps-in-toss/web-framework` 3.x
- 데이터: 다이소 파인더 웹 서버([`daiso-finder`](https://github.com/yutaejeong/daiso-finder))의 공개 API.
  이 저장소에는 서버가 없다.

```
토스 앱 ── WebView ── https://daiso-finder.apps.tossmini.com   ← 이 저장소의 정적 번들(.ait)
                          │  fetch (CORS, x-search-source: toss)
                          ▼
                     https://www.daiso-finder.kr/api/...        ← daiso-finder (Next.js, Vercel)
```

| 화면 | 경로 | 내용 |
| --- | --- | --- |
| 홈 | `/` (`?q=`, `?lat=&lng=`) | 매장 이름 검색, 내 주변 매장, 최근 본 매장, 많이 찾는 매장 |
| 매장 | `/branch/:code` (`?q=`) | 매장 정보, 상품 검색(재고 있는 상품만, 진열 위치·재고) |
| 상품 | `/branch/:code/product/:id` | 이 매장의 재고·진열 위치, 근처 재고 매장 |

## 시작하기

Node 22, pnpm 10 이상.

```bash
pnpm install
pnpm dev        # http://localhost:5173 (AIT devtools 로 SDK 모킹, /api 는 배포 사이트로 프록시)
pnpm build      # tsc → vite build → ait build → daiso-finder.ait
pnpm deploy     # 콘솔 업로드 (AIT_API_KEY 필요)
```

다른 API 서버를 보려면 `VITE_API_BASE_URL=http://localhost:3000 pnpm dev`.

## 구조

```
apps-in-toss.config.ts   appName, 위치 권한, 네비게이션 바, WebView 옵션
src/
  App.tsx                TDSMobileAITProvider, React Query, 라우터
  api.ts                 공개 API 클라이언트(검색어 수집 표식 x-search-source: toss)
  shared/                웹 저장소에서 옮긴 API 타입·검색어 처리·상품 검색 스트림
  components/            TDS 로 만든 공용 조각(화면 제목, 검색창, 목록 줄, 결과 안내)
  screens/               홈 / 매장 / 상품
  location.ts            Device.getLocation (거부해도 앱은 계속 동작)
  openExternal.ts        Device.openURL (지도 링크만)
assets/                  콘솔에 올릴 로고(600×600)와 스크린샷(636×1048)
docs/registration.md     콘솔 등록 절차, 출시 체크리스트 대응, 콘솔 입력 초안
```

## 웹 서버와 맞춰야 하는 것

- **appName** `daiso-finder`: 서버는 `https://<appName>.apps.tossmini.com` 등 이 이름의 출처에만
  CORS 를 연다(웹 저장소 `src/lib/appsInToss.ts`). 콘솔에 다른 이름으로 등록했다면
  `apps-in-toss.config.ts` 와 서버 환경변수 `APPS_IN_TOSS_APP_NAME` 을 함께 바꾼다.
- **API 경로**: CORS 는 미니앱이 부르는 경로에만 열려 있다. 새 API 를 부르려면 서버의 경로
  목록부터 넓힌다.
- **응답 모양**: `src/shared/types.ts` 는 웹 저장소 API 타입의 사본이다.

등록·검토 절차는 [docs/registration.md](docs/registration.md) 를 본다.

---

다이소 파인더는 아성다이소의 공식 서비스가 아닌 개인 오픈소스 프로젝트다.
