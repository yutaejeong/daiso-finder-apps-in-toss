import type {
  ProductApiResponse,
  ProductSearchProgress,
  ProductStreamEvent,
} from "./types";

/**
 * `/api/products?stream=1` 클라이언트. daiso-finder 저장소의
 * `src/lib/productSearchStream.ts` 와 같은 프로토콜(NDJSON: progress → result | error)을 읽는다.
 * 매장 재고를 훑는 데 몇 초 걸리므로 그동안 진행률을 보여 줄 수 있다.
 */

const DEFAULT_ERROR_MESSAGE = "상품 검색 중 오류가 발생했어요.";

export class SearchError extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
    this.name = "SearchError";
  }
}

interface FetchOptions {
  baseUrl: string;
  headers?: Record<string, string>;
  onProgress?: (progress: ProductSearchProgress) => void;
  signal?: AbortSignal;
}

function isStreamEvent(value: unknown): value is ProductStreamEvent {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { type?: unknown }).type === "string"
  );
}

export async function fetchProductsWithProgress(
  params: URLSearchParams,
  { baseUrl, headers, onProgress, signal }: FetchOptions,
): Promise<ProductApiResponse> {
  const query = new URLSearchParams(params);
  query.set("stream", "1");

  const response = await fetch(`${baseUrl}/api/products?${query}`, {
    headers: { Accept: "application/x-ndjson", ...headers },
    signal,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new SearchError(
      body?.error || DEFAULT_ERROR_MESSAGE,
      body?.code ?? `http_${response.status}`,
    );
  }

  // 스트림을 못 받는 환경(중간 프록시 등)이면 일반 JSON 으로 온다.
  const contentType = response.headers.get("content-type") ?? "";
  if (!response.body || !contentType.includes("application/x-ndjson")) {
    return response.json();
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let result: ProductApiResponse | null = null;

  const handleLine = (line: string): ProductApiResponse | null => {
    const trimmed = line.trim();
    if (!trimmed) return null;
    let event: unknown;
    try {
      event = JSON.parse(trimmed);
    } catch {
      return null;
    }
    if (!isStreamEvent(event)) return null;

    if (event.type === "progress") {
      const { type: _type, ...progress } = event;
      onProgress?.(progress);
      return null;
    }
    if (event.type === "error") {
      throw new SearchError(event.error || DEFAULT_ERROR_MESSAGE, "stream_error");
    }
    const { type: _type, ...payload } = event;
    return payload;
  };

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline = buffer.indexOf("\n");
      while (newline !== -1) {
        result = handleLine(buffer.slice(0, newline)) ?? result;
        buffer = buffer.slice(newline + 1);
        newline = buffer.indexOf("\n");
      }
    }
    buffer += decoder.decode();
    result = handleLine(buffer) ?? result;
  } finally {
    reader.cancel().catch(() => {});
  }

  if (!result) {
    // 결과 줄 없이 끝났다. 서버 함수가 실행 시간 한도에 걸려 끊긴 경우다.
    throw new SearchError(DEFAULT_ERROR_MESSAGE, "stream_incomplete");
  }
  return result;
}
