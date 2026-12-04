/**
 * 다이소 파인더 공개 API(https://www.daiso-finder.kr/api) 의 응답 모양.
 * 원본은 daiso-finder 저장소의 `src/app/api/{branches,products}/types.ts`,
 * `src/lib/popular.ts` 이고, 이 미니앱은 그중 화면에 쓰는 필드만 옮겨 둔다.
 * API 응답 모양이 바뀌면 여기도 함께 바꾼다.
 */

export type SimplifiedBranch = {
  code: string;
  name: string;
  lat: number;
  lng: number;
  address: string;
  openTime: string;
  closeTime: string;
  /**
   * 다이소 직영점인지. 가맹·입점 매장은 재고를 거의 공개하지 않아 상품 검색이
   * 대부분 0건이다. 이 필드가 생기기 전에 저장한 최근 매장에는 없을 수 있으니
   * `undefined` 는 "모름" 으로 다룬다.
   */
  directlyOperated?: boolean;
};

export interface SimplifiedProduct {
  id: string;
  name: string;
  price: number;
  image: string | null;
  stock: number;
  stairNo: number;
  zoneNo: number;
}

export interface ProductApiResponse {
  products: SimplifiedProduct[];
  hasMore: boolean;
  nextPage: number;
  /** 원래 검색어가 0건이라 대문자로 고쳐 찾았을 때만 있다. 다음 페이지도 이 검색어로 받는다. */
  relaxed?: { keyword: string; step: "uppercase" };
}

export interface OtherBranchStock {
  code: string;
  name: string;
  address: string;
  stock: number;
  distanceKm: number | null;
}

export interface ProductDetailResponse {
  stock: number;
  stairNo: number | null;
  zoneNo: number | null;
  otherBranches: OtherBranchStock[];
}

export interface ProductSearchProgress {
  /** 지금까지 찾은(이 매장에 재고가 있는) 상품 수 */
  found: number;
  /** 한 페이지에 채우려는 상품 수 */
  target: number;
  /** 0~100 */
  percent: number;
  page: number;
  scanned: number;
}

export type ProductStreamEvent =
  | ({ type: "progress" } & ProductSearchProgress)
  | ({ type: "result" } & ProductApiResponse)
  | { type: "error"; error: string; detail?: string };

export interface PopularBranch {
  code: string;
  name: string;
  address: string;
  views: number;
}

export interface PopularProduct {
  id: string;
  name: string;
  price: number;
  image: string | null;
  views: number;
  /** 눌렀을 때 갈 매장 */
  branchCode: string;
}

export interface PopularList<T> {
  windowDays: number | null;
  updatedAt: string | null;
  items: T[];
}

export interface PopularProductList extends PopularList<PopularProduct> {
  /** `branch`: 이 매장 순위, `overall`: 매장 순위가 없어 전체 순위로 채움 */
  scope: "branch" | "overall";
}
