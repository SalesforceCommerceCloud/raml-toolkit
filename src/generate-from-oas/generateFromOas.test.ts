/*
 * Copyright (c) 2025, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import { expect } from "chai";
import proxyquire from "proxyquire";
import sinon from "sinon";

const pq = proxyquire.noCallThru();

function loadGenerateFromOas(execFileSync: sinon.SinonStub) {
  return pq("./generateFromOas", {
    child_process: { execFileSync },
  });
}

describe("generateFromOas", () => {
  it("builds argv with defaults when optional inputs are omitted", () => {
    const execFileSync = sinon.stub();
    const mod = loadGenerateFromOas(execFileSync);

    mod.generateFromOas({
      inputSpec: "spec.yaml",
      outputDir: "out",
      templateDir: "templates",
    });

    expect(execFileSync.calledOnce).to.be.true;
    const [command, args] = execFileSync.args[0];
    expect(command).to.equal("openapi-generator-cli");
    expect(args).to.deep.equal([
      "generate",
      "-i",
      "spec.yaml",
      "-o",
      "out",
      "-t",
      "templates",
      "-g",
      "typescript-fetch",
      "-c",
      mod.DEFAULT_CONFIG_PATH,
    ]);
    // No --skip-validate-spec and no extra flags were appended.
    expect(args).to.not.include("--skip-validate-spec");
  });

  it("honors a custom generator, config file, skipValidateSpec and flags", () => {
    const execFileSync = sinon.stub();
    const mod = loadGenerateFromOas(execFileSync);

    mod.generateFromOas({
      inputSpec: "spec.yaml",
      outputDir: "out",
      templateDir: "templates",
      configFile: "custom-config.yaml",
      generator: "typescript-axios",
      skipValidateSpec: true,
      flags: '--additional-properties "name=hello world"',
    });

    expect(execFileSync.calledOnce).to.be.true;
    const [, args] = execFileSync.args[0];
    expect(args).to.deep.equal([
      "generate",
      "-i",
      "spec.yaml",
      "-o",
      "out",
      "-t",
      "templates",
      "-g",
      "typescript-axios",
      "-c",
      "custom-config.yaml",
      "--skip-validate-spec",
      "--additional-properties",
      "name=hello world",
    ]);
  });
});
