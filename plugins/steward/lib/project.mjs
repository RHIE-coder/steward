import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

export const STEWARD_CORE = "steward";
export const HARNESS_MAIN_FILE = ".harness-main";

export function configPath(root) {
  return join(root, ".harness", STEWARD_CORE, "config.yaml");
}

export function readHarnessConfig(root) {
  const path = configPath(root);
  if (!existsSync(path)) return null;
  return readFileSync(path, "utf8");
}

export function readScalar(configText, key) {
  if (!configText) return null;
  const m = configText.match(new RegExp(`^${key}:\\s*([^#\\n]+)`, "m"));
  if (!m) return null;
  return m[1].trim().replace(/^["']|["']$/g, "");
}

export function projectState(root) {
  const config = readHarnessConfig(root);
  if (!config) return { kind: "unconfigured", config: null, core: null };
  const core = readScalar(config, "core");
  if (core === STEWARD_CORE) return { kind: "steward", config, core };
  return { kind: "other-harness", config, core };
}

export function isStewardProject(root) {
  return projectState(root).kind === "steward";
}

export function activeHarness(root) {
  const fromEnv = (process.env.HARNESS_MAIN ?? "").trim();
  if (fromEnv) return fromEnv;

  const path = join(root, HARNESS_MAIN_FILE);
  if (!existsSync(path)) return null;
  const text = readFileSync(path, "utf8");
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    if (line) return line;
  }
  return null;
}

export function isStewardActive(root) {
  return activeHarness(root) === STEWARD_CORE && isStewardProject(root);
}

export function currentFeatureName(root, configText = readHarnessConfig(root)) {
  const feature = readScalar(configText, "feature");
  if (feature) return feature;
  const r = spawnSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: root, encoding: "utf8" });
  const branch = (r.stdout ?? "").trim();
  if (branch && branch !== "HEAD") {
    return branch.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  return "default";
}

export function stewardArtifactsDir(root, feature = currentFeatureName(root)) {
  return resolve(root, ".harness", STEWARD_CORE, "artifacts", feature);
}

export function stewardValidatePath(root) {
  return resolve(root, ".harness", STEWARD_CORE, "core", "validate.mjs");
}

export function stewardOwnedValidatePath(root) {
  return resolve(root, ".harness", STEWARD_CORE, "project", "impl", "validate.mjs");
}

export function stewardSurfaceJudgePath(root) {
  return resolve(root, ".harness", STEWARD_CORE, "project", "impl", "surface-checks.mjs");
}
