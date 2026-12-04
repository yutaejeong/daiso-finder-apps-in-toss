import { ListHeader, Top } from "@toss/tds-mobile";
import type { ReactNode } from "react";

/**
 * 화면 제목. 앱 이름·로고·뒤로가기는 토스 네비게이션 바가 그리므로
 * 화면 안에는 제목만 둔다(출시 가이드: 자체 뒤로가기·로고 헤더 금지).
 */
export function ScreenTop({
  title,
  subtitle,
  subtitleTop,
  lower,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  subtitleTop?: ReactNode;
  lower?: ReactNode;
}) {
  return (
    <Top
      upperGap={16}
      lowerGap={16}
      title={
        <Top.TitleParagraph size={22} as="h1">
          {title}
        </Top.TitleParagraph>
      }
      subtitleTop={subtitleTop}
      subtitleBottom={
        subtitle ? (
          <Top.SubtitleParagraph size={15}>{subtitle}</Top.SubtitleParagraph>
        ) : undefined
      }
      lower={lower}
    />
  );
}

/** 목록 위 소제목 */
export function SectionHeader({
  title,
  description,
}: {
  title: ReactNode;
  description?: ReactNode;
}) {
  return (
    <ListHeader
      title={
        <ListHeader.TitleParagraph typography="t5" fontWeight="bold" as="h2">
          {title}
        </ListHeader.TitleParagraph>
      }
      description={
        description ? (
          <ListHeader.DescriptionParagraph>
            {description}
          </ListHeader.DescriptionParagraph>
        ) : undefined
      }
      descriptionPosition="bottom"
    />
  );
}
