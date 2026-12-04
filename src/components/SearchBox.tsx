import { SearchField } from "@toss/tds-mobile";
import type { KeyboardEvent } from "react";

/**
 * TDS SearchField 를 검색 폼으로 쓴다. SearchField 는 Enter 로 폼을 제출하지
 * 않아서 키보드의 "검색" 키(Enter)를 직접 받는다. 한글 입력 중(조합 중) Enter 는
 * 글자를 확정할 뿐이라 무시한다 — 그러지 않으면 마지막 글자가 빠진 채 검색된다.
 */
export function SearchBox({
  value,
  onChange,
  onSubmit,
  placeholder,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  placeholder: string;
  label: string;
}) {
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    // 키보드를 내려 결과가 가려지지 않게 한다.
    event.currentTarget.blur();
    onSubmit(trimmed);
  }

  return (
    <div role="search">
      <SearchField
        type="search"
        inputMode="search"
        enterKeyHint="search"
        placeholder={placeholder}
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        onDeleteClick={() => onChange("")}
      />
    </div>
  );
}
