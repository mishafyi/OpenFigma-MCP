/** The licenses of the packages that are inside the built files, as they ask for: dist/THIRD-PARTY-NOTICES.txt */
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

class LicenseMissingError extends Error {}

/** `folder` is where tsup wrote its files and the list of what went into them */
export function writeNotices(folder: string): void {
  const list = join(folder, "metafile-esm.json");
  const { outputs } = JSON.parse(readFileSync(list, "utf8")) as { outputs: Record<string, { inputs: Record<string, unknown> }> };
  const inputs = Object.values(outputs).flatMap((output) => Object.keys(output.inputs));
  const packages = [...new Set(inputs.flatMap((input) => /^(?:.*\/)?node_modules\/(?:@[^/]+\/)?[^/]+/.exec(input)?.[0] ?? []))].sort();
  const notices = packages.map((path) => {
    const { name, version, license } = JSON.parse(readFileSync(join(path, "package.json"), "utf8")) as { name: string; version: string; license?: string };
    const files = readdirSync(path).filter((file) => /^(licen[cs]e|notice|copying)/i.test(file));
    if (files.length === 0 && !license) throw new LicenseMissingError(`${name} is in the built files and names no license`);
    return [`${name} ${version} (${license ?? "see below"})`, ...files.map((file) => readFileSync(join(path, file), "utf8").trim())].join("\n\n");
  });
  writeFileSync(join(folder, "THIRD-PARTY-NOTICES.txt"), `The files in this folder contain these packages.\n\n${notices.join(`\n\n${"-".repeat(80)}\n\n`)}\n`);
  rmSync(list);
}
