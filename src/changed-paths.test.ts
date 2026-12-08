import { execFileSync } from "node:child_process";
import path from "node:path";
import { expect, it } from "vitest";

const SCRIPT = path.resolve(
  import.meta.dirname,
  "../.github/scripts/changed-paths.sh",
);

const jobsFor = (...files: string[]) =>
  Object.fromEntries(
    execFileSync("bash", [SCRIPT], {
      input: files.join("\n"),
      encoding: "utf8",
    })
      .trim()
      .split("\n")
      .map((line) => {
        const [key, value] = line.split("=");
        return [key, value === "true"];
      }),
  );

const none = {
  app_checks: false,
  app_deploy: false,
  redirect: false,
  cache: false,
};

it.each([
  ["docs only", ["docs/roadmap.md", "README.md"], none],
  ["dependabot config", [".github/dependabot.yml"], none],
  [
    "app source",
    ["src/app/page.tsx"],
    { ...none, app_checks: true, app_deploy: true },
  ],
  ["e2e specs", ["tests/e2e/login.spec.ts"], { ...none, app_checks: true }],
  ["unit tests", ["src/lib/money.test.ts"], { ...none, app_checks: true }],
  ["lint config", ["biome.json"], { ...none, app_checks: true }],
  ["Dockerfile", ["Dockerfile"], { ...none, app_deploy: true }],
  [
    "redirect service",
    ["services/redirect/src/server.ts"],
    { ...none, redirect: true },
  ],
  [
    "lockfile",
    ["pnpm-lock.yaml"],
    { app_checks: true, app_deploy: true, redirect: false, cache: true },
  ],
  [
    "devserver workflow",
    [".github/workflows/devserver.yaml"],
    { app_checks: true, app_deploy: true, redirect: true, cache: true },
  ],
  [
    "deploy workflow",
    [".github/workflows/deploy-cloud-run.yaml"],
    { app_checks: true, app_deploy: true, redirect: true, cache: true },
  ],
  ["production workflow", [".github/workflows/production.yaml"], none],
])("%s", (_name, files, expected) => {
  expect(jobsFor(...files)).toEqual(expected);
});
