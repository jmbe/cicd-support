#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";

function createCommand(packageManager: string) {
  if (process.platform === "win32") {
    return ["cmd", "/c", packageManager, "install"];
  }

  return [packageManager, "install"];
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
      console.log();
    }
  }

  return exitCode;
}

const exitCode = traverse(".");
process.exit(exitCode);
