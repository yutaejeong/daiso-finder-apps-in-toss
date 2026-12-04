import { adaptive } from "@toss/tds-colors";
import {
  Border,
  Button,
  ListHeader,
  ListRow,
} from "@toss/tds-mobile";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  BRANCH_PAGE_SIZE,
  type BranchQuery,
  fetchPopularBranches,
  searchBranches,
} from "../api";
import {
  Disclaimer,
  EmptyResult,
  ListLoader,
  Notice,
  errorMessage,
} from "../components/Feedback";
import { LoadMore } from "../components/LoadMore";
import { BranchRow } from "../components/Rows";
import { SearchBox } from "../components/SearchBox";
import { ScreenTop, SectionHeader } from "../components/ScreenTop";
import { getCurrentPosition } from "../location";
import { useRecentBranches } from "../recentBranches";
import { formatDaisoBranchName } from "../shared/format";
import {
  branchSearchModeToParams,
  parseBranchSearchMode,
} from "../shared/search";

const POPULAR_BRANCH_LIMIT = 8;

interface PageParam {
  page: number;
  /** 첫 페이지가 고쳐 찾은 검색어로 나왔으면 다음 페이지도 그 검색어로 받는다. */
  keyword?: string;
}

/**
 * 첫 화면: 매장 이름 검색, 내 주변 매장, 최근 본 매장, 많이 찾는 매장.
 * 검색 조건은 웹과 같은 쿼리스트링(?q= / ?lat=&lng=)에 두어 뒤로가기로
 * 결과가 되살아나고, `intoss://daiso-finder?q=강남` 같은 딥링크로도 열린다.
 */
export function HomeScreen() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const query: BranchQuery | null = parseBranchSearchMode(params);
  const queryKeyword = query?.type === "keyword" ? query.keyword : null;
  const [input, setInput] = useState(queryKeyword ?? "");
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const { recentBranches, removeRecentBranch } = useRecentBranches();

  // 뒤로가기로 검색어가 바뀌면 입력창도 따라간다.
  useEffect(() => {
    if (queryKeyword !== null) setInput(queryKeyword);
  }, [queryKeyword]);

  const result = useInfiniteQuery({
    queryKey: ["branches", query],
    enabled: query !== null,
    initialPageParam: { page: 1 } as PageParam,
    queryFn: ({ pageParam, signal }) => {
      const q: BranchQuery =
        query?.type === "keyword" && pageParam.keyword
          ? { type: "keyword", keyword: pageParam.keyword }
          : (query as BranchQuery);
      return searchBranches(q, pageParam.page, signal);
    },
    getNextPageParam: (lastPage, pages, lastParam) =>
      lastPage.branches.length < BRANCH_PAGE_SIZE
        ? undefined
        : {
            page: lastParam.page + 1,
            keyword: pages[0]?.relaxed?.keyword ?? lastParam.keyword,
          },
  });

  const popular = useQuery({
    queryKey: ["popular", "branches", POPULAR_BRANCH_LIMIT],
    queryFn: ({ signal }) => fetchPopularBranches(POPULAR_BRANCH_LIMIT, signal),
    enabled: query === null,
    staleTime: 10 * 60 * 1000,
  });

  const branches = result.data?.pages.flatMap((page) => page.branches) ?? [];
  const relaxed = result.data?.pages[0]?.relaxed ?? null;
  const searching = result.isFetching && !result.isFetchingNextPage;

  function openBranch(code: string, state?: unknown) {
    navigate(`/branch/${encodeURIComponent(code)}`, { state });
  }

  function onSubmit(keyword: string) {
    setLocationError(null);
    setParams(branchSearchModeToParams({ type: "keyword", keyword }));
  }

  async function onLocate() {
    setLocating(true);
    setLocationError(null);
    const position = await getCurrentPosition();
    setLocating(false);
    if (!position.ok) {
      setLocationError(
        position.reason === "denied"
          ? "위치 권한을 허용하면 내 주변 매장을 볼 수 있어요. 지금은 매장 이름으로 찾아보세요."
          : "현재 위치를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.",
      );
      return;
    }
    setInput("");
    setParams(
      branchSearchModeToParams({
        type: "location",
        lat: position.lat,
        lng: position.lng,
      }),
    );
  }

  return (
    <main>
      <ScreenTop
        title="어느 다이소에서 찾을까요?"
        subtitle="매장을 고르면 상품의 재고와 진열 위치를 알려드려요."
      />

      <SearchBox
        placeholder="매장 이름이나 동네"
        label="매장 검색어"
        value={input}
        onChange={setInput}
        onSubmit={onSubmit}
        sticky
        disabled={searching || locating}
      />
      {/* 좌우는 검색창(16px)과 끝선을 맞추고, 아래 구분선과는 띄운다. */}
      <div style={{ padding: "0 16px 24px" }}>
        <Button
          display="block"
          size="large"
          color="dark"
          variant="weak"
          loading={locating}
          disabled={searching}
          onClick={onLocate}
        >
          내 주변 매장 찾기
        </Button>
      </div>

      {locationError ? <Notice>{locationError}</Notice> : null}

      {query === null ? (
        <>
          {recentBranches.length > 0 ? (
            <section aria-label="최근 본 매장">
              <Border variant="height16" />
              <SectionHeader title="최근 본 매장" />
              {recentBranches.map((branch) => (
                <ListRow
                  key={branch.code}
                  role="link"
                  onClick={() => openBranch(branch.code, { branch })}
                  verticalPadding="small"
                  contents={
                    <ListRow.Texts
                      type="1RowTypeA"
                      top={formatDaisoBranchName(branch.name)}
                    />
                  }
                  right={
                    <ListRow.IconButton
                      name="icon-x-mono"
                      color={adaptive.grey500}
                      // 공식 UI/UX 가이드: 토스 아이콘은 24~40px.
                      iconSize={24}
                      aria-label={`${branch.name} 최근 목록에서 지우기`}
                      onClick={(event) => {
                        event.stopPropagation();
                        removeRecentBranch(branch.code);
                      }}
                    />
                  }
                />
              ))}
            </section>
          ) : null}

          {popular.data && popular.data.items.length > 0 ? (
            <section aria-label="요즘 많이 찾는 매장">
              <Border variant="height16" />
              <SectionHeader title="요즘 많이 찾는 매장" />
              {popular.data.items.map((item, index) => (
                <ListRow
                  key={item.code}
                  role="link"
                  onClick={() => openBranch(item.code)}
                  withArrow
                  left={
                    // xsmall·small 은 숫자가 10~11px 이라 읽기 어렵다. medium + 진한 파랑.
                    <ListRow.AssetText
                      shape="squircle"
                      size="medium"
                      color={adaptive.blue700}
                    >
                      {String(index + 1)}
                    </ListRow.AssetText>
                  }
                  contents={
                    <ListRow.Texts
                      type="2RowTypeA"
                      top={formatDaisoBranchName(item.name)}
                      bottom={item.address}
                    />
                  }
                />
              ))}
            </section>
          ) : null}
        </>
      ) : (
        <section aria-label="매장 검색 결과">
          <Border variant="height16" />
          <SectionHeader
            title={query.type === "location" ? "내 주변 매장" : "검색 결과"}
          />
          {relaxed && query.type === "keyword" ? (
            <Notice>
              ‘{query.keyword}’ 대신 ‘{relaxed.keyword}’(으)로 찾았어요.
            </Notice>
          ) : null}
          {result.isPending ? (
            <ListLoader rows={4} />
          ) : result.isError ? (
            <EmptyResult
              icon="icon-warning-circle-mono"
              title="매장을 불러오지 못했어요"
              description={errorMessage(result.error)}
              retry={() => result.refetch()}
            />
          ) : branches.length === 0 ? (
            <EmptyResult
              title="찾는 매장이 없어요"
              description="‘강남역’처럼 매장 이름의 한 부분이나 동네 이름으로 검색해 보세요."
            />
          ) : (
            <>
              {branches.map((branch) => (
                <BranchRow
                  key={branch.code}
                  name={branch.name}
                  address={branch.address}
                  directlyOperated={branch.directlyOperated}
                  onClick={() => openBranch(branch.code, { branch })}
                />
              ))}
              <LoadMore
                hasMore={result.hasNextPage}
                loading={result.isFetchingNextPage}
                onLoadMore={() => result.fetchNextPage()}
              />
            </>
          )}
        </section>
      )}

      <Disclaimer />
    </main>
  );
}
