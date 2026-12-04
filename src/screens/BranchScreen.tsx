import { adaptive } from "@toss/tds-colors";
import {
  Border,
  ListRow,
  Loader,
  Paragraph,
  ProgressBar,
  TableRow,
  Top,
} from "@toss/tds-mobile";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { logProductSearch } from "../analytics";
import { fetchBranch, fetchPopularProducts, searchProducts } from "../api";
import {
  Disclaimer,
  EmptyResult,
  Notice,
  errorMessage,
} from "../components/Feedback";
import { LoadMore } from "../components/LoadMore";
import { ProductRow } from "../components/Rows";
import { ScreenTop, SectionHeader } from "../components/ScreenTop";
import { SearchBox } from "../components/SearchBox";
import { naverMapSearchUrl, openExternal } from "../openExternal";
import type { ProductSummary } from "../productState";
import { useRecentBranches } from "../recentBranches";
import {
  formatDaisoBranchName,
  formatOpenHours,
  placeLabel,
} from "../shared/format";
import {
  parseProductNumber,
  parseSearchKeyword,
  searchKeywordToParams,
} from "../shared/search";
import type { ProductSearchProgress, SimplifiedBranch } from "../shared/types";

const POPULAR_PRODUCT_LIMIT = 6;

interface PageParam {
  page: number;
  /** 첫 페이지가 대문자로 고쳐 찾은 검색어면 다음 페이지도 그 검색어로 받는다. */
  keyword?: string;
}

function readBranchState(state: unknown): SimplifiedBranch | null {
  const branch = (state as { branch?: SimplifiedBranch } | null)?.branch;
  return branch && typeof branch.code === "string" ? branch : null;
}

/** 재고를 훑는 동안 보이는 진행률. 서버가 스트림으로 알려 준다. */
function SearchProgress({ progress }: { progress: ProductSearchProgress | null }) {
  const percent = progress?.percent ?? 0;
  return (
    <div
      role="progressbar"
      aria-label="재고 확인 진행률"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      style={{ padding: "24px 24px 32px", textAlign: "center" }}
    >
      <Loader size="medium" type="primary" />
      <Paragraph typography="t6" style={{ marginTop: 16 }}>
        <Paragraph.Text color={adaptive.grey800} fontWeight="bold">
          이 매장의 재고를 확인하고 있어요
        </Paragraph.Text>
      </Paragraph>
      <Paragraph typography="t6" style={{ marginTop: 4, marginBottom: 16 }}>
        <Paragraph.Text color={adaptive.grey600}>
          {progress
            ? `상품 ${progress.scanned}개 중 ${progress.found}개를 찾았어요`
            : "잠시만 기다려 주세요"}
        </Paragraph.Text>
      </Paragraph>
      <ProgressBar
        size="normal"
        progress={Math.max(percent, 5) / 100}
        animate
      />
    </div>
  );
}

/**
 * 매장 화면: 매장 정보와 매장 안 상품 검색. 결과는 이 매장에 재고가 있는 상품만,
 * 층·구역 위치와 함께 보인다. 검색어는 `?q=` 에 두어 상품 화면에서 돌아와도
 * 그대로 남는다.
 */
export function BranchScreen() {
  const { code = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const keyword = parseSearchKeyword(params);
  const [input, setInput] = useState(keyword);
  const [progress, setProgress] = useState<ProductSearchProgress | null>(null);
  const { addRecentBranch } = useRecentBranches();

  const initialBranch = readBranchState(location.state);
  const branchQuery = useQuery({
    queryKey: ["branch", code],
    queryFn: ({ signal }) => fetchBranch(code, signal),
    initialData: initialBranch?.code === code ? initialBranch : undefined,
    staleTime: 60 * 60 * 1000,
  });
  const branch = branchQuery.data;

  useEffect(() => {
    if (branch) addRecentBranch(branch);
  }, [branch, addRecentBranch]);

  useEffect(() => {
    setInput(keyword);
  }, [keyword]);

  const products = useInfiniteQuery({
    queryKey: ["products", code, keyword],
    enabled: keyword.length > 0,
    initialPageParam: { page: 1 } as PageParam,
    queryFn: async ({ pageParam, signal }) => {
      setProgress(null);
      try {
        return await searchProducts(
          code,
          pageParam.keyword ?? keyword,
          pageParam.page,
          { onProgress: setProgress, signal },
        );
      } finally {
        setProgress(null);
      }
    },
    getNextPageParam: (lastPage, pages) =>
      lastPage.hasMore
        ? { page: lastPage.nextPage, keyword: pages[0]?.relaxed?.keyword }
        : undefined,
    staleTime: 5 * 60 * 1000,
  });

  const popular = useQuery({
    queryKey: ["popular", "products", code, POPULAR_PRODUCT_LIMIT],
    queryFn: ({ signal }) =>
      fetchPopularProducts(code, POPULAR_PRODUCT_LIMIT, signal),
    enabled: keyword.length === 0,
    staleTime: 10 * 60 * 1000,
  });

  const items = products.data?.pages.flatMap((page) => page.products) ?? [];
  const relaxed = products.data?.pages[0]?.relaxed ?? null;
  const franchise = branch?.directlyOperated === false;

  function openProduct(product: ProductSummary) {
    navigate(
      `/branch/${encodeURIComponent(code)}/product/${encodeURIComponent(product.id)}`,
      { state: { product } },
    );
  }

  function onSubmit(value: string) {
    // 7자리 상품 번호를 넣으면 검색하지 않고 바로 상품 화면으로 간다.
    const productNumber = parseProductNumber(value);
    logProductSearch({
      branchCode: code,
      kind: productNumber ? "product_number" : "keyword",
    });
    if (productNumber) {
      navigate(`/branch/${encodeURIComponent(code)}/product/${productNumber}`);
      return;
    }
    setParams(searchKeywordToParams(value));
  }

  if (branchQuery.isError && !branch) {
    return (
      <main>
        <EmptyResult
          icon="icon-warning-circle-mono"
          title="매장 정보를 불러오지 못했어요"
          description={errorMessage(branchQuery.error)}
          retry={() => branchQuery.refetch()}
        />
      </main>
    );
  }

  const branchName = branch ? formatDaisoBranchName(branch.name) : "매장";
  const openHours = branch
    ? formatOpenHours(branch.openTime, branch.closeTime)
    : null;

  return (
    <main>
      <ScreenTop
        title={branchName}
        subtitleTop={
          franchise ? (
            <Top.SubtitleBadges
              badges={[{ text: "가맹점", color: "elephant", variant: "weak" }]}
            />
          ) : undefined
        }
        subtitle={branch ? branch.address : "매장 정보를 불러오고 있어요"}
      />

      {openHours ? (
        <TableRow
          align="space-between"
          left="영업시간"
          right={openHours}
        />
      ) : null}
      {branch ? (
        // 외부(지도 앱·브라우저)로 나가는 이동이라 버튼보다 꺾쇠가 있는 목록 줄이
        // 맞고, 줄 전체가 눌려 터치 영역도 넉넉하다.
        <ListRow
          role="link"
          onClick={() => openExternal(naverMapSearchUrl(branchName))}
          withArrow
          left={
            <ListRow.AssetIcon
              name="icon-map-mono"
              shape="squircle"
              size="small"
              variant="fill"
              color={adaptive.grey600}
            />
          }
          contents={<ListRow.Texts type="1RowTypeA" top="네이버 지도에서 보기" />}
        />
      ) : null}

      {franchise ? (
        <Notice>
          가맹점은 다이소몰에 재고를 거의 공개하지 않아서 상품이 안 나올 수
          있어요. 가까운 직영점에서 찾아보세요.
        </Notice>
      ) : null}

      <Border variant="height16" />
      <SectionHeader title="상품 찾기" />
      <SearchBox
        placeholder="상품 이름이나 품번 7자리"
        label="상품 검색어"
        value={input}
        onChange={setInput}
        onSubmit={onSubmit}
        sticky
        // 재고 스트림이 도는 동안(첫 페이지·더 보기 모두) 입력을 막는다.
        disabled={products.isFetching}
      />

      {keyword.length === 0 ? (
        popular.data && popular.data.items.length > 0 ? (
          <section aria-label="많이 찾는 상품">
            <SectionHeader
              title={
                popular.data.scope === "branch"
                  ? "이 매장에서 많이 찾는 상품"
                  : "요즘 많이 찾는 상품"
              }
            />
            {popular.data.items.map((item) => (
              <ProductRow
                key={item.id}
                name={item.name}
                price={item.price}
                image={item.image}
                onClick={() => openProduct(item)}
              />
            ))}
          </section>
        ) : (
          <Notice>
            찾는 상품을 검색하면 이 매장의 재고와 진열 위치(층·구역)를
            알려드려요.
          </Notice>
        )
      ) : (
        <section aria-label="상품 검색 결과">
          <SectionHeader title="재고가 있는 상품" />
          {relaxed ? (
            <Notice>
              ‘{keyword}’ 대신 ‘{relaxed.keyword}’(으)로 찾았어요.
            </Notice>
          ) : null}
          {products.isPending ? (
            <SearchProgress progress={progress} />
          ) : products.isError ? (
            <EmptyResult
              icon="icon-warning-circle-mono"
              title="상품을 불러오지 못했어요"
              description={errorMessage(products.error)}
              retry={() => products.refetch()}
            />
          ) : items.length === 0 ? (
            <EmptyResult
              title="이 매장에 재고가 있는 상품이 없어요"
              description={
                franchise
                  ? "가맹점은 재고를 공개하지 않는 경우가 많아요."
                  : "다른 이름으로 검색하거나 가까운 다른 매장을 찾아보세요."
              }
            />
          ) : (
            <>
              {items.map((product) => (
                <ProductRow
                  key={product.id}
                  name={product.name}
                  price={product.price}
                  image={product.image}
                  place={placeLabel(product.stairNo, product.zoneNo)}
                  stock={product.stock}
                  onClick={() => openProduct(product)}
                />
              ))}
              {products.isFetchingNextPage ? (
                <SearchProgress progress={progress} />
              ) : (
                <LoadMore
                  hasMore={products.hasNextPage}
                  loading={false}
                  onLoadMore={() => products.fetchNextPage()}
                />
              )}
            </>
          )}
        </section>
      )}

      <Disclaimer />
    </main>
  );
}
