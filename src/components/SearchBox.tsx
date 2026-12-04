import { adaptive } from "@toss/tds-colors";
import { SearchField } from "@toss/tds-mobile";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";

/**
 * TDS SearchField 를 검색 폼으로 쓴다. SearchField 는 Enter 로 폼을 제출하지
 * 않아서 키보드의 "검색" 키(Enter)를 직접 받는다. 한글 입력 중(조합 중) Enter 는
 * 글자를 확정할 뿐이라 무시한다 — 그러지 않으면 마지막 글자가 빠진 채 검색된다.
 *
 * `sticky` 면 스크롤해 지나갈 때 화면 위에 붙어서 긴 결과를 내려 보다가도 바로 다시
 * 검색할 수 있다. TDS `fixed` 는 처음부터 위에 고정돼 제목을 가리므로 쓰지 않는다.
 * 붙어 있는 동안에만 아래 구분선을 그어 내용과 떨어져 보이게 한다.
 *
 * `disabled` 는 검색이 도는 동안 입력·지우기를 막는다.
 */
export function SearchBox({
  value,
  onChange,
  onSubmit,
  placeholder,
  label,
  sticky = false,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  placeholder: string;
  label: string;
  sticky?: boolean;
  disabled?: boolean;
}) {
  const sentinel = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const node = sentinel.current;
    if (!sticky || !node) return;
    // 바로 위 1px 표식이 화면 위로 사라지면 검색창이 붙은 것이다.
    const observer = new IntersectionObserver(([entry]) =>
      setStuck(!entry.isIntersecting && entry.boundingClientRect.top < 0),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [sticky]);

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    // 키보드를 내려 결과가 가려지지 않게 한다.
    event.currentTarget.blur();
    onSubmit(trimmed);
  }

  const field = (
    <div
      role="search"
      className={sticky ? "search-box--sticky" : undefined}
      aria-busy={disabled || undefined}
      // 검색 중에는 흐리게 보이고 눌리지 않는다(지우기 버튼 포함).
      style={{
        opacity: disabled ? 0.5 : 1,
        pointerEvents: disabled ? "none" : undefined,
        transition: "opacity 0.2s",
      }}
    >
      <SearchField
        type="search"
        inputMode="search"
        enterKeyHint="search"
        placeholder={placeholder}
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        onDeleteClick={() => {
          if (!disabled) onChange("");
        }}
      />
    </div>
  );

  if (!sticky) return field;
  return (
    <>
      <div ref={sentinel} aria-hidden style={{ height: 1, marginBottom: -1 }} />
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          background: adaptive.background,
          boxShadow: stuck ? `0 1px 0 ${adaptive.greyOpacity200}` : "none",
          transition: "box-shadow 0.2s",
        }}
      >
        {field}
      </div>
      {/* sticky 일 때 숨긴 SearchField 아래 16px 여백을 붙지 않는 쪽에서 되돌린다. */}
      <div aria-hidden style={{ height: 16 }} />
    </>
  );
}
