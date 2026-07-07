---
name: report
description: 작업 마무리 보고 — 요구·완료·잔여·조언을 체크리스트로 유저에게 보일 때.
---
이 단계는 경로가 small 이상 (hotfix는 gate 리포트로 갈음) 일 때만 한다. 아니면 아무것도 하지 말고 바로 → /immunize.

입력 .harness/steward/artifacts/<작업폴더>/gate-report.md를 읽는다 (.harness/steward/artifacts/<작업폴더>/intake.md가 있으면 원래 요구와 대조).

체크리스트 4항목을 채워 유저에게 보인다 — 항목당 짧게, 쉬운 말로:

1. **요구했던 것** — 원래 요구가 무엇이었나 (intake 기준, 없으면 유저 요청 문장).
2. **완료한 것** — 무엇을 만들었고 무엇으로 검증했나 (gate 결과 요약 포함).
3. **남은 것** — 미완·후속 작업·알려진 한계. 없으면 "없음"이라고 명시.
4. **조언** — 다음에 하면 좋을 것, 발견한 개선 기회. 억지로 만들지 않는다.

과장 금지: 실패했거나 건너뛴 것이 있으면 그대로 적는다. "대체로 됐다"는 말 대신
무엇이 되고 무엇이 안 됐는지를 가른다.

산출 .harness/steward/artifacts/<작업폴더>/closeout.md (헤더 phase: report — 체크리스트 그대로, status: ready, inputs: [gate-report, intake]). → /immunize

위 경로의 `<작업폴더>` 는 빌드 때 박지 않는다 — 실행 시 정한다: `.harness/steward/config.yaml` 의 `feature:` 값이 있으면 그것, 없으면 현재 git 브랜치 이름(소문자로 바꾸고 영숫자 외는 `-` 로 — gate-commit 훅·validate 와 같은 규칙), 둘 다 없으면 `default`. 한 작업의 산출물이 모두 `.harness/steward/artifacts/<작업폴더>/` 아래 모인다(브랜치를 바꾸면 그 브랜치 폴더로 따라간다).
