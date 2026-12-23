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
import { generateFromOas } from "./generateFromOas";

describe("generator argument handling", () => {
  it("passes paths literally without executing shell commands", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "generator-test-"));
    const originalPath = process.env.PATH;
    const marker = path.join(root, "marker");
    try {
      await fs.writeFile(
        path.join(root, "openapi-generator-cli"),
        `#!/usr/bin/env node\nrequire('fs').writeFileSync(${JSON.stringify(
          path.join(root, "args")
        )}, JSON.stringify(process.argv.slice(2)));\n`
      );
      await fs.chmod(path.join(root, "openapi-generator-cli"), 0o755);
      process.env.PATH = `${root}${path.delimiter}${originalPath}`;
      const inputSpec = `spec$(touch ${marker}).yaml`;
      generateFromOas({
        inputSpec,
        outputDir: "out dir",
        templateDir: "templates",
        configFile: "config file",
        skipValidateSpec: true,
        flags: '--additional-properties "name=hello world"',
      });
      expect(await fs.pathExists(marker)).to.equal(false);
      expect(await fs.readJson(path.join(root, "args"))).to.deep.equal([
        "generate",
        "-i",
        inputSpec,
        "-o",
        "out dir",
        "-t",
        "templates",
        "-g",
        "typescript-fetch",
        "-c",
        "config file",
        "--skip-validate-spec",
        "--additional-properties",
        "name=hello world",
      ]);
    } finally {
      process.env.PATH = originalPath;
      await fs.remove(root);
    }
  });
});
