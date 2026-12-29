import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { loadRootEnvFile } from "./env.js";

const KEY = "SAREVAQT_ENV_FILE_TEST";

describe("loadRootEnvFile", () => {
  afterEach(() => {
    delete process.env[KEY];
  });

  it("loads missing keys from the env file and leaves real env vars unchanged", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "sarevaqt-env-"));
    const filePath = path.join(dir, ".env");
    writeFileSync(filePath, `${KEY}=from-file\n`);

    process.env[KEY] = "from-process";
    loadRootEnvFile(filePath);
    expect(process.env[KEY]).toBe("from-process");

    delete process.env[KEY];
    loadRootEnvFile(filePath);
    expect(process.env[KEY]).toBe("from-file");
  });
});
