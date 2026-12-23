/*
 * Copyright (c) 2025, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

/**
 * Split a legacy flags string into an array of arguments WITHOUT invoking a
 * shell. This lets callers accept the historical single-string `flags` option
 * (e.g. `--additional-properties "name=hello world"`) while passing the result
 * as a discrete argv array to `execFile`/`execFileSync`, so shell metacharacters
 * in the string are never interpreted by `/bin/sh`.
 *
 * Quoting rules mirror POSIX shell word-splitting closely enough for flag
 * parsing:
 * - Whitespace separates arguments unless it is quoted.
 * - Single and double quotes group characters; the quotes themselves are removed.
 * - A backslash escapes the next character everywhere except inside single quotes.
 * - Command substitution (`$(...)`, backticks) and variable expansion are NOT
 *   performed; those characters are preserved literally.
 *
 * @param flags - The raw flags string.
 * @returns The parsed arguments.
 * @throws If the string ends with a dangling escape or an unterminated quote.
 */
export function splitFlags(flags: string): string[] {
  const args: string[] = [];
  let current = "";
  let quote = "";
  let started = false;
  for (let i = 0; i < flags.length; i++) {
    const char = flags[i];
    if (char === "\\" && quote !== "'") {
      // POSIX rules: a backslash is a general escape when unquoted, but inside
      // double quotes it only escapes $, `, ", \ and newline. For any other
      // character inside double quotes the backslash is literal, so paths like
      // "x=C:\foo" keep their backslash.
      const next = flags[i + 1];
      const escapesNext =
        quote !== '"' ||
        next === '"' ||
        next === "\\" ||
        next === "$" ||
        next === "`" ||
        next === "\n";
      if (escapesNext) {
        if (++i >= flags.length) throw new Error("Trailing escape in flags");
        current += flags[i];
      } else {
        current += char;
      }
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
