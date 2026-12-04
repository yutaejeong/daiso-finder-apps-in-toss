/**
 * 검색 조건·검색어 처리. daiso-finder 저장소의 `src/lib/searchParams.ts`,
 * `src/lib/searchQuery.ts` 에서 미니앱이 쓰는 부분만 옮겼다. 쿼리스트링 이름이
 * 웹과 같아서 `intoss://daiso-finder?q=강남` 처럼 웹 주소의 쿼리를 그대로 쓸 수 있다.
 */

export type BranchSearchMode =
  | { type: "keyword"; keyword: string }
  | { type: "location"; lat: number; lng: number };

export const KEYWORD_PARAM = "q";
const LAT_PARAM = "lat";
const LNG_PARAM = "lng";
/** URL 에 담는 좌표 자릿수. 6 자리면 10cm 수준이라 매장 검색에는 충분하다. */
const COORDINATE_DIGITS = 6;

export function parseSearchKeyword(params: URLSearchParams): string {
  return params.get(KEYWORD_PARAM)?.trim() ?? "";
}

export function searchKeywordToParams(keyword: string): URLSearchParams {
  const params = new URLSearchParams();
  const trimmed = keyword.trim();
  if (trimmed) params.set(KEYWORD_PARAM, trimmed);
  return params;
}

export function parseBranchSearchMode(
  params: URLSearchParams,
): BranchSearchMode | null {
  const keyword = parseSearchKeyword(params);
  if (keyword) return { type: "keyword", keyword };

  const lat = Number.parseFloat(params.get(LAT_PARAM) ?? "");
  const lng = Number.parseFloat(params.get(LNG_PARAM) ?? "");
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    return { type: "location", lat, lng };
  }
  return null;
}

export function branchSearchModeToParams(
  mode: BranchSearchMode,
): URLSearchParams {
  if (mode.type === "keyword") return searchKeywordToParams(mode.keyword);
  const params = new URLSearchParams();
  params.set(LAT_PARAM, mode.lat.toFixed(COORDINATE_DIGITS));
  params.set(LNG_PARAM, mode.lng.toFixed(COORDINATE_DIGITS));
  return params;
}

/**
 * 매장 검색 첫 페이지가 비면 서버가 검색어를 고쳐(‘다이소’ 빼기, 띄어쓰기 지우기,
 * 단어 하나만) 다시 찾고, 실제로 찾은 검색어를 응답 헤더로 알려 준다.
 */
export type RelaxStep = "strip_brand" | "join_spaces" | "token";

export interface RelaxedSearch {
  keyword: string;
  step: RelaxStep;
}

export const RELAXED_KEYWORD_HEADER = "x-search-relaxed-keyword";
export const RELAXED_STEP_HEADER = "x-search-relaxed-step";

const RELAX_STEPS: readonly string[] = [
  "strip_brand",
  "join_spaces",
  "token",
] satisfies RelaxStep[];

export function isRelaxStep(value: unknown): value is RelaxStep {
  return typeof value === "string" && RELAX_STEPS.includes(value);
}

/** 다이소 상품 번호는 7자리 숫자다(예: 1047181). `품번 1047181`, `#1047181` 도 받는다. */
const PRODUCT_NUMBER = /^(?:(?:품번|상품\s*번호|no\.?|#)\s*:?\s*)?(\d{7})$/i;

export function parseProductNumber(input: string): string | null {
  const match = input.replace(/\s+/g, " ").trim().match(PRODUCT_NUMBER);
  return match ? match[1] : null;
}

/** 검색어 수집에서 검색이 어디서 왔는지 밝히는 헤더와, 이 미니앱의 값 */
export const SEARCH_SOURCE_HEADER = "x-search-source";
export const SEARCH_SOURCE = "toss";
