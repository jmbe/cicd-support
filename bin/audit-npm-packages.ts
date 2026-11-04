#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { basename, dirname } from "node:path";

/* Support passing extra arguments, typically additional ignores per project, repeating
 --ignore to ignore different vulnerabilities */
const extraArgs = process.argv.slice(2);

function createLinuxCommand(packageManager: string) {

  if ("yarn" === packageManager) {
    return [
      "yarn",
      "npm",
      "audit",
      "--severity",
      "moderate",
    ];
  } else if ("pnpm" === packageManager) {
    return [
      "pnpm",
      "audit",
      "--audit-level",
      "moderate",
    ];
  } else {
    throw `Unsupported package manager: ${packageManager}`;
  }

}

function createCommand(packageManager: string) {
  const command = createLinuxCommand(packageManager);
  if (process.platform === "win32") {
    return ["cmd", "/c", ...command, ...extraArgs];
  }

  return [...command, ...extraArgs];
}

function lockFileToPackageManager(lockFile: string) {
  if (lockFile === "yarn.lock") {
    return "yarn";
  } else if (lockFile === "pnpm-lock.yaml") {
    return "pnpm";
  } else if (lockFile === "package-lock.json") {
    return "npm";
  } else {
    throw `Unknown lock file: ${lockFile}`;
  }
}

// Search for lock files not ignored by git, whether tracked or untracked. Only searches below
// the current directory: to search the whole repository, add the top magic word to the
// pathspecs, i.e. ':(top,glob)**/yarn.lock'. Submodules are not searched: run the script
// within each submodule to audit it.
const lockFilePathspecs = [
  ":(glob)**/yarn.lock",
  ":(glob)**/pnpm-lock.yaml",
];

function git(...args: string[]) {
  const { status, stdout, error } = spawnSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
  if (error) {
    throw error;
  }
  if (status !== 0) {
    console.error(`Must be run within a git repository: git ${args.join(" ")} failed`);
    process.exit(1);
  }

  return stdout;
}

function findLockFiles() {
  git("rev-parse", "--is-inside-work-tree");

  return git("ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", ...lockFilePathspecs)
    .split("\0")
    .filter(path => path !== "");
}

let exitCode = 0;

for (const lockFile of findLockFiles()) {
  console.log(`Found ${basename(lockFile)} at ${process.cwd()}/${lockFile}`);

  const [command, ...args] = createCommand(lockFileToPackageManager(basename(lockFile)));
  const { status, error } = spawnSync(command, args, {
    cwd: dirname(lockFile),
    stdio: "inherit",
  });
  if (error) {
    throw error;
  }

  exitCode ||= status ?? 1;
}

process.exit(exitCode);
