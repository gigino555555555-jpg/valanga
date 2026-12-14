// Copies the world written by "Salva il mondo" into the valanga clone and pushes main.
// Identity is passed by env, never by git config.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const repo = process.env.VALANGA_REPO || "/tmp/valanga-repo";
const remote = "https://github.com/gigino555555555-jpg/valanga.git";
const env = {
  ...process.env,
  GIT_AUTHOR_NAME: "gigino555555555-jpg",
  GIT_AUTHOR_EMAIL: "368747635+gigino555555555-jpg@users.noreply.github.com",
  GIT_COMMITTER_NAME: "gigino555555555-jpg",
  GIT_COMMITTER_EMAIL: "368747635+gigino555555555-jpg@users.noreply.github.com",
};

function git(args, cwd) {
  const r = spawnSync("git", args, { cwd, encoding: "utf8", env });
  return { status: r.status ?? 1, out: ((r.stdout || "") + (r.stderr || "")).trim() };
}
function must(args, cwd) {
  const r = git(args, cwd);
  if (r.status !== 0) throw new Error(r.out || ("git " + args.join(" ")));
  return r.out;
}

if (!existsSync(path.join(repo, ".git"))) {
  mkdirSync(path.dirname(repo), { recursive: true });
  must(["clone", remote, repo], "/tmp");
}

const dirty = git(["status", "--porcelain"], repo).out;
if (dirty) {
  git(["checkout", "--", "public/assets/level"], repo);
  git(["clean", "-fd", "--", "public/assets/level"], repo);
  const still = git(["status", "--porcelain"], repo).out;
  if (still) throw new Error("Il repository ha altre modifiche aperte, non lo tocco.");
}
must(["fetch", "origin", "main"], repo);
const rebased = git(["rebase", "origin/main"], repo);
if (rebased.status !== 0) {
  git(["rebase", "--abort"], repo);
  throw new Error(rebased.out || "rebase fallito");
}

const src = path.join(root, "public/assets/level");
const dst = path.join(repo, "public/assets/level");
mkdirSync(dst, { recursive: true });
cpSync(path.join(src, "edits.json"), path.join(dst, "edits.json"));
const gear = path.join(src, "gear.json");
if (existsSync(gear)) cpSync(gear, path.join(dst, "gear.json"));
const models = path.join(src, "models");
if (existsSync(models)) {
  mkdirSync(path.join(dst, "models"), { recursive: true });
  cpSync(models, path.join(dst, "models"), { recursive: true });
}

must(["add", "--", "public/assets/level"], repo);
const staged = git(["diff", "--cached", "--quiet"], repo);
if (staged.status === 0) {
  console.log(JSON.stringify({ github: true, unchanged: true }));
  process.exit(0);
}
must(["commit", "-m", "Salva il mondo dall'editor.\n\nLa partita nuova parte da questo terreno, da questi oggetti e da queste luci."], repo);
let pushed = git(["push", "origin", "main"], repo);
if (pushed.status !== 0) {
  const again = git(["pull", "--rebase", "origin", "main"], repo);
  if (again.status !== 0) {
    git(["rebase", "--abort"], repo);
    throw new Error(pushed.out || again.out || "push fallito");
  }
  pushed = git(["push", "origin", "main"], repo);
  if (pushed.status !== 0) throw new Error(pushed.out || "push fallito");
}
const rev = must(["rev-parse", "--short", "HEAD"], repo);
console.log(JSON.stringify({ github: true, commit: rev }));
