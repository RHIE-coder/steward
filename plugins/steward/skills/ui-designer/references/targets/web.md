# target: web — 브라우저 (Electron 등 DOM 기반 데스크탑 포함)

> SKILL 본문의 표면 무관 원칙을 브라우저에서 실현하는 메커니즘. 본문에 나온 web 예시의 정본.

## 1. 서체·타이포
- **폰트 CDN이 막힌 환경(아티팩트 등)에선 `@font-face`로 폰트를 data URI 임베드**한다 —
  링크한 웹폰트가 조용히 시스템 폰트로 폴백해 무너지는 걸 막는다.
- 한국어 UI는 임베드가 무거우면 시스템 한글 스택(Apple SD Gothic Neo·Malgun Gothic·Noto Sans KR)을
  쓰되, 개성은 굵기·자간·크기로 낸다.
- 숫자가 줄맞춤되는 표·지표엔 `font-variant-numeric: tabular-nums`.
- 흔한 폰트(Inter·Roboto·Arial·시스템 기본)를 *기본값으로* 쓰지 마라 — 브리프가 지정하면 예외.

## 2. 색·테마
- 색은 hex·oklch·hsl. **두 테마는 토큰 단위로**: `:root`에 커스텀 속성으로 팔레트를 정의하고,
  `@media (prefers-color-scheme: dark)`로 토큰만 재정의, 다시 `:root[data-theme="dark"]`/`["light"]`로
  재정의(뷰어 토글이 미디어쿼리를 양방향으로 이겨야 한다). 컴포넌트는 토큰으로만 스타일링.
- **정박:** 기존 디자인 시스템 소스 = `theme.ts`·`tokens.css`·`_variables.scss`. 정확한 값을 옮긴다.

## 3. 레이아웃
- 형제 그룹은 `flex`/`grid` + `gap`으로(무너지는 마진 대신). 넓은 콘텐츠(표·코드·다이어그램)는
  자기 컨테이너에 `overflow-x: auto` — 본문이 가로 스크롤되면 안 된다.
- "뷰포트에 맞음" = 여러 화면폭에서 안 깨짐. **좁음·중간·넓음 최소 3폭**을 본다(중간 폭에서
  패널이 목록을 눌러 글자가 겹치는 사고가 잦다).

## 4. 상태 표현
- 포커스는 `:focus-visible`(포인터 클릭엔 안 뜸). `outline:none` 후 대체 없으면 위반.
- 선택·포커스는 요소 격자 안 통합 강조(은은한 배경 + 왼쪽 강조선), 행 밖으로 뜨는 상자 금지.
- hover 상태 있음. disabled·selected는 색만 아니라 모양·아이콘·텍스트로도.
- **인터랙티브 요소엔 `color`를 명시**하라 — 안 주면 UA 기본 buttontext가 되고,
  `color-scheme: light` 프레임 + 어두운 배경에서 글자가 안 보인다(실제 사고).

## 5. web 고유 안티슬롭 (anti-slop.md 위에 얹음)
- 크림(#F4F1EA)+세리프+테라코타, 보라→파랑 그라디언트 히어로, 네온 한 방울.
- `rounded-lg` 남발, 둥근 카드 + 왼쪽 보더 강조색.
- 이모지 섹션 마커, 전부 가운데 정렬, Inter/Space Grotesk "안전한" 폰트.

## 6. 접근성 수치
- 텍스트 대비 ≥4.5:1(큰 텍스트·비텍스트 ≥3:1, WCAG SC 1.4.3/1.4.11).
- 터치 대상 ≥24×24 CSS px(WCAG 2.2 AA 바닥, 44px는 강화 목표).
- `prefers-reduced-motion` 존중. 상태를 색만으로 신호 금지.

## 7. 검증 (surface-verify)
- 어댑터: 헤드리스 브라우저(예: `.harness/steward/project/impl/adapters/browser.mjs`)로 폼팩터별 렌더 →
  텍스트/상호작용 요소의 `{fg, bg(실효), bounds(px), truncated, interactive}`로 정규화 모델을 채움.
- **실제 배포 프레임으로 렌더**한다 — 아티팩트는 `color-scheme: light` + 뷰포트 메타로 감싸이므로
  그 조건에서만 실제 색이 나온다. 판정은 표면 무관 판정기(surface-checks)가.
