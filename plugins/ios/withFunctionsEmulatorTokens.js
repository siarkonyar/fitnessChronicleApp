const { withPodfile } = require("expo/config-plugins");

const PATCH_SCRIPT = "plugins/ios/patchFunctionsEmulatorTokens.js";
const POST_INSTALL_HOOK = /^[ \t]*post_install do \|installer\|\n/m;

// Runs on every pod install, because npm ci restores the original source. A
// failure only warns: the patch matters to emulator builds alone, so it must
// not stop a production build.
const PATCH_STEP = `    # Let debug builds on a physical iPhone call the Functions emulator
    system('node', File.join(__dir__, '..', '${PATCH_SCRIPT}')) || Pod::UI.warn('Functions emulator calls will fail on a physical iPhone: ${PATCH_SCRIPT} failed.')
`;

const addPatchStep = (podfile) => {
  if (podfile.includes(PATCH_SCRIPT)) return podfile;
  if (!POST_INSTALL_HOOK.test(podfile)) {
    throw new Error("The Podfile has no post_install hook to extend.");
  }
  return podfile.replace(POST_INSTALL_HOOK, (hook) => `${hook}${PATCH_STEP}`);
};

const withFunctionsEmulatorTokens = (config) =>
  withPodfile(config, (podfileConfig) => ({
    ...podfileConfig,
    modResults: {
      ...podfileConfig.modResults,
      contents: addPatchStep(podfileConfig.modResults.contents),
    },
  }));

module.exports = withFunctionsEmulatorTokens;
module.exports.addPatchStep = addPatchStep;
