#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";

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

const ignoredDirectories = [
  ".git",
  "cache",
  "node",
  "node_modules",
  "target",
  ".claude",
];

function traverse(currentPath: string, exitCode: number = 0): number {

  for (const dirEntry of readdirSync(currentPath, { withFileTypes: true })) {
    const entryPath = `${currentPath}/${dirEntry.name}`;

    // console.log(`Traversing ${entryPath}...`);

    if (dirEntry.isDirectory()) {
      if (!ignoredDirectories.includes(dirEntry.name)) {
        const code = traverse(entryPath, exitCode);
        exitCode ||= code;
      }
    } else if (["yarn.lock", "pnpm-lock.yaml"].includes(dirEntry.name)) {
      console.log(`Found ${dirEntry.name} at ${process.cwd()}/${entryPath}`);

      const [command, ...args] = createCommand(lockFileToPackageManager(dirEntry.name));
      const { status, error } = spawnSync(command, args, {
        cwd: currentPath,
        stdio: "inherit",
      });
      if (error) {
        throw error;
      }

      exitCode ||= status ?? 1;
    }
  }

  return exitCode;
}

const exitCode = traverse(".");
process.exit(exitCode);
