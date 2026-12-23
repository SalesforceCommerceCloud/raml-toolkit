/*
 * Copyright (c) 2025, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import { expect } from "chai";
import { splitFlags } from "./utils";

describe("splitFlags", () => {
  it("returns an empty array for an empty string", () => {
    expect(splitFlags("")).to.deep.equal([]);
  });

  it("returns an empty array for whitespace only", () => {
    expect(splitFlags("   \t  ")).to.deep.equal([]);
  });

  it("splits unquoted arguments on whitespace", () => {
    expect(
      splitFlags("-g typescript-fetch --skip-validate-spec")
    ).to.deep.equal(["-g", "typescript-fetch", "--skip-validate-spec"]);
  });

  it("collapses runs of whitespace between arguments", () => {
    expect(splitFlags("  -a   -b \t -c  ")).to.deep.equal(["-a", "-b", "-c"]);
  });

  it("keeps double-quoted values with spaces as a single argument", () => {
    expect(
      splitFlags('--additional-properties "name=hello world"')
    ).to.deep.equal(["--additional-properties", "name=hello world"]);
  });

  it("keeps single-quoted values with spaces as a single argument", () => {
    expect(splitFlags("--msg 'hello world'")).to.deep.equal([
      "--msg",
      "hello world",
    ]);
  });

  it("preserves an empty quoted argument", () => {
    expect(splitFlags('-k ""')).to.deep.equal(["-k", ""]);
  });

  it("concatenates adjacent quoted and unquoted segments", () => {
    expect(splitFlags('pre"quoted value"post')).to.deep.equal([
      "prequoted valuepost",
    ]);
  });

  it("preserves shell metacharacters literally (no substitution/expansion)", () => {
    // The $(), backtick and $ characters are kept verbatim; splitFlags never
    // evaluates them. (Whitespace still splits words unless quoted.)
    expect(splitFlags("-i spec$(whoami).yaml")).to.deep.equal([
      "-i",
      "spec$(whoami).yaml",
    ]);
    expect(splitFlags("-i `whoami`")).to.deep.equal(["-i", "`whoami`"]);
    expect(splitFlags("-i $HOME/spec")).to.deep.equal(["-i", "$HOME/spec"]);
    // When grouped by quotes, an embedded command-substitution with a space
    // stays a single literal argument.
    expect(splitFlags('-i "spec$(touch pwned).yaml"')).to.deep.equal([
      "-i",
      "spec$(touch pwned).yaml",
    ]);
  });

  it("treats a backslash as a general escape when unquoted", () => {
    expect(splitFlags("a\\ b")).to.deep.equal(["a b"]);
  });

  it("escapes shell-special characters with a backslash inside double quotes", () => {
    expect(splitFlags('"a\\"b"')).to.deep.equal(['a"b']);
    expect(splitFlags('"a\\$b"')).to.deep.equal(["a$b"]);
    expect(splitFlags('"a\\\\b"')).to.deep.equal(["a\\b"]);
  });

  it("keeps a backslash literal inside double quotes before a normal char (POSIX)", () => {
    // Windows-style path in a quoted value must not lose its backslash.
    expect(splitFlags('--additional-properties "path=C:\\foo"')).to.deep.equal([
      "--additional-properties",
      "path=C:\\foo",
    ]);
  });

  it("does NOT treat a backslash as an escape inside single quotes", () => {
    expect(splitFlags("'a\\b'")).to.deep.equal(["a\\b"]);
  });

  it("throws on a trailing escape", () => {
    expect(() => splitFlags("abc\\")).to.throw("Trailing escape in flags");
  });

  it("throws on an unterminated double quote", () => {
    expect(() => splitFlags('--msg "unterminated')).to.throw(
      "Unterminated quote in flags"
    );
  });

  it("throws on an unterminated single quote", () => {
    expect(() => splitFlags("--msg 'unterminated")).to.throw(
      "Unterminated quote in flags"
    );
  });
});
