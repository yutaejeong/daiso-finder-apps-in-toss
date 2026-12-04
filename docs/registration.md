# 앱인토스(토스 앱 미니앱) 출시

다이소 파인더를 토스 앱 안의 미니앱으로 출시하기 위한 구조, 콘솔 등록 절차, 출시
체크리스트 대응을 정리한다. 서버 쪽(CORS) 설명은 daiso-finder 저장소의
`docs/apps-in-toss.md` 에 있다. 내용은 2026-12-04 기준 [앱인토스 개발자센터](https://developers-apps-in-toss.toss.im/)
문서(SDK `@apps-in-toss/web-framework` 3.12.1)를 따랐다. 정책은 자주 바뀌므로
검토 요청 전에 아래 "공식 문서" 링크를 다시 확인한다.

## 구조

```
토스 앱 ── WebView ── https://daiso-finder.apps.tossmini.com   ← 이 저장소의 정적 번들(.ait)
                          │  fetch (CORS, x-search-source: toss)
                          ▼
                     https://www.daiso-finder.kr/api/...        ← daiso-finder 저장소의 Next.js 서버(Vercel)
                          │
                          ▼
                       다이소몰 API
```

- **이 저장소**: Vite + React SPA, 화면은 토스 디자인 시스템(TDS,
  `@toss/tds-mobile` + `@toss/tds-mobile-ait`)으로 그린다. 화면은 홈(매장 검색·내
  주변·최근·인기) → 매장(상품 검색, 재고·층·구역) → 상품(재고, 근처 재고 매장) 세
  개이고, 경로는 웹과 같다(`/`, `/branch/:code`, `/branch/:code/product/:id`).
- **서버**: daiso-finder 저장소의 `src/middleware.ts` 가 미니앱 출처에만 공개 API 의
  CORS 를 연다(`src/lib/appsInToss.ts`). 그 밖의 출처는 지금처럼 막혀 있다.
- **API 계약**: 응답 타입과 검색어 처리 규칙은 웹 저장소에서 `src/shared/` 로 옮겨
  두었다. API 응답 모양이 바뀌면 여기도 함께 고친다.

### 왜 Next 앱을 그대로 올리지 않나

비게임 출시 가이드의 "보안 및 안정성" 항목 때문이다.

- **SSR 금지** — CSR 또는 SSG 만 된다. 지금 사이트는 ISR·API 라우트·미들웨어를 쓴다.
- **토스 도메인 밖 렌더링 금지** — 사이트를 WebView/iframe 으로 감싸거나
  `location.replace` 로 넘기는 방식은 반려된다. 번들이 `*.tossmini.com` 에서 직접
  그려야 한다.
- **iframe 금지**(지도·유튜브 예외), **HTTPS 만 허용**.

그래서 정적 번들을 따로 만들고 데이터는 배포된 API 로 받는다. 별도 서버는 필요 없다
(자주 묻는 질문 "서버 사용이 꼭 필요한가요?").

## 공식 문서

| 주제 | 문서 |
| --- | --- |
| 기존 웹 프로젝트에 SDK 연동 | https://developers-apps-in-toss.toss.im/ai-vibe-coding/tutorials/webview.md |
| SDK 3.x (설정 파일·CORS 출처) | https://developers-apps-in-toss.toss.im/documentation/integration/sdk-3.x.md |
| WebView 속성·핀치 줌 | https://developers-apps-in-toss.toss.im/documentation/integration/props.md |
| 네비게이션 바 | https://developers-apps-in-toss.toss.im/documentation/common/navigationbar.md |
| 위치(Device.getLocation) | https://developers-apps-in-toss.toss.im/documentation/sdk/domains-api/device/device.getlocation.md |
| 비게임 출시 가이드(체크리스트) | https://developers-apps-in-toss.toss.im/checklist/app-nongame.md |
| 서비스 오픈 정책 | https://developers-apps-in-toss.toss.im/guide/undefined.md |
| 미니앱 등록(콘솔 입력 항목) | https://developers-apps-in-toss.toss.im/guide/operation/console-workspace.md |
| 미니앱 테스트(QR·`ait deploy`) | https://developers-apps-in-toss.toss.im/guide/operation/toss.md |
| 주요 기능 등록 | https://developers-apps-in-toss.toss.im/guide/operation/function.md |
| 사업자 등록 | https://developers-apps-in-toss.toss.im/guide/operation/register-business.md |
| 자주 묻는 질문 | https://developers-apps-in-toss.toss.im/guide/faq.md |
| TDS Mobile(컴포넌트) | https://tossmini-docs.toss.im/tds-mobile/start/ (LLM용 목록: `/tds-mobile/llms.txt`) |

문서 전체 목록은 https://developers-apps-in-toss.toss.im/llms.txt 에 있다.

## 등록 절차

1. **콘솔 가입** — https://apps-in-toss.toss.im/ . 토스 비즈니스 회원 기반이고
   만 19세 이상, 본인 명의 토스 앱 로그인이 필요하다.
2. **워크스페이스 만들기** — 사업자당 1개. "제작자 이름"(10자 이내, 한글·영문·숫자)은
   미니앱 상세에 붙는다. 다른 회사 브랜드를 쓰거나 헷갈리게 하는 이름은 쓸 수 없다.
3. **앱 등록** — 앱 메뉴 → +등록하기. 앱 유형은 **비게임**.
   - **appName: `daiso-finder`** — 한 번 정하면 바꿀 수 없다. 이 값이
     `apps-in-toss.config.ts` 의 `appName` 과 다르면 번들이 업로드되지 않는다. 다른
     값으로 등록했다면 설정 파일과 웹 서버의 환경변수 `APPS_IN_TOSS_APP_NAME` 을 함께
     바꾼다(아래 "서버 설정").
4. **서버 먼저 배포** — daiso-finder 저장소의 CORS 변경이 운영(Vercel)에 나가 있어야
   QR 테스트에서 API 가 열린다. 확인:
   ```bash
   curl -si -X OPTIONS \
     -H "Origin: https://daiso-finder.private-apps.tossmini.com" \
     -H "Access-Control-Request-Method: GET" \
     -H "Access-Control-Request-Headers: x-search-source" \
     "https://www.daiso-finder.kr/api/branches/search" | grep -i access-control
   ```
5. **번들 빌드** — `pnpm install && pnpm build`. 저장소 루트에 `daiso-finder.ait` 가
   생긴다(압축 해제 100MB 이하, 지금 약 470KB — 대부분 TDS).
6. **업로드** — 콘솔 "앱 출시"에서 `.ait` 를 올리거나, 콘솔 "키" 메뉴에서 API 키를
   받아 `AIT_API_KEY=… pnpm deploy`.
7. **토스앱 테스트(필수)** — 업로드한 번들의 QR 코드를 워크스페이스 멤버의 토스 앱으로
   스캔한다. **테스트를 한 번 이상 마쳐야 검토를 요청할 수 있다.** 아래 "QR 테스트에서
   꼭 볼 것"을 확인한다.
8. **앱 정보 입력** — 아래 "콘솔 입력 초안".
9. **검토 요청** — 영업일 3~7일. 결과는 콘솔과 메일로 온다.
10. **출시** — 검토가 끝나면 버전 내역의 [출시하기].

사업자 등록은 **필요 없다**. 토스 로그인·인앱 결제·토스페이·프로모션·광고 수익화를
쓰지 않기 때문이다(사업자 등록 문서).

## 콘솔 입력 초안

검토 요청 전에 문구를 다듬어서 쓴다.

| 항목 | 초안 | 규칙 |
| --- | --- | --- |
| 앱 이름(국문) | 다이소 파인더 | 아래 "확인이 필요한 점" 1번 참고 |
| 앱 이름(영문) | Daiso Finder | 15자 이내, 명사형 |
| 부제 | 다이소 매장별 상품 재고와 진열 위치 찾기 | 짧게, 느낌표 금지 |
| 상세 설명 | 아래 | '접속 → 행동 → 결과' 흐름으로 |
| 카테고리 | 쇼핑 또는 생활 계열 중 가까운 항목 | 검토 때 바뀔 수 있다 |
| 고객문의 이메일 | 웹 저장소 `src/lib/site.ts` 의 `CONTACT_EMAIL` | |
| 앱 로고 | `assets/app-logo-600.png` | 600×600 PNG, 둥근 모서리·투명 배경 금지 |
| 스크린샷(선택) | `assets/screenshots/*.png` | 세로 636×1048 3장 이상 |

상세 설명 초안:

> 다이소 파인더를 열면 매장 이름이나 동네로 다이소 매장을 검색하거나, 위치 버튼을
> 눌러 내 주변 매장을 바로 찾을 수 있어요. 매장을 고른 뒤 찾는 상품 이름(예:
> 보조배터리)이나 상품 번호 7자리를 입력하면, 그 매장에 재고가 있는 상품만 가격·재고
> 수량·진열 위치(예: 지하1층 17구역)와 함께 보여 줘요. 상품을 누르면 그 매장의 재고와
> 진열 위치, 근처에서 같은 상품의 재고가 있는 매장과 거리를 확인할 수 있어요. 최근에 본
> 매장은 첫 화면에 남아 다시 찾기 쉬워요.

**주요 기능**(선택, 최대 3개, 국문 10자·영문 15자 이내, `intoss://` 주소):

| 국문 | 영문 | 주소 |
| --- | --- | --- |
| 다이소 매장 찾기 | Find stores | `intoss://daiso-finder` |
| 강남역점 재고 찾기 | Gangnam stock | `intoss://daiso-finder/branch/11199` |

두 번째는 예시다. 인기 매장 코드로 바꾸거나 빼도 된다. 주요 기능 주소에 정상
접속되지 않으면 반려되므로 등록 전에 QR 테스트 스킴(`intoss-private://appsintoss/branch/11199?_deploymentId=…`)
으로 열어 본다.

로고 PNG 는 `assets/app-logo.svg` 를 600×600 으로 렌더한 것이다. 웹 아이콘
(웹 저장소 `public/ms-icon-310x310.png`)의 돋보기를 같은 좌표로 다시 그렸다.
스크린샷은 `pnpm dev` 화면을 318×524 @2x 로 찍었다(`pnpm preview` 는 API 가 CORS 에 막힌다).

## 출시 가이드 대응

비게임 출시 가이드 항목 중 이 미니앱에 해당하는 것과, 어떻게 지켰는지.

| 가이드 | 대응 |
| --- | --- |
| SSR 금지(CSR/SSG 만) | Vite 정적 SPA |
| 토스 도메인 밖 렌더링·iframe 금지 | 화면은 모두 번들 안에서 그린다. iframe 없음 |
| API 는 HTTPS 만 | `https://www.daiso-finder.kr` (apex 는 www 로 307 이라 www 를 직접 부른다) |
| `eval` 등 외부 코드 실행 금지 | 없음(빌드 결과물에서 확인) |
| 토스 네비게이션 바 사용, 자체 뒤로가기와 동시 노출 금지 | 화면에 로고 머리글·뒤로가기 버튼을 두지 않는다. `withBackButton: true` |
| 내비게이션 바에 자체 로고 추가 금지 | 앱 이름·로고는 콘솔 값으로 바가 그린다 |
| 핀치 확대·축소 비활성화 | `index.html` viewport `maximum-scale=1, user-scalable=no` (웹 사이트는 일부러 허용, 미니앱만 막음) |
| 라이트 모드 | `TDSMobileAITProvider` 가 색상 설정을 라이트로 고정, `color-scheme: light` |
| 토스 UI 일관성 | 화면 요소는 모두 TDS 컴포넌트(Top, SearchField, ListRow, ListHeader, Button, Badge, Result, ProgressBar, BottomInfo 등) |
| 권한은 사용자 동의 먼저, 거부해도 나머지 기능 동작 | 위치는 "내 주변" 버튼을 누를 때만 `Device.getLocation` 으로 묻는다. 거부하면 안내 문구만 띄우고 이름 검색은 그대로 |
| 진입 직후 바텀시트 금지 | 없음 |
| 자사 앱 설치·자사 사이트 이동 유도 금지 | PWA 설치 안내·공유 버튼·웹 사이트 링크를 넣지 않았다 |
| 외부 링크는 서비스에 꼭 필요한 것만 | "네이버 지도에서 보기"(네이버 지도 검색)만. `Device.openURL` 로 기기 브라우저·앱에 넘긴다(정책 2-2 "단순 정보 확인을 위한 타사 웹사이트 이동") |
| SDK·API 과다 호출, 무제한 재시도 금지 | React Query `retry: 1`, 포커스 재조회 끔, 무한 스크롤은 목록 끝이 보일 때 한 페이지씩 |
| 2초 이상 반응 지연 금지 | 상품 검색은 로더와 진행률 막대(스트림)로 즉시 반응을 보인다 |
| 사용자 식별키·로그인 | 쓰지 않는다(로그인 없는 조회 서비스) |

## QR 테스트에서 꼭 볼 것

로컬 브라우저(devtools)로는 확인할 수 없는 것들이다.

- [ ] 첫 화면에서 토스 뒤로가기·안드로이드 백버튼을 누르면 미니앱이 닫힌다.
- [ ] 매장 → 상품으로 들어간 뒤 뒤로가기가 한 단계씩 돌아가고, 검색 결과와 스크롤이 남는다.
- [ ] 아이폰에서 화면 왼쪽 가장자리를 밀면(스와이프 백) 한 단계씩 돌아간다. 화면은 한 WebView
      안의 SPA 라 새 네이티브 화면을 띄우지 않는다. 대신 WebView 속성
      `allowsBackForwardNavigationGestures`(기본 true)와 `Screen.setIosSwipeBack` 으로
      iOS 제스처가 켜져 있다. 자사 화면을 `Device.openURL` 로 새 창에 띄우는 건 "토스 도메인
      밖 렌더링 금지"에 걸린다.
- [ ] **하위 경로 딥링크**: 콘솔이 주는 테스트 링크
      `intoss-private://daiso-finder?_deploymentId=…&host=appsInTossHost` 의 `daiso-finder`
      뒤에 `/branch/11199` 를 붙여 열어도 매장 화면이 뜬다. 문서는 라우터 경로를 그대로 쓰라고만 하고, 정적 호스팅이
      하위 경로에서 `index.html` 을 주는지는 적혀 있지 않다. 흰 화면이 뜨면
      `createBrowserRouter` 를 `createHashRouter` 로 바꾸는 쪽을 검토한다.
- [ ] "내 주변 매장" → 권한 동의 창 → 허용/거부 두 경우 모두 앱이 계속 동작한다.
- [ ] "네이버 지도에서 보기" 가 토스 밖(브라우저·지도 앱)으로 열린다.
- [ ] 네트워크 탭에서 API 요청이 CORS 로 막히지 않는다(웹 디버그 툴즈, 테스트 문서 참고).
- [ ] 아이폰 하단 홈 인디케이터에 마지막 카드가 가리지 않는다.

## 확인이 필요한 점

1. **앱 이름의 "다이소" 상표.** 콘솔은 제작자 이름에서 "다른 회사 브랜드를 도용하거나
   헷갈리게 하는 이름"을 막고, 로고·썸네일에도 "다른 앱과 헷갈리지 않고 저작권 문제가
   없어야" 한다고 적는다. 앱 이름에 대해서는 명시가 없지만, 아성다이소의 공식 앱으로
   오인될 수 있다는 이유로 반려될 가능성이 있다. 앱 화면 첫 화면 하단에는 웹과 같은
   비공식 고지를 넣었다. 반려되면 브랜드 단어를 줄인 이름(예: "재고 위치 찾기")을
   대안으로 준비해 두는 게 좋다. 로고는 웹 아이콘의 돋보기 그대로라 다이소 로고는 들어
   있지 않지만, 바탕이 빨간색이라 검토에서 언급될 수 있다. 화면 안의 강조색은 TDS
   기본(토스 블루)을 그대로 쓴다. 브랜드색을 쓰려면 `TDSMobileAITProvider` 에
   `brandPrimaryColor` 를 넘기면 된다.
2. **이용 연령**: 지금 앱인토스는 만 19세 이상에게만 열려 있다(콘솔 안내).
3. **분석·오류 수집**: 미니앱에는 GA4·Sentry 를 넣지 않았다. 토스 콘솔 대시보드가 기본
   지표를 준다. 필요하면 SDK `Analytics` 나 공식 문서의 Sentry 연동 가이드를 따른다.
4. **조회 수집**: 미니앱은 `/api/views` 조회 비콘을 보내지 않는다(서버가 다른 출처
   비콘을 버린다). 그래서 인기 매장·상품 순위는 지금처럼 웹 조회로만 만들어진다.
   검색어는 `x-search-source: toss` 로 시트에 `toss` 유입 경로로 남는다(웹 저장소
   `docs/search-logs.md`).
5. **번들 크기**: TDS 는 미리 묶인 단일 파일이라 트리 셰이킹이 거의 되지 않아 JS 가
   약 1.4MB(gzip 450KB)다. 토스 CDN 에서 내려받으므로 출시에는 문제가 없지만, 첫 진입이
   느리면 화면별 `lazy()` 분할보다 TDS 버전 업데이트를 먼저 확인한다.
6. **QR 테스트의 앱 로고**: 앱을 만들 때 콘솔이 자동으로 만든 보라색 픽셀 아이콘이 등록돼
   있고, 우리 로고(`assets/app-logo-600.png`)는 앱 정보 초안에만 들어 있다. 그래서 첫 검토를
   요청하기 전까지 토스 앱 내비게이션 바에는 자동 아이콘이 보인다. 첫 승인 전에는 로고만 따로
   바꿀 수 없다(콘솔 MCP `miniapp_update_icon` 도 최초 등록 전에는 거부된다).
7. **다크 모드**: 비게임 출시 체크리스트("미니앱 테마는 라이트 모드로 구현돼 있어요")와
   FAQ 가 현재 미니앱은 라이트 모드만 지원한다고 해서 라이트로 고정한다. 화면 색은 모두
   `@toss/tds-colors` 의 `adaptive.*` 토큰이라, 토스가 다크 모드를 열면
   `TDSMobileAITProvider` 의 라이트 고정만 풀면 된다.

## 개발

```bash
pnpm install
pnpm dev          # http://localhost:5173 — 오른쪽 아래 AIT 버튼이 devtools(SDK 모킹)
pnpm typecheck
pnpm build        # tsc → vite build → ait build (daiso-finder.ait)
pnpm preview      # 빌드 결과를 브라우저로(API 는 배포 사이트를 직접 부르므로 CORS 에 막힌다)
pnpm deploy       # 콘솔에 업로드(AIT_API_KEY 또는 ait token add)
```

- 개발 서버는 `/api` 를 배포 사이트로 프록시한다. 다른 서버를 보려면
  `VITE_API_BASE_URL=https://… pnpm dev`(빌드도 같은 변수를 읽는다). 로컬 Next 서버라면
  `VITE_API_BASE_URL=http://localhost:3000 pnpm dev`.
- 토스 앱 밖(브라우저)에서는 `TDSMobileAITProvider` 가 안전 영역 값을 못 읽었다는
  오류를 콘솔에 한 번 찍는다. 토스 앱 안에서는 나오지 않는다.

## 서버 설정

웹 저장소(daiso-finder) 배포 환경변수다.

| 환경변수 | 설명 |
| --- | --- |
| `APPS_IN_TOSS_APP_NAME` | 콘솔에 등록한 appName. 쉼표로 여러 개(예: `daiso-finder,daiso-finder-dev`). 비우면 `daiso-finder`. |

허용 출처는 appName 마다 공식 문서의 네 가지다.

- `https://<appName>.apps.tossmini.com` — 실제 서비스(SDK 3.1.0+)
- `https://<appName>.private-apps.tossmini.com` — 콘솔 QR 테스트(SDK 3.1.0+)
- `https://<appName>.web.tossmini.com`, `https://<appName>.private-web.tossmini.com` — SDK 3.0.x 번들

CORS 가 열리는 경로는 미니앱이 부르는 것뿐이다: `/api/branches/search`,
`/api/branches/{code}`, `/api/products`, `/api/products/{id}`,
`/api/popular/{branches,products}`. 새 API 를 부르게 되면 웹 저장소의
`src/lib/appsInToss.ts` 의 경로 목록부터 넓힌다.
