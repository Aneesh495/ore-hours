import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { encode, decode } from "../src/rules.js";
export const root = process.env.EVIDENCE || "evidence";
export const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8" }).trim();
export const digest = (bytes) =>
  createHash("sha256").update(bytes).digest("hex");
export const sha = (path) => digest(readFileSync(path));
export function source() {
  const files = git("ls-files").split("\n");
  return {
    revision: git("rev-parse", "HEAD"),
    files: Object.fromEntries(files.map((path) => [path, sha(path)])),
  };
}
export function put(name, data) {
  mkdirSync(root, { recursive: true });
  writeFileSync(join(root, name), encode(data) + "\n");
}
export function get(name) {
  const path = join(root, name);
  if (statSync(path).size > 32 * 1024 * 1024)
    throw Error("Evidence exceeds 32 MiB per file.");
  return decode(readFileSync(path, "utf8"));
}
export function manifest(paths) {
  return Object.fromEntries(
    paths.sort().map((path) => [path, sha(join(root, path))]),
  );
}
