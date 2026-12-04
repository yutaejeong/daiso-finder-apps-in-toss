import { adaptive } from "@toss/tds-colors";
import { Asset, BottomInfo, ListRow, Paragraph, Result } from "@toss/tds-mobile";
import type { ReactNode } from "react";
import { ApiError } from "../api";
import { SearchError } from "../shared/productStream";

/** 서버가 준 사용자용 문구가 있으면 그것을, 없으면 일반 문구를 쓴다. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof SearchError) {
    return error.message;
  }
  return "네트워크 상태를 확인하고 다시 시도해 주세요.";
}

/** 목록을 불러오는 동안 보이는 스켈레톤 줄 */
export function ListLoader({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="불러오는 중">
      {Array.from({ length: rows }, (_, index) => (
        <ListRow.Loader key={index} type="bar" />
      ))}
    </div>
  );
}

/** 결과가 없거나 실패했을 때 목록 자리에 보이는 안내 */
export function EmptyResult({
  title,
  description,
  retry,
  icon = "icon-search-mono",
}: {
  title: string;
  description?: ReactNode;
  retry?: () => void;
  icon?: string;
}) {
  return (
    <Result
      style={{ padding: "40px 24px" }}
      figure={
        // 공식 UI/UX 가이드: 토스 아이콘은 화면에서 24~40px 로 쓴다.
        <Asset.Icon
          name={icon}
          color={adaptive.grey400}
          frameShape={{ width: 40, height: 40 }}
        />
      }
      title={title}
      description={description}
      button={
        retry ? (
          <Result.Button color="dark" variant="weak" onClick={retry}>
            다시 시도
          </Result.Button>
        ) : undefined
      }
    />
  );
}

/** 회색 상자 안의 짧은 안내문. 사용자가 읽고 행동을 정하는 문장이라 본문 크기(t6)로 둔다. */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        margin: "8px 24px 12px",
        padding: "14px 16px",
        borderRadius: 14,
        background: adaptive.grey100,
      }}
    >
      <Paragraph typography="t6">
        <Paragraph.Text color={adaptive.grey700}>{children}</Paragraph.Text>
      </Paragraph>
    </div>
  );
}

/**
 * 화면 맨 아래 고지. 공식 서비스로 오인되지 않도록(서비스 오픈 정책 · 상표)
 * 모든 화면에 둔다.
 */
export function Disclaimer() {
  return (
    // 기본 bottomGradient(회색→투명)는 고지 아래로 빈 띠를 길게 만든다. 끄고,
    // 화면이 짧으면 바닥에 붙도록 margin-top:auto(main 은 세로 flex), 홈 인디케이터
    // 여백은 회색 바탕 안에서 준다.
    <BottomInfo bottomGradient="none" style={{ marginTop: "auto" }}>
      {/* BottomInfo 회색 바탕 위라 grey500 은 대비가 2.8:1 로 낮다. grey700(6.5:1) */}
      {/* 위아래 24px 는 BottomInfo 가 이미 준다. 여기서는 좌우와 홈 인디케이터만. */}
      <Paragraph
        typography="t7"
        style={{ padding: "0 24px var(--safe-bottom, 0px)" }}
      >
        <Paragraph.Text color={adaptive.grey700}>
          다이소 파인더는 아성다이소의 공식 서비스가 아닌 개인 오픈소스
          프로젝트예요. 재고와 진열 위치는 다이소몰에 공개된 정보라 매장 상황과
          다를 수 있어요.
        </Paragraph.Text>
      </Paragraph>
    </BottomInfo>
  );
}
