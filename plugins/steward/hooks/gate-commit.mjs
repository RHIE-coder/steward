#!/usr/bin/env node
// gate-commit — 커밋 전 관문 훅 (PreToolUse, Bash). steward 의 gate=strict 를 강제한다.
// 규칙: 활성 하네스가 steward 이고 이 feature 의 작업 바통 폴더(.harness/steward/artifacts/<feature>/)가 존재하면
//       (= 하네스 단계를 밟는 작업이 진행 중이면) gate-report.md 가 status: ready 여야
//       git commit 을 허용한다. 바통 폴더가 없으면(direct·수동 작업) 관여하지 않는다.
// zero-dep(Node 빌트인만) · 크로스OS · Claude/Codex 공용.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import {
  currentFeatureName,
  isStewardActive,
  stewardArtifactsDir,
  stewardOwnedValidatePath,
  stewardValidatePath,
} from "../lib/project.mjs";

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}

if ((input.tool_name ?? "") !== "Bash") process.exit(0);
const command = input.tool_input?.command ?? "";
// git commit 만 관문 대상 (커밋 외 git 명령·일반 명령은 통과)
if (!/\bgit\b[^\n;&|]*\bcommit\b/.test(command)) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
// 전역 설치 플러그인이 다른 하네스의 .harness 를 자기 것으로 오인하면 커밋을 막는다.
if (!isStewardActive(root)) process.exit(0);

const artifactsDir = stewardArtifactsDir(root, currentFeatureName(root));
if (!existsSync(artifactsDir)) process.exit(0); // 바통 없음 = direct·수동 — 관여 안 함

// 하네스 계약 점검 — 바통이 있는 작업은 커밋 전에 validate 를 자동 실행한다.
// (회귀·소유본 동기 가드의 발화 표면이 수동 실행뿐이면 가드가 있어도 안 돈다 — 커밋마다 발화.)
const validatePath = stewardValidatePath(root);
// 실행에 앞서 "실행될 검증기"가 steward 소유본과 같은지부터 대조한다 — 재빌드 ①이
// 사본을 가드 없는 canonical 로 덮은 상태(② finish-build 누락)면, 그 canonical 은
// 회귀를 하나도 못 잡으면서 통과를 찍어 준다. 결과를 믿기 전에 검증기 자체를 검증.
const ownValidate = stewardOwnedValidatePath(root);
if (existsSync(validatePath) && existsSync(ownValidate)) {
  if (readFileSync(validatePath, "utf8") !== readFileSync(ownValidate, "utf8")) {
    console.log(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "deny",
          permissionDecisionReason:
            "커밋 관문(gate): 검증기 사본이 steward 소유본과 다릅니다 — 재빌드 후 " +
            "finish-build 누락으로 보입니다. node .harness/steward/project/impl/finish-build.mjs 로 복원한 뒤 커밋하세요.",
        },
      }),
    );
    process.exit(0);
  }
}
if (existsSync(validatePath)) {
  // --check: 읽기 전용 — 커밋 도중 끼어드는 훅이 lock.json 등 작업 트리를 바꾸면 안 된다.
  const v = spawnSync(process.execPath, [validatePath, "--check"], { cwd: root, encoding: "utf8" });
  if (v.status !== 0) {
    console.log(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "deny",
          permissionDecisionReason:
            "커밋 관문(gate): 하네스 validate 실패 — 계약·회귀 가드 위반이 있습니다. " +
            "node .harness/steward/core/validate.mjs 로 원인을 확인한 뒤 커밋하세요.",
        },
      }),
    );
    process.exit(0);
  }
}

const gateReport = join(artifactsDir, "gate-report.md");
let ready = false;
if (existsSync(gateReport)) {
  const head = readFileSync(gateReport, "utf8").slice(0, 500);
  ready = /^status:\s*ready\s*$/m.test(head);
}

if (!ready) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason:
          "커밋 관문(gate): 이 작업의 gate-report.md 가 status: ready 가 아닙니다. " +
          "gate 단계(전체 테스트·타입검사·drift 체크)를 통과시킨 뒤 커밋하세요. " +
          `(확인 위치: ${gateReport})`,
      },
    }),
  );
}
process.exit(0);
