import fs from "node:fs";
import path from "node:path";

import {
  allowInsecureEmulatorTokens,
  CALL_HANDLER_PATH,
} from "../patchFunctionsEmulatorTokens";
import { addPatchStep } from "../withFunctionsEmulatorTokens";

const PROJECT_ROOT = path.resolve(__dirname, "../../..");

const SWIFT_SOURCE = `    if let host = emulatorHost {
      functions.useEmulator(withHost: host, port: emulatorPort)
    }
    return functions
`;

const PODFILE = `target 'HerculeDEV' do
  post_install do |installer|
    react_native_post_install(
      installer,
      config[:reactNativePath],
    )
  end
end
`;

describe("allowInsecureEmulatorTokens", () => {
  test("allows tokens over HTTP only in debug builds with an emulator", () => {
    expect(allowInsecureEmulatorTokens(SWIFT_SOURCE)).toBe(
      `    if let host = emulatorHost {
      functions.useEmulator(withHost: host, port: emulatorPort)
      #if DEBUG
      functions.allowInsecureTokenAttachment = true
      #endif
    }
    return functions
`,
    );
  });

  test("changes nothing when the source is already patched", () => {
    const patched = allowInsecureEmulatorTokens(SWIFT_SOURCE);

    expect(allowInsecureEmulatorTokens(patched)).toBe(patched);
  });

  test("throws when the emulator call is missing", () => {
    expect(() => allowInsecureEmulatorTokens("return functions")).toThrow(
      /useEmulator/,
    );
  });

  test("still fits the installed React Native Firebase version", () => {
    const installed = fs.readFileSync(
      path.join(PROJECT_ROOT, CALL_HANDLER_PATH),
      "utf-8",
    );

    expect(allowInsecureEmulatorTokens(installed)).toContain(
      "functions.allowInsecureTokenAttachment = true",
    );
  });
});

describe("addPatchStep", () => {
  test("runs an existing patch script from the post_install hook", () => {
    const podfile = addPatchStep(PODFILE);
    const script = podfile.match(/'\.\.', '([^']+)'/)?.[1];

    expect(podfile).toMatch(/post_install do \|installer\|\n.*\n.*system\(/);
    expect(fs.existsSync(path.join(PROJECT_ROOT, script!))).toBe(true);
  });

  test("adds the step only once", () => {
    const podfile = addPatchStep(PODFILE);

    expect(addPatchStep(podfile)).toBe(podfile);
  });

  test("throws when the Podfile has no post_install hook", () => {
    expect(() => addPatchStep("target 'App' do\nend\n")).toThrow(
      /post_install/,
    );
  });
});
