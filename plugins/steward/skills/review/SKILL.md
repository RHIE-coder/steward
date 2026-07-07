---
name: review
description: 구현 결과를 관점별로 감사할 때 — 코드 품질·보안·성능·설계 패턴·UI 시각.
---
이 단계는 경로가 small 이상 (small = 관점 1개, feature 이상 = 관점 5개 병렬) 일 때만 한다. 아니면 아무것도 하지 말고 바로 → /gate.

보조 에이전트 선택(select: dynamic): 아래 풀에서 *관련된 것만* 골라 병렬 read-only 로 스폰한다 — reviewer. 관련성 기준(작업 트리/diff 신호로 판단):
- reviewer: 같은 reviewer 에이전트 정의를 관점 지시만 바꿔 병렬로 여러 번 스폰(경로에 따라 1~5회) — 에이전트를 관점별로 복제하지 않는다. 명세를 쓴 손과 검사하는 눈을 분리.
고른 보조들을 read-only 로 동시에 띄우고, 각 요약 결과를 `.harness/steward/artifacts/<작업폴더>/findings.md`에 합본한다. (해당 신호가 없으면 그 보조는 건너뛴다.)

입력 .harness/steward/artifacts/<작업폴더>/build-report.md를 읽고, 변경분(git diff)을 직접 본다. .harness/steward/artifacts/<작업폴더>/spec-delta.md가 있으면
명세와의 일치도 함께 본다.

1. 경로에 맞는 관점을 고른다:
   - small → **품질** 1개.
   - feature 이상 → **품질 · 보안 · 성능 · 설계 패턴 · UI 시각** 5개를 병렬로.
2. 각 관점은 독립적으로 본다 — 한 리뷰어가 다 보면 다 얕게 본다.
   UI 시각 관점은 ui-designer 스킬의 rubric(12축)으로 채점하고 마지막에 기계 판정을
   낸다(review-check 형식). 코드만 읽지 말고 `ui-preview`(능력)로 띄워 조작하고(주요
   흐름 클릭·입력, 콘솔 에러 확인), `ui-shot`(능력)으로 화면을 캡처해 시각 축을 채점한다.
   `token-guard`(능력)·`contrast-check`(능력)가 붙어 있으면 돌려 그 결정적 결과(토큰 규율·
   대비 위반)를 점수에 반영한다. 정지 화면만 보고 통과시키지 않는다. .harness/steward/artifacts/<작업폴더>/spec-delta.md가
   있으면 인수조건을 하나씩 실제로 확인한다 — 눌러도 반응 없는 "겉만 있는" 기능은
   코드만 읽어서는 안 드러난다. (시각 능력이 하나도 안 붙었으면 이 관점은 자연 스킵 —
   findings에 명시.)
3. 지적마다: 위치 · 무엇이 문제인가 · 왜(구체 실패 시나리오) · 심각도(high/medium/low).
   추측성 지적은 심각도를 올리지 말고 근거를 붙인다. 발견한 지적을 "별일 아니다"로
   깎아 접지 않는다 — 기록은 리뷰어의 몫, 통과 여부는 gate의 몫.
4. 심각(high)이 있으면 build로 되돌아가 해소하고, 해소 후 해당 관점만 재확인한다.
   **UI 시각은 점수 루프다:** rubric 판정이 PASS가 아니면(어느 축 ≤2 또는 실패 모드
   참) mustFix를 build로 넘겨 고치고 `ui-shot`(능력)으로 다시 캡처해 재채점한다 —
   PASS까지, 최대 3회. 3회 안에 PASS 못 하면 남은 mustFix를 findings에 high로 남기고
   gate로 넘긴다(무한 루프 금지).

산출 .harness/steward/artifacts/<작업폴더>/findings.md (헤더 phase: review — 관점별 지적 목록 + 해소 여부, status: ready, inputs: [build-report, spec-delta]). → /gate

`contrast-check`(능력)의 구현은 `.harness/steward/config.yaml` 의 `bindings: contrast-check:` 가 가리키는 값이다. 그 값이 단일 토큰이면 같은 파일 `impl:` 아래 그 키가, 명령·경로면 그 자체가 알맹이다. 지금 그 값을 읽어 그대로 실행하라(경로면 그 파일을 열어 따른다). 이 능력은 **선택 빈자리**다 — 바인딩이 없으면 멈추지 말고, 이 능력을 쓰는 일만 건너뛴 뒤 산출물에 "미바인딩: contrast-check" 를 명시한다(값을 추측하지 않는다 · 건너뛴 사실을 침묵하지 않는다).
`token-guard`(능력)의 구현은 `.harness/steward/config.yaml` 의 `bindings: token-guard:` 가 가리키는 값이다. 그 값이 단일 토큰이면 같은 파일 `impl:` 아래 그 키가, 명령·경로면 그 자체가 알맹이다. 지금 그 값을 읽어 그대로 실행하라(경로면 그 파일을 열어 따른다). 이 능력은 **선택 빈자리**다 — 바인딩이 없으면 멈추지 말고, 이 능력을 쓰는 일만 건너뛴 뒤 산출물에 "미바인딩: token-guard" 를 명시한다(값을 추측하지 않는다 · 건너뛴 사실을 침묵하지 않는다).
`ui-preview`(능력)의 구현은 `.harness/steward/config.yaml` 의 `bindings: ui-preview:` 가 가리키는 값이다. 그 값이 단일 토큰이면 같은 파일 `impl:` 아래 그 키가, 명령·경로면 그 자체가 알맹이다. 지금 그 값을 읽어 그대로 실행하라(경로면 그 파일을 열어 따른다). 이 능력은 **선택 빈자리**다 — 바인딩이 없으면 멈추지 말고, 이 능력을 쓰는 일만 건너뛴 뒤 산출물에 "미바인딩: ui-preview" 를 명시한다(값을 추측하지 않는다 · 건너뛴 사실을 침묵하지 않는다).
`ui-shot`(능력)의 구현은 `.harness/steward/config.yaml` 의 `bindings: ui-shot:` 가 가리키는 값이다. 그 값이 단일 토큰이면 같은 파일 `impl:` 아래 그 키가, 명령·경로면 그 자체가 알맹이다. 지금 그 값을 읽어 그대로 실행하라(경로면 그 파일을 열어 따른다). 이 능력은 **선택 빈자리**다 — 바인딩이 없으면 멈추지 말고, 이 능력을 쓰는 일만 건너뛴 뒤 산출물에 "미바인딩: ui-shot" 를 명시한다(값을 추측하지 않는다 · 건너뛴 사실을 침묵하지 않는다).

위 경로의 `<작업폴더>` 는 빌드 때 박지 않는다 — 실행 시 정한다: `.harness/steward/config.yaml` 의 `feature:` 값이 있으면 그것, 없으면 현재 git 브랜치 이름(소문자로 바꾸고 영숫자 외는 `-` 로 — gate-commit 훅·validate 와 같은 규칙), 둘 다 없으면 `default`. 한 작업의 산출물이 모두 `.harness/steward/artifacts/<작업폴더>/` 아래 모인다(브랜치를 바꾸면 그 브랜치 폴더로 따라간다).
