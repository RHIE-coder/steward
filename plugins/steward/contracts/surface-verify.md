# surface-verify — 표면 무관 UI 검증 계약 (Core)

> 이 하네스는 여러 프로젝트·여러 **표면**에 쓰인다: 브라우저·데스크탑 앱·모바일·TUI(=
> 터미널 문자 화면). 그래서 검증도 한 표면에만 먹으면 안 된다.
>
> **원리 하나로 요약:** 검사할 *개념*은 표면과 무관하고(글자가 배경에 묻히나·요소끼리
> 겹치나·잘렸나·에러 없이 그려졌나), 그 값을 *어떻게 얻느냐*만 표면마다 다르다.
> 그래서 **Core는 계약(무엇을 검사하나)만 들고, 값을 얻는 메커니즘은 표면별 어댑터가 든다.**
>
> 이 문서가 그 계약이다. `interface.json`의 `surface-verify` capability가 이걸 가리킨다.

## 0. 불변식 (어기면 재사용이 깨진다)

- **Core는 계약만, 메커니즘은 절대 말하지 않는다.** 이 문서와 Core의 검사 로직에는
  특정 표면의 어휘(예: 픽셀·DOM·CSS·특정 브라우저·특정 렌더러 이름)가 **나오면 안 된다.**
  나오면 결합 누수 → 어댑터로 밀어낸다.
- **판별 질문:** "TUI만 쓰는 프로젝트가 이 Core 파일을 **한 글자도 안 고치고** 쓸 수 있나?"
  아니면 잘못 놓인 것이다.
- **'검증 불가'는 절대 '통과'가 아니다.** 어댑터가 없거나 렌더에 실패하면 **큰 소리로
  실패**한다(상태 `cannot-verify`). 조용히 통과로 떨어지면 "안 봤는데 됐다고 함"이 재발한다.
- **증거는 도구가 만들고, 사람/에이전트는 지어내지 않는다.** 판정에는 캡처물(스크린샷 또는
  문자 버퍼 덤프)과 검사 출력이 **첨부**돼야 한다. "검증했다"는 말이 아니라 산출물이 증거다.

## 1. 표면 능력 프로파일 (surface profile)

표면을 이름이 아니라 **능력**으로 기술한다. 검사는 이 능력에 걸려 적용 여부가 정해진다.

| 능력 | 뜻 | 예: 브라우저 | 예: TUI | 예: 모바일 |
|---|---|---|---|---|
| `hasColor` | 전경/배경 색이 있다 | 예 | 예(ANSI→RGB) | 예 |
| `boundsUnit` | 위치·크기의 단위 | 화면점 | 셀(행×열) | 밀도독립점 |
| `hasPointer` | 포인터로 조준 | 예 | 아니오 | 아니오 |
| `hasTouch` | 손가락으로 조준 | 아니오 | 아니오 | 예 |
| `hasFocus` | 포커스(선택 이동) 개념 | 예 | 예 | 예 |
| `largeTextRule` | "큰 텍스트" 완화 기준 | 크기 임계값 | 없음(단일 크기) | 크기 임계값 |

프로파일은 Core가 표준 몇 개(browser/tui/native-desktop/mobile)를 카탈로그로 두고,
프로젝트가 고르거나 확장한다.

## 2. 정규화 모델 (어댑터 → Core, 이 형태로 통일)

어댑터는 표면을 렌더해 아래 형태로 **정규화 결과**를 돌려준다. Core의 검사는 오직 이
형태만 먹는다 — 그래서 표면이 무엇이든 검사 로직은 그대로다.

```
CaptureResult {
  surface:    string            // 프로파일 키 (browser | tui | native-desktop | mobile | ...)
  target:     string            // 불투명 식별자 (어댑터만 해석: 주소 | 파일 | 앱ID | 창)
  formFactor: { label, w, h, unit, theme? }   // 렌더한 폼팩터 (unit 은 profile.boundsUnit)
  status:     "ok" | "cannot-verify"
  capture:    string            // 증거 산출물 경로 (그림 또는 문자버퍼 덤프)
  errors:     string[]          // 렌더/실행 에러 (표면 무관 목록)
  elements:   Element[]         // 아래
  meta:       { adapter, adapterVersion, caveats: string[] }   // caveats = 오탐 가능 지점
}

Element {
  role:        string           // 의미 역할 (text | button | input | region | ...)
  text:        string | null
  fg:          [r,g,b] | null    // 전경색 (표면이 어떻게 얻든 RGB 로 정규화)
  bg:          [r,g,b] | null    // 실효 배경색 (합성 후)
  bounds:      { x,y,w,h }       // profile.boundsUnit 단위
  states:      string[]          // focused | disabled | selected | ...
  interactive: boolean
  truncated:   boolean           // 잘려서 내용이 소실됐나
  essential:   boolean           // 소실되면 안 되는 핵심 내용인가(어댑터 판단, 기본 true)
}
```

> 근거: 기존 브라우저 대비검사가 이미 텍스트마다 `{fg, bg, size}`를 뽑고 있었다 —
> 이 모델은 그걸 표면 무관하게 일반화한 것뿐이다. 새로 지어낸 형식이 아니다.

## 3. 검사 카탈로그 (Core, 정규화 모델만 먹음 · 프로파일로 적용 여부 판정)

각 검사는 **결정론적**(값으로 참/거짓)이되, 완벽하지 않다 — 오탐 지점은 `caveats`로
남기고 육안 교차확인 대상으로 표시한다. 결정론 실패는 **차단**, 취향/애매는 **조언**.

| 검사 | 무엇 | 적용 조건(프로파일) | 판정 |
|---|---|---|---|
| `contrast` | 전경 vs 실효배경 대비비 ≥ 임계값 | `hasColor` | 미만이면 차단 |
| `overlap` | 상호작용 요소끼리 bounds 겹침 없음 | `boundsUnit` 있음 | 겹치면 차단 |
| `truncation` | `essential && truncated` 인 요소 없음 | 항상 | 있으면 차단 |
| `fits` | 모든 bounds 가 formFactor 안 | `boundsUnit` 있음 | 넘치면 차단 |
| `render-ok` | errors 가 기준선 대비 비었나 | 항상 | 새 에러면 차단 |
| `hit-target` | 상호작용 요소 bounds ≥ 최소치 | `hasPointer \|\| hasTouch` | 미만이면 차단 |
| `focus-visible`* | 포커스 요소에 보이는 상태 변화 | `hasFocus` | 없으면 차단 |
| `state-not-color-only`* | 상태를 색만으로 신호 안 함 | `hasColor` | 색만이면 차단 |

*는 요소 상태 정보가 더 필요 — 2차. 대비 임계값(본문/큰 텍스트)은 `profile.largeTextRule`이
정한다(픽셀 표면은 크기 임계값, 단일크기 표면은 항상 본문 기준).

**대비 수학은 Core에 있다**(sRGB 상대휘도, WCAG 2.2 SC 1.4.3). 어댑터는 색만 정규화해
넘기고, 계산·임계값·판정은 Core가 한다. 이게 "판정은 Core, 추출은 어댑터"의 실체다.

## 4. 어댑터 프로토콜 (표면별 구현이 지켜야 할 계약)

- **입력:** `{ target, formFactors[], baseline? }`. formFactors 는 최소 좁음·중간·넓음(픽셀
  표면) 또는 표면에 맞는 다중 구성, 그리고 테마가 있으면 밝음·어두움 각각.
- **출력:** formFactor 마다 `CaptureResult` 하나(JSON).
- **상태·종료:** `0` 전부 통과 · `1` 차단 위반 있음 · `2` `cannot-verify`(렌더/도구 실패).
  **`2`는 통과로 승격 금지.**
- **준비 판정:** 어댑터가 자기 표면의 "다 그려졌다"를 책임진다(서버 200 / 앱 부팅 /
  화면 draw 완료). 준비 전 캡처로 통과시키지 않는다.

## 5. 기준선 diff

`baseline`이 주어지면, 거기 이미 있던 findings(변경 전에도 나던 것)는 **차단에서 제외**하고
관찰로만 남긴다. 기존 문제로 매번 막으면 "이 실패는 무시해도 됨"이 학습돼 가드가 무력화된다.

## 6. 참조 구현과 결합 경계

- Core는 **계약(이 문서) + 순수 검사 로직**을 제공한다. 순수 검사 로직을 코드로 부칠 때도
  **정규화 모델만 입력**으로 받아야 하고 표면 어휘가 섞이면 안 된다.
- **주의(정직한 한계):** 검사 로직을 특정 언어 코드로 부치면 그 언어 런타임에 결합된다.
  그래서 *정본은 이 명세*이고, 코드 참조 구현은 그 언어를 쓰는 어댑터의 편의일 뿐 —
  다른 언어(예: 파이썬 TUI) 프로젝트는 이 명세대로 재구현할 수 있어야 한다.
- 어댑터가 없으면 capability 미바인딩 → 검증기는 `cannot-verify`로 **크게 실패**한다.

## 7. 바인딩

- `interface.json`의 `surface-verify` capability가 이 계약을 가리킨다(phases: review, gate).
- 프로젝트는 자기 표면의 어댑터를 `config.yaml`의 `bindings.surface-verify`에 연결한다.
- 기존 `ui-shot`(캡처)·`contrast-check`(대비)는 **브라우저 표면 어댑터가 이 계약을
  실현한 조각**이다 — 표면 어댑터로 재배치하며 이 모델을 채우도록 정렬한다(후속 단계).
- 새 표면(모바일·TUI·네이티브) 지원 = **어댑터 하나 추가.** 이 문서와 Core 검사 로직은
  한 줄도 안 바뀐다.
