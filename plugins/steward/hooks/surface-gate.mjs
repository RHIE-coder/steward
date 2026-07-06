#!/usr/bin/env node
// surface-gate — UI 검증 강제 훅 (PreToolUse, Bash). surface-verify 를 "못 건너뛰게" 만든다.
//   규칙: 이 feature 의 바통(.harness/artifacts/<feature>/)이 있고, config 에 ui_globs 가
//         설정돼 있고, 스테이징된 변경이 그 UI 글롭에 걸리면 —
//         커밋 전에 surface-verify 통과 "기록"을 요구한다. 그리고 **훅이 판정기를 직접
//         재실행**해 통과 여부를 기계로 확인한다(에이전트의 "통과했다" 주장을 안 믿는다).
//   기록: .harness/artifacts/<feature>/surface-verify.json = 어댑터가 뽑은 정규화 모델
//         (CaptureResult[]). 에이전트가 검증기를 돌려 남긴다.
//   ui_globs 미설정 = 이 프로젝트는 UI 게이팅 opt-out → 관여 안 함(기존 프로젝트 무해).
//   zero-dep(Node 빌트인) · 크로스OS · Claude/Codex 공용. gate-commit 과 같은 계약.
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

let input;
try { input = JSON.parse(readFileSync(0, "utf8")); } catch { process.exit(0); }
if ((input.tool_name ?? "") !== "Bash") process.exit(0);
const command = input.tool_input?.command ?? "";
if (!/\bgit\b[^\n;&|]*\bcommit\b/.test(command)) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

function deny(reason) {
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } }));
  process.exit(0);
}

// feature 결정 (gate-commit 과 동일 계약)
function currentFeature() {
  try {
    const cfg = readFileSync(join(root, ".harness", "config.yaml"), "utf8");
    const m = cfg.match(/^feature:\s*([^\s#]+)/m);
    if (m) return m[1].replace(/^["']|["']$/g, "");
  } catch {}
  const r = spawnSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: root, encoding: "utf8" });
  const branch = (r.stdout ?? "").trim();
  if (branch && branch !== "HEAD") return branch.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return "default";
}

const artifactsDir = resolve(root, ".harness", "artifacts", currentFeature());
if (!existsSync(artifactsDir)) process.exit(0); // 바통 없음 = 직행·수동 — 관여 안 함

// config 에서 ui_globs 읽기 (인라인 리스트 또는 블록 리스트). 없으면 opt-out.
function readUiGlobs() {
  let cfg;
  try { cfg = readFileSync(join(root, ".harness", "config.yaml"), "utf8"); } catch { return []; }
  const inline = cfg.match(/^\s*ui_globs:\s*\[([^\]]*)\]/m);
  if (inline) return inline[1].split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
  const lines = cfg.split("\n");
  const i = lines.findIndex((l) => /^\s*ui_globs:\s*$/.test(l));
  if (i < 0) return [];
  const out = [];
  for (let j = i + 1; j < lines.length; j++) {
    const m = lines[j].match(/^\s+-\s*(.+?)\s*$/);
    if (!m) break;
    out.push(m[1].replace(/^["']|["']$/g, ""));
  }
  return out;
}
const uiGlobs = readUiGlobs();
if (!uiGlobs.length) process.exit(0); // 프로젝트가 UI 게이팅 opt-out

// 글롭 → 정규식. `**/` 는 0개 이상 폴더를 삼킨다(src/**/*.tsx 가 src/a.tsx 도 매치). * 는 슬래시 제외.
const globToRe = (g) => new RegExp("^" + g
  .replace(/[.+^${}()|[\]\\]/g, "\\$&")
  .replace(/\*\*\/|\*\*|\*/g, (m) => (m === "**/" ? "(?:.*/)?" : m === "**" ? ".*" : "[^/]*")) + "$");
const globRes = uiGlobs.map(globToRe);

// 스테이징된 파일 중 UI 글롭에 걸리는 것
const staged = spawnSync("git", ["diff", "--cached", "--name-only"], { cwd: root, encoding: "utf8" });
const files = (staged.stdout ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
const uiFiles = files.filter((f) => globRes.some((re) => re.test(f)));
if (!uiFiles.length) process.exit(0); // UI 안 건드린 커밋 — 관여 안 함

// 여기부터: UI 를 건드린 커밋 → surface-verify 통과 기록 필수.
const record = join(artifactsDir, "surface-verify.json");
if (!existsSync(record)) {
  deny("UI 관문(surface-verify): UI 파일을 건드린 커밋인데 검증 기록이 없습니다 " +
    `(${uiFiles.slice(0, 3).join(", ")}${uiFiles.length > 3 ? " 외" : ""}). ` +
    "surface-verify 어댑터로 화면을 렌더해 정규화 모델을 " + record + " 에 남긴 뒤 커밋하세요.");
}

// 신선도 — 기록이 UI 변경보다 오래됐으면(옛 통과) 무효.
const recMtime = statSync(record).mtimeMs;
for (const f of uiFiles) {
  const p = join(root, f);
  if (existsSync(p) && statSync(p).mtimeMs > recMtime + 1000) {
    deny(`UI 관문(surface-verify): 검증 기록이 최근 UI 변경(${f})보다 오래됐습니다. 다시 렌더·검증해 기록을 갱신한 뒤 커밋하세요.`);
  }
}

// 판정기 재실행 — 기록의 status 를 믿지 않고 훅이 직접 판정한다.
const judge = resolve(root, ".harness", "project", "impl", "surface-checks.mjs");
if (!existsSync(judge)) {
  deny("UI 관문(surface-verify): 판정기(surface-checks.mjs)를 찾을 수 없습니다 — 바인딩이 깨졌습니다. 통과를 승격하지 않습니다(검증 불가 ≠ 통과).");
}
const v = spawnSync(process.execPath, [judge, record], { cwd: root, encoding: "utf8" });
if (v.status === 2) {
  deny("UI 관문(surface-verify): 검증기를 실행할 수 없습니다(cannot-verify). 통과로 넘기지 않습니다.");
}
if (v.status !== 0) {
  let summary = "";
  try { const r = JSON.parse(v.stdout); summary = ` 차단 ${r.blockingCount}건: ` + [...new Set(r.findings.filter((f) => f.severity === "block").map((f) => f.check))].join(", "); } catch {}
  deny("UI 관문(surface-verify): 검증 실패 —" + summary + ". 위반을 고치고 다시 검증해 기록을 갱신한 뒤 커밋하세요.");
}
process.exit(0); // 통과
