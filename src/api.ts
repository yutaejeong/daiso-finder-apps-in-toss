import {
  fetchProductsWithProgress,
} from "./shared/productStream";
import {
  RELAXED_KEYWORD_HEADER,
  RELAXED_STEP_HEADER,
  SEARCH_SOURCE,
  SEARCH_SOURCE_HEADER,
  isRelaxStep,
  type BranchSearchMode,
  type RelaxedSearch,
} from "./shared/search";
import type {
  PopularBranch,
  PopularList,
  PopularProductList,
  ProductApiResponse,
  ProductDetailResponse,
  ProductSearchProgress,
  SimplifiedBranch,
} from "./shared/types";

/**
 * 다이소 파인더 공개 API 클라이언트.
 *
 * 미니앱은 토스가 정한 출처(https://daiso-finder.apps.tossmini.com)에서 열리므로
 * API 는 배포된 사이트(https://www.daiso-finder.kr)로 직접 부른다. 서버는 그
 * 출처에만 CORS 를 연다(daiso-finder 저장소 src/middleware.ts). 개발 서버는 vite
 * 프록시를 타도록 같은 출처로 둔다.
 */
export const API_BASE_URL = import.meta.env.DEV ? "" : __API_BASE_URL__;

/** API 오류 본문(`{ error, code, ... }`)의 사용자용 문구를 살려서 던진다. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(
      body?.error || "잠시 후 다시 시도해 주세요.",
      response.status,
      body?.code ?? `http_${response.status}`,
    );
  }
  return response;
}

/** 검색어 수집에서 토스 미니앱 검색을 웹·API 호출과 구분하는 표식 */
const SOURCE_HEADERS = { [SEARCH_SOURCE_HEADER]: SEARCH_SOURCE };

export const BRANCH_PAGE_SIZE = 10;

export type BranchQuery = BranchSearchMode;

export interface BranchPage {
  branches: SimplifiedBranch[];
  /** 원래 검색어가 0건이라 고쳐 찾았을 때만 있다. 다음 페이지도 이 검색어로 받는다. */
  relaxed: RelaxedSearch | null;
}

function readRelaxed(response: Response): RelaxedSearch | null {
  const keyword = response.headers.get(RELAXED_KEYWORD_HEADER);
  const step = response.headers.get(RELAXED_STEP_HEADER);
  if (!keyword || !isRelaxStep(step)) return null;
  try {
    return { keyword: decodeURIComponent(keyword), step };
  } catch {
    return null;
  }
}

export async function searchBranches(
  query: BranchQuery,
  page: number,
  signal?: AbortSignal,
): Promise<BranchPage> {
  const params = new URLSearchParams();
  if (query.type === "location") {
    params.set("curLttd", query.lat.toFixed(14));
    params.set("curLitd", query.lng.toFixed(14));
  } else {
    params.set("keyword", query.keyword);
  }
  params.set("currentPage", String(page));
  params.set("pageSize", String(BRANCH_PAGE_SIZE));
  params.set("pageIndex", "0");

  const response = await request(`/api/branches/search?${params}`, {
    headers: SOURCE_HEADERS,
    signal,
  });
  const branches: SimplifiedBranch[] = await response.json();
  return { branches, relaxed: page === 1 ? readRelaxed(response) : null };
}

export async function fetchBranch(
  code: string,
  signal?: AbortSignal,
): Promise<SimplifiedBranch> {
  const response = await request(
    `/api/branches/${encodeURIComponent(code)}`,
    { signal },
  );
  return response.json();
}

export function searchProducts(
  branchCode: string,
  keyword: string,
  page: number,
  options: {
    onProgress?: (progress: ProductSearchProgress) => void;
    signal?: AbortSignal;
  } = {},
): Promise<ProductApiResponse> {
  const params = new URLSearchParams({
    branchCode,
    keyword,
    currentPage: String(page),
  });
  // 매장 재고를 훑는 동안 진행률이 스트림으로 온다.
  return fetchProductsWithProgress(params, {
    ...options,
    baseUrl: API_BASE_URL,
    headers: SOURCE_HEADERS,
  });
}

export async function fetchProductDetail(
  productId: string,
  branchCode: string,
  signal?: AbortSignal,
): Promise<ProductDetailResponse> {
  const params = new URLSearchParams({ branchCode });
  const response = await request(
    `/api/products/${encodeURIComponent(productId)}?${params}`,
    { signal },
  );
  return response.json();
}

export async function fetchPopularBranches(
  limit: number,
  signal?: AbortSignal,
): Promise<PopularList<PopularBranch>> {
  const response = await request(`/api/popular/branches?limit=${limit}`, {
    signal,
  });
  return response.json();
}

export async function fetchPopularProducts(
  branchCode: string,
  limit: number,
  signal?: AbortSignal,
): Promise<PopularProductList> {
  const params = new URLSearchParams({ branchCode, limit: String(limit) });
  const response = await request(`/api/popular/products?${params}`, {
    signal,
  });
  return response.json();
}
