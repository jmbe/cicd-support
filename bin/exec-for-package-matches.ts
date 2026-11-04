#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";

const commandArgs = process.argv.slice(2);

if (!commandArgs[1]) {
  console.log("Usage: exec-for-package-matches.ts package command-to-execute...");
  console.log();
  console.log("Examples:");
  console.log();

  // Sample upgrading Angular
  console.log(`  exec-for-package-matches.ts @angular/cli 'yarn && yarn run ng update @angular/cli @angular/core --allow-dirty --force'`);
  console.log(`  exec-for-package-matches.ts @angular/core 'yarn && yarn up "@angular/*" --exact'`);
  console.log(`  exec-for-package-matches.ts @angular-devkit/schematics 'yarn && yarn up "@angular-devkit/*" --exact'`);
  console.log();

  // Take care to escape quotes properly when the command line to run uses pipes
  console.log(`  exec-for-package-matches.ts @angular-devkit/build-angular 'cat package.json | jq ".resolutions.typescript = \\"4.8.4\\"" | sponge package.json && yarn'`);

  // Sample registering selective resolution, keyname must be quoted for jq
  console.log(`  exec-for-package-matches.ts @angular-devkit/build-angular 'cat package.json | jq ".resolutions.\\"@angular-devkit/**/typescript\\" = \\"4.8.4\\"" | sponge package.json && yarn'`);

  // Sample running eslint --fix for all packages
  console.log(`  exec-for-package-matches.ts eslint 'pwd && yarn && yarn run eslint --fix'`);

  console.log();

  process.exit(1);
}

const matchPackage = commandArgs[0];
const exec = [...commandArgs];
exec.shift();

function createCommand() {
  if (process.platform === "win32") {
    return ["cmd", "/c", ...exec];
  }

  return ["bash", "-c", ...exec];
}

const ignoredDirectories = [
  ".git",
  "cache",
  "node",
  "node_modules",
  "target",
];

function traverse(currentPath: string) {

  for (const dirEntry of readdirSync(currentPath, { withFileTypes: true })) {
    const entryPath = `${currentPath}/${dirEntry.name}`;

    // console.log(`Traversing ${entryPath}...`);

    if (dirEntry.isDirectory()) {
      if (!ignoredDirectories.includes(dirEntry.name)) {
        traverse(entryPath);
      }
    } else if ("package.json" === dirEntry.name) {
      const text = readFileSync(entryPath, "utf8");

      if (text.includes(matchPackage)) {
        console.log(`Found matching package.json at ${process.cwd()}/${entryPath}`);

        const [command, ...args] = createCommand();
        const { error } = spawnSync(command, args, {
          cwd: currentPath,
          stdio: "inherit",
        });
        if (error) {
          throw error;
        }

        console.log();
      }
    }
  }
}

traverse(".");
