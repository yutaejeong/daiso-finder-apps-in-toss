import { Button, ListRow } from "@toss/tds-mobile";
import { useEffect, useRef } from "react";

/**
 * 무한 스크롤. 목록 끝이 화면에 들어오면 다음 페이지를 한 번 부른다.
 * 실패했거나 관찰이 안 되는 환경에서도 이어서 볼 수 있게 버튼을 함께 둔다.
 * 자동 호출은 사용자가 스크롤할 때만 일어나므로 무한 재시도가 되지 않는다.
 */
export function LoadMore({
  hasMore,
  loading,
  onLoadMore,
}: {
  hasMore: boolean;
  loading: boolean;
  onLoadMore: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const callback = useRef(onLoadMore);
  callback.current = onLoadMore;

  useEffect(() => {
    const node = ref.current;
    if (!node || !hasMore || loading) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) callback.current();
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading]);

  if (!hasMore) return null;
  if (loading) return <ListRow.Loader type="bar" />;
  return (
    <div ref={ref} style={{ padding: "8px 24px 16px" }}>
      <Button
        display="block"
        size="medium"
        color="dark"
        variant="weak"
        onClick={onLoadMore}
      >
        더 보기
      </Button>
    </div>
  );
}
