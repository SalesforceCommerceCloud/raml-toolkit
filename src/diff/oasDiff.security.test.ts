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
  it("passes a spec path literally without executing command substitution", async () => {
    const marker = path.join(root, "marker");
    const base = path.join(root, `spec$(touch ${marker}).yaml`);
    const target = path.join(root, "new spec.yaml");
    const result = await oasDiffChangelog(base, target, { format: "json" });
    expect(result).to.equal(0);
    expect(await fs.pathExists(marker)).to.equal(false);
    const calls = (await fs.readFile(path.join(root, "args"), "utf8"))
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));
    expect(calls[1]).to.deep.equal(["changelog", "-f", "json", base, target]);
  });
});
