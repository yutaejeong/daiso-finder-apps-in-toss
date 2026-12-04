import { adaptive } from "@toss/tds-colors";
import { Badge, ListRow } from "@toss/tds-mobile";
import type { ReactNode } from "react";
import { formatDaisoBranchName, formatPrice } from "../shared/format";

/** 매장 한 줄: 이름 / 주소, 가맹점이면 뱃지 */
export function BranchRow({
  name,
  address,
  directlyOperated,
  right,
  onClick,
}: {
  name: string;
  address: string;
  directlyOperated?: boolean;
  right?: ReactNode;
  onClick: () => void;
}) {
  return (
    <ListRow
      role="link"
      onClick={onClick}
      withArrow
      contents={
        <ListRow.Texts
          type="2RowTypeA"
          top={formatDaisoBranchName(name)}
          bottom={address}
        />
      }
      right={
        right ??
        (directlyOperated === false ? (
          <Badge size="small" variant="weak" color="elephant">
            가맹점
          </Badge>
        ) : undefined)
      }
    />
  );
}

/** 상품 사진. 사진이 없으면 같은 크기의 아이콘을 둬서 줄이 어긋나지 않게 한다. */
export function ProductThumb({ image }: { image: string | null }) {
  return image ? (
    <ListRow.AssetImage src={image} shape="square" />
  ) : (
    <ListRow.AssetIcon
      name="icon-cart-mono"
      shape="squircle"
      size="medium"
      variant="fill"
      color={adaptive.grey400}
    />
  );
}

/**
 * 상품 한 줄: 사진 / 이름 / 가격, 재고 검색 결과면 셋째 줄에 진열 위치·재고.
 * 위치는 이 앱에서 가장 중요한 값이라 강조색·굵게 보인다. 좁은 화면에서 이름이
 * 눌리지 않도록 오른쪽 칸을 쓰지 않는다.
 */
export function ProductRow({
  name,
  price,
  image,
  place,
  stock,
  onClick,
}: {
  name: string;
  price: number;
  image: string | null;
  place?: string | null;
  stock?: number;
  onClick: () => void;
}) {
  const located = place !== undefined || stock !== undefined;
  return (
    <ListRow
      role="link"
      onClick={onClick}
      withArrow
      left={<ProductThumb image={image} />}
      contents={
        located ? (
          <ListRow.Texts
            type="3RowTypeA"
            top={name}
            middle={formatPrice(price)}
            middleProps={{ typography: "t6" }}
            bottom={[
              place ?? "위치 정보 없음",
              stock !== undefined ? `재고 ${stock}개` : null,
            ]
              .filter(Boolean)
              .join(" · ")}
            // 3RowTypeA 기본(13px)은 이 앱의 핵심 값에 작다. 본문 크기(t6)로 올리고,
            // 흰 바탕에서 읽히는 진한 파랑(blue700, 대비 5.4:1)을 쓴다.
            bottomProps={{
              typography: "t6",
              color: adaptive.blue700,
              fontWeight: "bold",
            }}
          />
        ) : (
          <ListRow.Texts
            type="2RowTypeA"
            top={name}
            bottom={formatPrice(price)}
          />
        )
      }
    />
  );
}
