/*
 * Copyright (c) 2025, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import path from "path";
import { execFileSync } from "child_process";

// Split the legacy flags string into arguments without evaluating shell syntax.
function splitFlags(flags: string): string[] {
  const args: string[] = [];
  let current = "";
  let quote = "";
  let started = false;
  for (let i = 0; i < flags.length; i++) {
    const char = flags[i];
    if (char === "\\" && quote !== "'") {
      if (++i >= flags.length) throw new Error("Trailing escape in flags");
      current += flags[i];
      started = true;
    } else if (quote && char === quote) {
      quote = "";
    } else if (!quote && (char === "'" || char === '"')) {
      quote = char;
      started = true;
    } else if (!quote && /\s/.test(char)) {
      if (started) args.push(current);
      current = "";
      started = false;
    } else {
      current += char;
      started = true;
    }
  }
  if (quote) throw new Error("Unterminated quote in flags");
  if (started) args.push(current);
  return args;
}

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

  execFileSync("openapi-generator-cli", generatorArgs);
};
