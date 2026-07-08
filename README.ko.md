<p align="center">
  <img src="./assets/steward-logo.png" alt="Steward" width="560">
</p>

<h1 align="center">Steward</h1>

<p align="center">
  <strong>Claude Code와 Codex를 위한 구현 우선 워크플로우 하네스.</strong>
</p>

<p align="center">
  Steward는 좋은 구현을 내도록 돕습니다. 요구를 맞추고, 코드를 읽고, 책임 있는 위치를 고치고, 실제 검증으로 끝냅니다.
</p>

<p align="center">
  Claude Code + Codex plugin · Windows / macOS / Linux · v0.3.0 · MIT
</p>

<p align="center">
  <strong>한국어</strong> | <a href="./README.md">English</a>
</p>

## 왜 Steward인가

많은 하네스 플러그인은 초반에 가장 많은 토큰을 씁니다. 브레인스토밍을 넓히고, 스펙을 키우고, 계획 문서를 자세히 씁니다. 문제는 그 문서가 코드가 들어가기도 전에 낡기 시작한다는 점입니다.

Steward는 다른 선택을 합니다. 가장 중요한 일은 요청받은 변경을 제대로 구현하는 것이라고 봅니다.

구현 우선은 “일단 코드부터 짠다”는 뜻이 아닙니다. Steward는 이렇게 일합니다.

1. 먼저 intake에서 사용자가 원하는 결과와 에이전트가 이해한 내용을 맞춥니다.
2. 접근을 정하기 전에 기존 코드를 읽습니다.
3. 바꿔야 할 동작을 실제로 책임지는 코드 위치를 찾습니다.
4. 그 위치에서 가장 작고 올바른 변경을 합니다.
5. 저장소에 적힌 타입체크, 테스트, 빌드, UI 확인으로 계속 검증합니다.
6. 최종 게이트 전에 구현을 다시 리뷰합니다.
7. 실제 동작이 바뀐 경우에만 제품 문서와 QA 문서를 코드에 맞춥니다.

문서를 무시하지는 않습니다. 다만 문서를 먼저 잔뜩 만들어 놓고 코드가 따라오길 바라지 않습니다. 실제 동작이 바뀌었을 때, 그 동작을 설명해야 하는 문서만 코드에 맞춰 갱신합니다.

Steward는 이런 에이전트가 필요할 때 잘 맞습니다.

- 작은 수정은 가볍게 끝내고, 큰 변경은 필요한 만큼만 구조화하는 에이전트
- 무엇을 만들면 끝인지 분명히 한 뒤 구현으로 들어가는 에이전트
- 기존 코드의 책임 위치를 찾아 그곳을 고치는 에이전트
- 테스트, 타입체크, 빌드, 리뷰, UI 확인으로 구현을 증명하는 에이전트
- 바뀐 동작만 제품 문서와 QA 문서에 동기화하는 에이전트
- 실패한 검사나 건너뛴 확인을 숨기지 않는 에이전트

## 무엇이 다른가

Steward의 핵심 생각은 단순합니다. 계획이 일이 되게 두지 않고, 구현이 맥락 없는 수정이 되게 두지도 않습니다.

많은 에이전트 확장은 아이디어 확장, 역할 분담, 명령어 모음, 메모리, 오케스트레이션에 집중합니다. Steward는 변경을 끝내기 전에 반드시 확인해야 할 질문에 집중합니다.

1. 이 요청은 어떤 종류의 일인가?
2. 사용자가 원하는 것과 에이전트가 이해한 것이 같은가?
3. 이 동작을 실제로 책임지는 코드는 어디인가?
4. 요청을 만족하는 가장 작고 올바른 변경은 무엇인가?
5. 이 변경이 맞다는 것을 어떤 명령어, UI 확인, 리뷰, 게이트로 증명할 것인가?
6. 코드와 맞춰야 할 제품 문서나 QA 문서는 무엇인가?
7. 무엇이 통과했고, 무엇이 실패했고, 무엇이 남았는가?

Steward는 “아이디어가 더 필요하다”보다 “요청받은 변경을 제대로 끝내야 한다”가 중요한 저장소에 잘 맞습니다.

## 설치

### Claude Code

Claude Code에서 마켓플레이스를 추가합니다.

```text
/plugin marketplace add RHIE-coder/steward
```

플러그인을 설치합니다.

```text
/plugin install steward@steward
```

Claude Code가 요청하면 플러그인을 다시 불러옵니다.

```text
/reload-plugins
```

### Codex

마켓플레이스를 추가합니다.

```bash
codex plugin marketplace add RHIE-coder/steward
```

Codex를 열고 플러그인 목록을 봅니다.

```text
/plugins
```

마켓플레이스에서 **Steward**를 설치한 뒤 새 대화를 시작합니다.

## 전역 설치 안전성

Steward를 전역으로 설치하면 에이전트에 스킬과 세션 규칙이 추가됩니다. 하지만 모든 프로젝트를 자동으로 steward 소유로 바꾸지는 않습니다.

- 여러 하네스는 `.harness/{plugin_name}/` 아래에 공존할 수 있습니다.
- 실제로 실행되는 하네스는 하나뿐입니다. 활성 하네스는 `HARNESS_MAIN` 또는 gitignore 되는 `.harness-main` 파일이 정합니다.
- Steward는 활성 하네스가 `steward`일 때만 작동합니다.
- `.harness-main`이 없으면 훅은 조용히 빠집니다. 명시적으로 Steward 셋업을 요청하면 setup이 `steward` 값으로 만듭니다.
- steward가 소유한 설정과 실행 파일, 산출물은 `.harness/steward/` 아래에 둡니다.

## 프로젝트 초기화

Steward를 적용할 프로젝트를 연 뒤 에이전트에게 요청합니다.

```text
이 프로젝트에 Steward 셋업해줘.
```

Steward는 해당 저장소에 `.harness/steward/config.yaml`을 만듭니다. `.harness-main`이 없으면 `steward` 값으로 만들어 Steward를 활성 하네스로 둡니다. 프로젝트에 맞는 명령어와 경로를 채웁니다.

```yaml
core: steward
managed_by: steward
schema_version: 1

values:
  tdd_mode: routed
  typecheck_command: "npm run typecheck"
  build_command: "npm run build"
  test_command: "npm test"
  spec_dir: "docs/spec"
  qa_dir: "docs/qa"
  glossary_path: "docs/spec/glossary.md"

bindings:
  ui-preview: "./.harness/steward/project/impl/ui-preview.md"
  e2e-runner: "npx playwright test"
```

`values`에는 명령어와 문서 경로 같은 단순 설정을 둡니다. `bindings`에는 미리보기 서버 열기, E2E 테스트 실행, 스크린샷 촬영, 화면 품질 확인처럼 프로젝트마다 구현이 달라지는 능력을 둡니다.

## 작업 경로

Steward는 요청을 받을 때마다, 그 일을 처리할 수 있는 가장 작은 경로를 고릅니다.

| 경로 | 쓰는 경우 | 흐름 |
|---|---|---|
| `direct` | 아주 작고 명확한 수정 | 바로 고치고 확인한 뒤 짧게 보고합니다. |
| `hotfix` | 한두 줄 수준의 긴급 수정 | 빠르게 고치되 마지막 게이트는 통과해야 합니다. |
| `small` | 요구가 명확한 소규모 작업 | 완료 기준을 맞추고, 구현하고, 리뷰와 게이트를 거친 뒤 보고합니다. |
| `feature` | 새 동작이나 의미 있는 제품 변경 | 완료 기준을 맞추고, 필요한 문서를 갱신하고, 구현·리뷰·게이트를 거칩니다. |
| `greenfield` | 새 화면, 새 서비스, 새 앱 | 설계와 명세를 더 깊게 잡고 전체 흐름을 적용합니다. |
| `consult` | 질문, 분석, 코드 리뷰, 리서치 | 파일을 고치지 않고 읽기 전용으로 답합니다. |

원칙은 하나입니다. 작은 일에는 작게, 위험한 일에는 더 엄격하게 적용합니다.

## Steward가 구현을 잘하게 만드는 방식

Steward는 에이전트 구현이 자주 무너지는 지점을 정면으로 막습니다.

- 요구를 잘못 이해한 채 구현하지 않도록 intake에서 완료 기준을 맞춥니다.
- 겉으로 보이는 화면이나 호출부만 고치지 않고, 동작을 책임지는 코드 위치를 찾습니다.
- 규칙을 여러 화면에 흩뿌리지 않고, 가능한 한 한 곳에서 강제합니다.
- `.harness-main` 또는 `HARNESS_MAIN` 이 `steward` 를 가리킬 때 저장소가 지정한 타입체크, 테스트, 빌드 명령을 실제로 실행합니다.
- 바인딩이 있으면 실제 화면을 열고, 스크린샷·대비·상호작용까지 확인합니다.
- 최종 게이트 전에 구현을 리뷰하고, 큰 작업은 더 많은 관점으로 봅니다.
- 무엇을 확인했고 무엇을 확인하지 못했는지 마지막 보고에 남깁니다.
- 동작이 바뀐 경우에만 제품 문서와 QA 문서를 맞춰 문서가 낡은 계획으로 남지 않게 합니다.

## 단계

### Intake

요구사항을 구현 가능한 완료 기준으로 정리합니다. Steward는 사용자가 원하는 결과와 에이전트가 이해한 내용을 대조하고, 구현 방향이 달라질 수 있는 부분만 확인합니다. 이 단계가 끝나면 무엇을 만들면 끝인지 분명해야 합니다.

### Spec

실제로 바뀐 동작에 맞춰 기획 문서와 QA 문서를 갱신합니다. 목표는 문서를 많이 만드는 것이 아니라, 코드와 문서가 따로 놀지 않게 하는 것입니다.

### Build

동작을 책임지는 코드 위치를 찾고, 가장 작고 올바른 변경을 합니다. 그런 다음 `.harness/steward/config.yaml`에 적힌 명령으로 확인합니다. 화면 작업은 `ui-preview`, 스크린샷, 대비 검사 같은 프로젝트 바인딩을 사용할 수 있습니다.

### Review

최종 게이트 전에 구현이 앞뒤가 맞는지 봅니다. 작은 작업은 품질 위주로 보고, 큰 작업은 품질·보안·성능·설계·UI 관점으로 나눠 볼 수 있습니다.

### Gate

전체 검증을 실행합니다. 타입체크, 빌드, 테스트, 선택적 E2E 테스트, 명세 차이 검사를 확인합니다. 하나라도 실패하면 Steward는 완료라고 말하지 않고 실패 지점을 보고합니다.

### Report

요구했던 것, 바뀐 것, 통과한 것, 실패하거나 건너뛴 것, 남은 것을 짧게 정리합니다.

### Immunize

실수나 사용자 정정에서 반복될 만한 문제가 보이면, 같은 실수를 막는 규칙이나 검사로 남깁니다.

## 플러그인 구성

Steward에는 다음이 들어 있습니다.

- 단계별 워크플로우 스킬
- 세션 규칙과 명령 실행 전 검사용 훅
- 리뷰와 계획 작업을 위한 보조 에이전트 정의
- 필수 명령어, 경로, 선택 능력을 선언하는 인터페이스 계약
- 소비 프로젝트에 `.harness/steward/config.yaml`, `.harness/steward/` 파일, 활성 하네스가 없을 때 `.harness-main`을 만드는 셋업 도우미

프로젝트별 세부사항은 Steward 안이 아니라 소비하는 저장소 안에 둡니다. 그래서 같은 Steward 플러그인을 여러 프로젝트에서 재사용할 수 있습니다.

## 저장소 구조

```text
steward/
├── .agents/plugins/marketplace.json
├── .claude-plugin/marketplace.json
├── assets/steward-logo.png
└── plugins/steward/
    ├── .codex-plugin/plugin.json
    ├── .claude-plugin/plugin.json
    ├── skills/
    ├── hooks/
    ├── agents/
    ├── contracts/
    └── interface.json
```

## License

MIT © 2026 MinHyung RHIE
