# Steward 플러그인 구조

이 문서는 `plugins/steward/` 아래 각 폴더/파일의 역할과, 요청 한 건이 처음부터 끝까지 어떻게 흘러가는지를 정리한다.

## 최상위 구조

```text
steward/
├── .agents/plugins/marketplace.json   ← Codex용 마켓플레이스 등록 정보
├── .claude-plugin/marketplace.json    ← Claude Code용 마켓플레이스 등록 정보
├── assets/                            ← 로고 등 리소스
└── plugins/steward/                   ← 실제 플러그인 본체
```

## `plugins/steward/` 내부

### `.claude-plugin/plugin.json`, `.codex-plugin/plugin.json`
플러그인 메타데이터(이름·버전·설명). 두 호스트(Claude Code, Codex) 각각에 자신을 등록하는 매니페스트.

### `interface.json` — 계약(contract) 정의
이 하네스가 프로젝트에 요구하는 것을 선언한 명세서.
- `phases`: 전체 단계 목록(intake → spec → build → review → gate → report → immunize)
- `capabilities`: 선택적 기능(ui-preview, ui-shot, e2e-runner, surface-verify 등) — 프로젝트가 있으면 쓰고 없으면 건너뜀
- `values`: 프로젝트가 `.harness/steward/config.yaml`에 반드시 채워야 하는 값(typecheck_command, test_command, spec_dir 등)

실제 값은 steward 안에 없고 각 프로젝트의 `.harness/steward/config.yaml`이 채운다. 실제 실행 여부는 `HARNESS_MAIN` 또는 `.harness-main`이 `steward`를 가리키는지로 정한다.

### `phases/*.md` — 단계별 정본 소스
`intake.md, spec.md, build.md, review.md, gate.md, report.md, immunize.md` 각각이 한 단계의 정의서. front-matter로 `consumes`(입력 산출물)/`produces`(출력 산출물)/`gate`(통과 조건)/`requires`(필요한 값·capability)를 명시하고, 본문에 절차가 서술돼 있다.

### `skills/` — 실제 실행 단위
각 단계(build, gate, intake, spec, review, report, immunize)마다 `SKILL.md`가 있고, `phases/`의 정의를 실행 절차로 옮겨 담았다. 그 외:
- `consult/` — 질문·분석·상담(코드 수정 없는 읽기 전용 모드)
- `guide/` — "steward가 뭐야?" 같은 메타 질문에 답하는 스킬
- `handover/` — 프로젝트 인수인계 문서 완성
- `setup/` — 새 프로젝트에 하네스 최초 설치(`.harness/steward/config.yaml` 생성, 활성 하네스가 없으면 `.harness-main` 생성). `scaffold.mjs`(뼈대 생성), `validate.mjs`(설정 검증)
- `ui-designer/` — 디자인 지식 베이스(토큰, 안티패턴, 표면별 참조 문서, 검증 스키마 등 `references/`)

### `agents/` — 전문 서브에이전트 정의
review·spec 단계에서 스폰되는 역할별 에이전트. `.md`가 원본, `.toml`은 그로부터 생성된 실행용 설정.
- `planner` — 기획 정본(스펙 트리) 작성/갱신
- `qa-designer` — 테스트 설계(케이스 정의), 실행은 안 함
- `reviewer` — 품질/보안/성능/설계패턴/UI시각 중 관점 하나만 맡는 감사자(경로 크기에 따라 1~5개 병렬 스폰)
- `ui-designer` — 와이어프레임/디자인 토큰

### `hooks/` — 강제 관문
- `hooks.json` — 훅 등록: `SessionStart`에 규칙 주입, `PreToolUse`(Bash)에 커밋 관문 2개
- `inject-steward-rules.mjs` — 세션 시작 시 `steward-rules.md` + `always-on.md`를 컨텍스트에 주입
- `steward-rules.md` — 세션 내내 적용되는 핵심 규칙(경로 판정 태그, 근거 블록, 종료 보고 형식, 쉬운 말 규칙)
- `always-on.md` — 더 일반적인 상시 규칙(쉬운 말, 검색 결과로 섣불리 단정 금지, 질문엔 답/지시엔 실행 등)
- `gate-commit.mjs` — `git commit` 시도를 가로채 진행 중인 작업의 `gate-report.md`가 `status: ready`가 아니면 커밋 거부
- `surface-gate.mjs` — UI 파일을 건드린 커밋에 대해 `surface-verify` 검증 기록의 존재·최신성·통과 여부를 훅이 직접 재실행해서 확인

### `contracts/surface-verify.md` — 표면 무관 UI 검증 계약
브라우저/TUI/데스크탑/모바일 등 어떤 화면이든 공통 검사 개념(겹침·잘림·묻힘·에러)은 Core가 갖고, 값을 얻는 방법(스크린샷 vs 문자버퍼 덤프)만 표면별 어댑터가 담당하도록 분리한 설계 문서. `CaptureResult` 정규화 모델을 정의한다.

## `phases/`와 `contracts/`는 표준 로드 대상이 아니다

Claude Code·Codex가 플러그인 표준으로 자동 로드하는 폴더는 `skills/`, `agents/`, `hooks/` 뿐이다. `phases/`와 `contracts/`는 다음 세 경로로만 참조되는 "데이터/정본 문서"다.

1. **`skills/*/SKILL.md`의 원본(source)이다.** `phases/build.md`의 절차가 `skills/build/SKILL.md`에 거의 그대로 옮겨져 있다 — `agents/*.md → agents/*.toml` 생성 관계와 같은 패턴. `phases`를 고치면 `skills`를 재생성해야 하는 관계이지, 런타임에 skills가 phases를 다시 읽지는 않는다.
2. **`guide` 스킬이 런타임에 직접 연다.** `skills/guide/SKILL.md`는 "설명을 이 파일에 복사해 두지 않는다 — 물을 때마다 정본을 실제로 읽는다"고 명시하며, "○○ 단계 뭐 해?"라는 질문에 `skills/○○/SKILL.md` + `phases/○○.md`를 그 자리에서 열어 답하도록 지정돼 있다.
3. **다른 프로젝트가 재사용하는 "Core 번들"이기도 하다.** `skills/setup/validate.mjs`를 보면, steward를 붙인 프로젝트가 `.harness/steward/config.yaml`에 `core: steward`를 적으면 자체 단계 정의(`.harness/steward/project/phases/<name>.md`)가 없을 때 상위 폴더로 거슬러 올라가며 `.agentoppa/plugins/steward/phases/<name>.md`를 공용 정의로 찾아 쓴다. 즉 `phases/`는 여러 프로젝트가 공유하는 단계 정의 라이브러리 역할도 겸한다.

`contracts/surface-verify.md`는 `interface.json`의 `surface-verify` capability 항목이 가리키는 스펙 문서다(`"contract": "contracts/surface-verify.md"`). 직접 실행되는 코드가 아니라 "이 capability를 구현하려면 이 규칙(CaptureResult 형식 등)을 따르라"는 계약서이며, 실제 강제는 `hooks/surface-gate.mjs`가 그 계약이 정의한 JSON 산출물을 검사하는 방식으로 이뤄진다.

## 전체 흐름 (요청 1건이 처음부터 끝까지)

```text
1. 세션 시작
   → hooks/inject-steward-rules.mjs (SessionStart)
   → steward-rules.md + always-on.md 를 컨텍스트에 주입
      (경로 판정 규칙·근거 블록 형식·쉬운말 규칙이 이때부터 항상 켜짐)

2. 유저가 커맨드 없이 그냥 말한다 (예: "로그인 버그 고쳐줘")
   → 에이전트가 steward-rules.md 규칙대로 요청을 분류해 태그를 먼저 보임
      [direct] / [hotfix] / [small] / [feature] / [greenfield] / [consult]

3. 태그에 따라 정해진 skills/ 를 순서대로 호출
   예) [small]   → intake(축약) → build → review(관점 1개) → gate → report
   예) [feature] → intake → spec → build → review(관점 최대 5개 병렬) → gate → report
   예) [consult]  → consult 스킬 하나만, 파일 수정 없이 답만

4. 각 단계는 .harness/steward/artifacts/<feature>/ 아래 산출물을 남기고 다음 단계로 넘김
   intake.md → spec-delta.md → build-report.md → findings.md → gate-report.md → closeout.md
   (phases/*.md 의 consumes/produces 가 이 산출물 체인을 정의)

5. build/spec/review 단계에서 필요하면 agents/ 의 전문 에이전트를 스폰
   - spec 단계:   planner(기획 정본 갱신), qa-designer(테스트 케이스 설계), ui-designer(와이어프레임)
   - review 단계: reviewer 를 관점(품질/보안/성능/설계/UI)별로 병렬 스폰

6. 유저(또는 에이전트)가 git commit 을 시도하면
   → hooks/gate-commit.mjs (PreToolUse, Bash) 가 가로챔
      - gate-report.md 가 status: ready 가 아니면 커밋 거부
   → hooks/surface-gate.mjs 가 이어서 가로챔
      - UI 파일을 건드렸는데 surface-verify.json 기록이 없거나 오래됐거나
        판정기 재실행 결과가 실패면 커밋 거부

7. 마지막 report 단계에서 요구/완료/잔여/조언 체크리스트로 마무리
   (실수·정정이 있었으면) immunize 단계가 재발 방지 가드로 승격
```

핵심 구분: `skills/agents/hooks`는 호스트(Claude Code·Codex)가 표준으로 로드해서 실행하는 **런타임 진입점**이고, `phases/contracts`는 그 진입점들이 참조하거나(원본 소스), 필요할 때 직접 열어보는(guide 스킬, 재사용 프로젝트의 validate.mjs) **정본 데이터**다.
