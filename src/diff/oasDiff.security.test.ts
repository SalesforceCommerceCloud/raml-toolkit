/*
 * Copyright (c) 2025, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import { expect } from "chai";
import fs from "fs-extra";
import os from "os";
import path from "path";
import { oasDiffChangelog } from "./oasDiff";

describe("oasdiff path handling", () => {
  let root: string;
  let originalPath: string | undefined;
  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), "oasdiff-test-"));
    originalPath = process.env.PATH;
    await fs.writeFile(
      path.join(root, "oasdiff"),
      `#!/usr/bin/env node\nrequire('fs').appendFileSync(${JSON.stringify(
        path.join(root, "args")
      )}, JSON.stringify(process.argv.slice(2)) + '\\n');\n`
    );
    await fs.chmod(path.join(root, "oasdiff"), 0o755);
    process.env.PATH = `${root}${path.delimiter}${originalPath}`;
  });
  afterEach(async () => {
    process.env.PATH = originalPath;
    await fs.remove(root);
  });
  // Each payload embeds a different shell metacharacter that would run
  // `touch <marker>` if the spec path were ever evaluated by a shell.
  const payloads = [
    {
      name: "command substitution",
      spec: (m: string) => `spec$(touch ${m}).yaml`,
    },
    { name: "backticks", spec: (m: string) => `spec\`touch ${m}\`.yaml` },
    { name: "command separator", spec: (m: string) => `spec.yaml; touch ${m}` },
    { name: "pipe", spec: (m: string) => `spec.yaml| touch ${m}` },
    { name: "embedded quote", spec: (m: string) => `spec".yaml"; touch ${m}` },
  ];

  payloads.forEach(({ name, spec }) => {
    it(`passes a spec path containing ${name} literally without executing it`, async () => {
      const marker = path.join(root, "marker");
      const base = path.join(root, spec(marker));
      const target = path.join(root, "new spec.yaml");

      const result = await oasDiffChangelog(base, target, { format: "json" });

      expect(result).to.equal(0);
      // The marker proves no shell ever interpreted the metacharacters.
      expect(await fs.pathExists(marker)).to.equal(false);

      const calls = (await fs.readFile(path.join(root, "args"), "utf8"))
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line));
      // Find the changelog invocation by its first argument rather than by a
      // positional index (call 0 is the `--version` install check).
      const changelogCall = calls.find((args) => args[0] === "changelog");
      expect(changelogCall, "oasdiff changelog was not invoked").to.not.be
        .undefined;
      expect(changelogCall).to.deep.equal([
        "changelog",
        "-f",
        "json",
        base,
        target,
      ]);
    });
  });
});
