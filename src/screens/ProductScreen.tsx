import { adaptive } from "@toss/tds-colors";
import {
  Border,
  Button,
  ListRow,
  Modal,
  Paragraph,
  TableRow,
} from "@toss/tds-mobile";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { logProductDetail } from "../analytics";
import { fetchBranch, fetchProductDetail } from "../api";
import {
  Disclaimer,
  EmptyResult,
  ListLoader,
  Notice,
  errorMessage,
} from "../components/Feedback";
import { BranchRow } from "../components/Rows";
import { ScreenTop, SectionHeader } from "../components/ScreenTop";
import { readProductState } from "../productState";
import {
  formatDaisoBranchName,
  formatDistance,
  formatPrice,
  placeLabel,
} from "../shared/format";

/**
 * 상품 사진. 화면 너비를 채우되(object-fit: cover) 재고·진열 위치가 첫 화면에서
 * 밀려나지 않도록 3:2 로 자른다. 누르면 모달에서 자르지 않은 원본 비율로 크게 본다.
 */
function ProductImage({ src, name }: { src: string; name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div
        role="button"
        tabIndex={0}
        aria-label="사진 크게 보기"
        onClick={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setOpen(true);
          }
        }}
        style={{
          margin: "8px 24px 0",
          borderRadius: 20,
          overflow: "hidden",
          background: adaptive.grey100,
          cursor: "zoom-in",
        }}
      >
        <img
          src={src}
          alt={name}
          style={{
            display: "block",
            width: "100%",
            aspectRatio: "3 / 2",
            objectFit: "cover",
          }}
        />
      </div>

      <Modal open={open} onOpenChange={setOpen}>
        <Modal.Overlay onClick={() => setOpen(false)} />
        <Modal.Content style={{ padding: 16 }}>
          <img
            src={src}
            alt={name}
            style={{
              display: "block",
              width: "100%",
              maxHeight: "65dvh",
              objectFit: "contain",
              borderRadius: 12,
              background: adaptive.grey100,
            }}
          />
          <div style={{ marginTop: 16 }}>
            <Button
              display="block"
              size="large"
              color="dark"
              variant="weak"
              onClick={() => setOpen(false)}
            >
              닫기
            </Button>
          </div>
        </Modal.Content>
      </Modal>
    </>
  );
}

/** 재고·위치 한 칸. 이 화면에서 가장 중요한 두 값이라 크게 보인다. */
function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        flex: 1,
        padding: "16px",
        borderRadius: 16,
        background: adaptive.grey100,
      }}
    >
      <Paragraph typography="t7">
        <Paragraph.Text color={adaptive.grey700}>{label}</Paragraph.Text>
      </Paragraph>
      <Paragraph typography="t4" style={{ marginTop: 4 }}>
        <Paragraph.Text color={adaptive.grey900} fontWeight="bold">
          {value}
        </Paragraph.Text>
      </Paragraph>
    </div>
  );
}

/**
 * 상품 화면: 고른 매장의 재고·층·구역, 그리고 근처에서 재고가 있는 매장.
 * 공개 API 의 상품 상세에는 이름·가격·사진이 없어서 목록에서 넘겨받는다
 * (src/productState.ts). 딥링크로 바로 열면 상품 번호만 보인다.
 */
export function ProductScreen() {
  const { code = "", id = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const product = readProductState(location.state);
  const summary = product?.id === id ? product : null;

  const branch = useQuery({
    queryKey: ["branch", code],
    queryFn: ({ signal }) => fetchBranch(code, signal),
    staleTime: 60 * 60 * 1000,
  });

  const detail = useQuery({
    queryKey: ["product", id, code],
    queryFn: ({ signal }) => fetchProductDetail(id, code, signal),
    staleTime: 60 * 1000,
  });

  // 재고·진열 위치를 받아 보여 준 순간을 핵심 지표(대표 전환)로 남긴다.
  // 매장·상품 조합마다 한 번만(재조회·리렌더로 중복되지 않게).
  const logged = useRef<string | null>(null);
  useEffect(() => {
    if (!detail.data) return;
    const key = `${code}/${id}`;
    if (logged.current === key) return;
    logged.current = key;
    logProductDetail({
      branchCode: code,
      productId: id,
      stock: detail.data.stock,
      hasPlace: placeLabel(detail.data.stairNo, detail.data.zoneNo) !== null,
    });
  }, [code, id, detail.data]);

  const branchName = branch.data
    ? formatDaisoBranchName(branch.data.name)
    : "이 매장";
  const place = detail.data
    ? placeLabel(detail.data.stairNo, detail.data.zoneNo)
    : null;

  return (
    <main>
      {summary?.image ? (
        <ProductImage src={summary.image} name={summary.name} />
      ) : null}
      <ScreenTop
        title={summary?.name ?? `상품 ${id}`}
        subtitle={
          summary ? `${formatPrice(summary.price)} · 품번 ${id}` : `품번 ${id}`
        }
      />

      {detail.isPending ? (
        <ListLoader rows={2} />
      ) : detail.isError ? (
        <EmptyResult
          icon="icon-warning-circle-mono"
          title="재고를 불러오지 못했어요"
          description={errorMessage(detail.error)}
          retry={() => detail.refetch()}
        />
      ) : (
        <>
          <div style={{ display: "flex", gap: 8, padding: "0 24px" }}>
            <Stat label="재고" value={`${detail.data.stock}개`} />
            <Stat label="진열 위치" value={place ?? "정보 없음"} />
          </div>
          <TableRow
            align="space-between"
            left="매장"
            right={branchName}
            // 아래 구분선(Border)에 붙지 않게 띄운다.
            style={{ marginTop: 8, marginBottom: 16 }}
          />

          {detail.data.stock === 0 ? (
            <Notice>
              {branchName}에는 지금 재고가 없어요.
            </Notice>
          ) : null}

          <Border variant="height16" />
          <SectionHeader title="근처에서 재고가 있는 매장" />
          {detail.data.otherBranches.length === 0 ? (
            <Notice>근처 매장에는 재고가 없어요.</Notice>
          ) : (
            detail.data.otherBranches.map((other) => {
              const distance = formatDistance(other.distanceKm);
              return (
                <BranchRow
                  key={other.code}
                  name={other.name}
                  address={other.address}
                  right={
                    <ListRow.Texts
                      type="Right2RowTypeA"
                      top={`재고 ${other.stock}개`}
                      bottom={distance ?? ""}
                    />
                  }
                  onClick={() =>
                    navigate(
                      `/branch/${encodeURIComponent(other.code)}/product/${encodeURIComponent(id)}`,
                      { state: summary ? { product: summary } : undefined },
                    )
                  }
                />
              );
            })
          )}
        </>
      )}

      <Disclaimer />
    </main>
  );
}
