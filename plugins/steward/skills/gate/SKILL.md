---
name: gate
description: 커밋 전 통합 관문 — 전체 테스트·타입검사·빌드에 더해 정본(기획·QA 문서)과 코드의 어긋남(drift)을 점검할 때.
---
입력 .harness/steward/artifacts/<작업폴더>/build-report.md를 읽는다 (.harness/steward/artifacts/<작업폴더>/findings.md·.harness/steward/artifacts/<작업폴더>/spec-delta.md가 있으면 함께).

이 단계는 strict 게이트다 — 다음을 충족하기 전엔 끝내지 않는다: 전체 테스트·타입검사·빌드 통과 · 변경이 건드린 정본 노드가 갱신됐거나 '명세 영향 없음'이 명시됨.

1. **전체 검사** — 이번 변경만이 아니라 전체를 돌린다:
   `typecheck_command`(값) · `build_command`(값) · `test_command`(값).
   e2e 러너가 있으면 `e2e-runner`(능력)도 돌린다 (미바인딩이면 건너뛰되 리포트에 명시).
   돌린 결과를 `qa_dir`(값)/runs/에 회차 기록으로 남긴다 — 추가만. 최소 필드: 기준 커밋
   해시(검사 시점 HEAD = 부모 커밋) · 범위 · 결과. `qa_dir`(값)에 양식 README가 있으면 따르고,
   없으면 최소 필드로 적는다(멈추지 않는다). 기록 파일은 이번 변경과 같은 커밋에 담는다 —
   "어떤 정의·코드로 돌았나"는 그 커밋 자체가 보증하고, 해시 필드는 직전 상태 참고용이다.
2. **drift 체크** — 변경분(git diff)이 건드린 코드와 정본을 대조한다:
   - 바뀐 코드가 `spec_dir`(값)/의 노드(안정 ID)에 걸리는가? 걸리면 그 노드가 이번 작업에서
     갱신됐는지 확인한다. 안 됐으면 갱신하거나, 유저에게 알리고 결정을 받는다.
   - 새/변경 동작을 덮는 테스트 정의가 `qa_dir`(값)/에 있는가?
   - `qa_dir`(값)/에 "커버리지 구멍"으로 적힌 항목이 있으면 그 근거(전제)가 지금 코드에서도
     유효한지 본다 — 전제가 이미 해소됐으면(낡았으면) 리포트에 적고 갱신하거나 유저에게 알린다.
   - 어느 쪽에도 안 걸리면 "명세 영향 없음"을 리포트에 명시한다 (침묵 금지 —
     명시가 있어야 나중에 감사가 된다). 단, 변경이 정책·화면·API처럼 명세감 있는 동작인데
     덮는 노드가 아예 없어서 안 걸린 것이면 "이 영역 노드를 신설할까요?" 한 줄을 띄운다 —
     미커버를 "영향 없음"으로 눙치지 않는다.
3. 하나라도 실패하면 통과시키지 않는다 — 원인을 리포트에 적고 build로 되돌린다.
   "대체로 통과" 같은 얼버무림 금지.

산출 .harness/steward/artifacts/<작업폴더>/gate-report.md (헤더 phase: gate — 검사 결과 표 + drift 판정, status: ready, inputs: [build-report, findings, spec-delta]). → /report

`e2e-runner`(능력)의 구현은 `.harness/steward/config.yaml` 의 `bindings: e2e-runner:` 가 가리키는 값이다. 그 값이 단일 토큰이면 같은 파일 `impl:` 아래 그 키가, 명령·경로면 그 자체가 알맹이다. 지금 그 값을 읽어 그대로 실행하라(경로면 그 파일을 열어 따른다). 이 능력은 **선택 빈자리**다 — 바인딩이 없으면 멈추지 말고, 이 능력을 쓰는 일만 건너뛴 뒤 산출물에 "미바인딩: e2e-runner" 를 명시한다(값을 추측하지 않는다 · 건너뛴 사실을 침묵하지 않는다).

`build_command`(값)의 알맹이는 `.harness/steward/config.yaml` 의 `values: build_command:` 가 담은 값이다. 지금 그 값을 읽어 그대로 쓰라(명령이면 그대로 실행한다). 못 찾으면 멈추고 "값 없음: build_command" 라 알린다(값을 추측하지 않는다).
`qa_dir`(값)의 알맹이는 `.harness/steward/config.yaml` 의 `values: qa_dir:` 가 담은 값이다. 지금 그 값을 읽어 그대로 쓰라(명령이면 그대로 실행한다). 못 찾으면 멈추고 "값 없음: qa_dir" 라 알린다(값을 추측하지 않는다).
`spec_dir`(값)의 알맹이는 `.harness/steward/config.yaml` 의 `values: spec_dir:` 가 담은 값이다. 지금 그 값을 읽어 그대로 쓰라(명령이면 그대로 실행한다). 못 찾으면 멈추고 "값 없음: spec_dir" 라 알린다(값을 추측하지 않는다).
`test_command`(값)의 알맹이는 `.harness/steward/config.yaml` 의 `values: test_command:` 가 담은 값이다. 지금 그 값을 읽어 그대로 쓰라(명령이면 그대로 실행한다). 못 찾으면 멈추고 "값 없음: test_command" 라 알린다(값을 추측하지 않는다).
`typecheck_command`(값)의 알맹이는 `.harness/steward/config.yaml` 의 `values: typecheck_command:` 가 담은 값이다. 지금 그 값을 읽어 그대로 쓰라(명령이면 그대로 실행한다). 못 찾으면 멈추고 "값 없음: typecheck_command" 라 알린다(값을 추측하지 않는다).

위 경로의 `<작업폴더>` 는 빌드 때 박지 않는다 — 실행 시 정한다: `.harness/steward/config.yaml` 의 `feature:` 값이 있으면 그것, 없으면 현재 git 브랜치 이름(소문자로 바꾸고 영숫자 외는 `-` 로 — gate-commit 훅·validate 와 같은 규칙), 둘 다 없으면 `default`. 한 작업의 산출물이 모두 `.harness/steward/artifacts/<작업폴더>/` 아래 모인다(브랜치를 바꾸면 그 브랜치 폴더로 따라간다).
