/* global __dirname */
const fs = require("node:fs");
const path = require("node:path");

const CALL_HANDLER_PATH =
  "node_modules/@react-native-firebase/functions/ios/RNFBFunctions/RNFBFunctionsCallHandler.swift";

const TOKEN_FLAG = "allowInsecureTokenAttachment";
const USE_EMULATOR_LINE =
  /^([ \t]*)functions\.useEmulator\(withHost: host, port: emulatorPort\)$/m;

/**
 * The Firebase iOS SDK refuses to send sign-in tokens over HTTP to anything but
 * localhost, so a physical iPhone cannot call the Functions emulator on the
 * Mac. The SDK's opt-out exists only in debug builds and React Native Firebase
 * does not expose it, so it is switched on next to the emulator connection.
 */
const allowInsecureEmulatorTokens = (source) => {
  if (source.includes(TOKEN_FLAG)) return source;
  if (!USE_EMULATOR_LINE.test(source)) {
    throw new Error(
      "The functions.useEmulator call was not found in React Native Firebase. " +
        "Update plugins/ios/patchFunctionsEmulatorTokens.js for this version.",
    );
  }

  return source.replace(
    USE_EMULATOR_LINE,
    (line, indent) =>
      `${line}\n${indent}#if DEBUG\n${indent}functions.${TOKEN_FLAG} = true\n${indent}#endif`,
  );
};

const patchInstalledCallHandler = () => {
  const filePath = path.resolve(__dirname, "../..", CALL_HANDLER_PATH);
  const source = fs.readFileSync(filePath, "utf-8");
  const patched = allowInsecureEmulatorTokens(source);
  if (patched !== source) fs.writeFileSync(filePath, patched);
};

// The Podfile runs this file directly; see withFunctionsEmulatorTokens.js.
if (require.main === module) patchInstalledCallHandler();

module.exports = { allowInsecureEmulatorTokens, CALL_HANDLER_PATH };
