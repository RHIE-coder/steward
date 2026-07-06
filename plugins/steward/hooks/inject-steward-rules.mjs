#!/usr/bin/env node
// steward 규칙 주입 (SessionStart 훅) — 세션 시작 때 steward-rules.md(+ always-on.md)를
// 세션 컨텍스트로 넣는다. 경로 판정·근거 블록·종료 보고·쉬운말 규칙이 이걸로 산다.
// 자기 파일 위치에서 플러그인 루트를 찾는다(경로 변수 불필요) → Claude·Codex 동일.
// zero-dep(Node 빌트인만) · 크로스OS.
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(dirname(fileURLToPath(import.meta.url))); // hooks/ → 플러그인 루트

// 이중 주입 방지 — 호스트 도구가 이미 메모리 import 로 실은 파일은 다시 넣지 않는다.
// Claude Code 는 CLAUDE.md 의 `@경로` 줄을 세션에 싣는다(CLAUDE_PROJECT_DIR 로 판별).
// Codex 는 import 기능이 없으므로(AGENTS.md 는 본문 그대로) 항상 주입해야 산다.
function alreadyImported(name) {
  const projectDir = process.env.CLAUDE_PROJECT_DIR;
  if (!projectDir) return false;
  try {
    const memo = readFileSync(join(projectDir, "CLAUDE.md"), "utf8");
    return new RegExp(`^@\\S*${name.replace(/\./g, "\\.")}\\s*$`, "m").test(memo);
  } catch {
    return false;
  }
}

const parts = [];
for (const name of ["steward-rules.md", "always-on.md"]) {
  if (alreadyImported(name)) continue;
  const p = join(root, name);
  if (existsSync(p)) {
    const text = readFileSync(p, "utf8").trim();
    if (text) parts.push(text);
  }
}
if (!parts.length) process.exit(0);

process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: parts.join("\n\n---\n\n") },
  }),
);
process.exit(0);
