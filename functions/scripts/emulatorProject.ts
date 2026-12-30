import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Ends a script with a message. */
export const fail = (message: string): never => {
  console.error(message);
  process.exit(1);
};

/** The emulator runs in singleProjectMode under the project in .firebaserc. */
export const readProjectId = (): string => {
  const firebaserc = JSON.parse(
    readFileSync(join(__dirname, "..", "..", ".firebaserc"), "utf8"),
  ) as { projects?: { default?: string } };

  return firebaserc.projects?.default ?? fail("No default project in .firebaserc");
};
