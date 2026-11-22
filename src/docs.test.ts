import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(import.meta.dirname, "..");

function collectDocFiles(): string[] {
  const roots = ["AGENTS.md", "CLAUDE.md", "PRODUCT.md", "README.md"];
  const docDirs = ["docs/domain", "docs/engineering"];
  const files = roots.map((rel) => path.join(ROOT, rel));

  for (const dir of docDirs) {
    const absDir = path.join(ROOT, dir);
    for (const entry of readdirSync(absDir)) {
      if (entry.endsWith(".md")) {
        files.push(path.join(absDir, entry));
      }
    }
  }
  return files;
}

function headingSlugs(markdown: string): Set<string> {
  const slugs = new Set<string>();
  for (const line of markdown.split("\n")) {
    const match = /^#{1,6}\s+(.+)$/.exec(line.trim());
    if (!match) continue;
    const slug = match[1]
      .toLowerCase()
      .replace(/[`*_~()[\]{}:.,/\\'"!?]/g, "")
      .trim()
      .replace(/\s+/g, "-");
    slugs.add(slug);
  }
  return slugs;
}

describe("repository documentation integrity", () => {
  const docFiles = collectDocFiles();

  it("resolves every relative Markdown link and heading anchor", () => {
    const brokenLinks: string[] = [];

    for (const file of docFiles) {
      const relFile = path.relative(ROOT, file);
      const content = readFileSync(file, "utf8");
      const linkRegex = /\[[^\]]+\]\(([^)]+)\)/g;

      for (const match of content.matchAll(linkRegex)) {
        const rawTarget = match[1].trim();
        if (
          rawTarget.startsWith("http://") ||
          rawTarget.startsWith("https://") ||
          rawTarget.startsWith("mailto:")
        ) {
          continue;
        }

        const [filePart, anchorPart] = rawTarget.split("#");
        const targetPath = filePart
          ? path.resolve(path.dirname(file), filePart)
          : file;

        if (!existsSync(targetPath)) {
          brokenLinks.push(`${relFile} -> ${rawTarget} (missing file)`);
          continue;
        }

        if (anchorPart && targetPath.endsWith(".md")) {
          const targetSlugs = headingSlugs(readFileSync(targetPath, "utf8"));
          if (!targetSlugs.has(anchorPart.toLowerCase())) {
            brokenLinks.push(
              `${relFile} -> ${rawTarget} (missing heading #${anchorPart})`,
            );
          }
        }
      }
    }

    expect(brokenLinks).toEqual([]);
  });

  it("resolves every cited repo path in backticks", () => {
    const brokenPaths: string[] = [];
    const codePathRegex =
      /`((?:src|tests|services|\.github|docs|generated)\/[A-Za-z0-9_./-]+)`/g;

    for (const file of docFiles) {
      const relFile = path.relative(ROOT, file);
      const content = readFileSync(file, "utf8");

      for (const match of content.matchAll(codePathRegex)) {
        const cited = match[1].replace(/[.,;:]+$/, "");
        if (!existsSync(path.join(ROOT, cited))) {
          brokenPaths.push(`${relFile}: ${cited}`);
        }
      }
    }

    expect(brokenPaths).toEqual([]);
  });
});
