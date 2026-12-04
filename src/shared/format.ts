/** 매장 이름 앞에 브랜드를 붙인다. 다이소 API 는 `강남역점` 처럼 내려준다. */
export function formatDaisoBranchName(name: string) {
  return name.startsWith("다이소") ? name : `다이소 ${name}`;
}

export function formatPrice(price: number) {
  return `${price.toLocaleString("ko-KR")}원`;
}

/**
 * 진열 위치. 층이 음수면 지하층이다. 웹 화면(ProductItem)과 같은 표기를 쓴다.
 * 층·구역 정보가 없으면 null.
 */
export function placeLabel(
  stairNo: number | null | undefined,
  zoneNo: number | null | undefined,
): string | null {
  const parts: string[] = [];
  if (typeof stairNo === "number" && stairNo !== 0) {
    parts.push(stairNo < 0 ? `지하${-stairNo}층` : `${stairNo}층`);
  }
  if (typeof zoneNo === "number" && zoneNo > 0) {
    parts.push(`${zoneNo}구역`);
  }
  return parts.length > 0 ? parts.join(" ") : null;
}

export function formatDistance(km: number | null) {
  if (km === null) return null;
  return km < 1 ? `${Math.round(km * 1000)}m` : `${km.toFixed(1)}km`;
}

/** `10:00` ~ `22:00`. 값이 비어 있으면 null. */
export function formatOpenHours(openTime: string, closeTime: string) {
  const open = openTime?.trim();
  const close = closeTime?.trim();
  if (!open || !close) return null;
  return `${open} – ${close}`;
}
