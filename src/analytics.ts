import { Analytics } from "@apps-in-toss/web-framework";

/**
 * 핵심 지표(전환 지표)에 쓰는 이벤트. SDK 가 자동으로 남기는 화면 로그는
 * `/branch/10753/product/1077835::screen` 처럼 경로마다 이름이 달라 콘솔에서 하나로
 * 묶을 수 없어서, 이름이 고정된 이벤트를 따로 남긴다.
 *
 * - product_detail (screen): 상품 화면에서 재고·진열 위치를 받아 보여 줬다 — 대표 전환
 * - product_search (click):  매장 안에서 상품 검색을 제출했다 — 보조 전환
 *
 * 라이브에서만 수집되고(샌드박스·QR 테스트 제외) 콘솔에는 다음 날부터 보인다.
 * 로그 실패가 화면 동작을 막지 않도록 에러는 삼킨다.
 */
function safely(send: () => Promise<void> | undefined) {
  try {
    void send()?.catch(() => {});
  } catch {
    // 미지원 앱 버전·브라우저 개발 환경 등에서는 조용히 넘어간다.
  }
}

export function logProductDetail(params: {
  branchCode: string;
  productId: string;
  stock: number;
  hasPlace: boolean;
}) {
  safely(() =>
    Analytics.screen({
      log_name: "product_detail",
      branch_code: params.branchCode,
      product_id: params.productId,
      in_stock: params.stock > 0,
      has_place: params.hasPlace,
    }),
  );
}

export function logProductSearch(params: {
  branchCode: string;
  kind: "keyword" | "product_number";
}) {
  safely(() =>
    Analytics.click({
      log_name: "product_search",
      branch_code: params.branchCode,
      kind: params.kind,
    }),
  );
}
