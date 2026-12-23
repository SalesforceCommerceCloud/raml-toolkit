/*
 * Copyright (c) 2025, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import path from "path";
import { execFileSync } from "child_process";
import { splitFlags } from "./utils";

// Path relative to project root
export const DEFAULT_CONFIG_BASE_PATH =
  "resources/generate-from-oas/config/config.yaml";

export const DEFAULT_CONFIG_PATH = path.join(
  __dirname,
  "../../",
  DEFAULT_CONFIG_BASE_PATH
);

// Path prefixed with package name, short form usable by require()
export const DEFAULT_CONFIG_PACKAGE_PATH = path.join(
  "@commerce-apps/raml-toolkit",
  path.dirname(DEFAULT_CONFIG_BASE_PATH),
  path.basename(DEFAULT_CONFIG_BASE_PATH)
);

export const generateFromOas = (args: {
  inputSpec: string;
  outputDir: string;
  templateDir: string;
  configFile?: string;
  generator?: string;
  skipValidateSpec?: boolean;
  flags?: string;
}) => {
  const {
    inputSpec,
    outputDir,
    templateDir,
    configFile,
    generator,
    skipValidateSpec,
    flags,
  } = args;
  const _configFile = configFile ? configFile : DEFAULT_CONFIG_PATH;
  const _generator = generator ? generator : "typescript-fetch";
  const generatorArgs = [
    "generate",
    "-i",
    inputSpec,
    "-o",
    outputDir,
    "-t",
    templateDir,
    "-g",
    _generator,
    "-c",
    _configFile,
  ];
  if (skipValidateSpec) generatorArgs.push("--skip-validate-spec");
  if (flags) generatorArgs.push(...splitFlags(flags));

  // NOTE: execFileSync runs the binary directly (no shell), which is what keeps
  // spec paths and flag values from being interpreted as shell syntax. On POSIX
  // (the only platform exercised by CI) `openapi-generator-cli` resolves to an
  // executable on PATH. On Windows the installed `openapi-generator-cli` is a
  // `.cmd` shim that cannot be launched without a shell; do NOT switch to
  // `{ shell: true }` to support it, as that would reintroduce the command
  // injection fixed here — resolve the shim's absolute path instead.
  execFileSync("openapi-generator-cli", generatorArgs);
};
