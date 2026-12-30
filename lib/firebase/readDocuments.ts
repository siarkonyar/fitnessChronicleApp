import { logEvent } from "../analytics/client";
import type { QueryDoc } from "./firestoreTypes";
import type { z } from "zod";

/** The collections read this way. The names are sent to analytics. */
export type ReadCollection = "fitnessLogs" | "exerciseNames";

/**
 * The documents that can be read, with their ids.
 *
 * One that cannot, such as a log an old version saved in another shape, is
 * left out, so that it does not hide all the others. How many were left out is
 * reported, without anything from the documents themselves.
 */
export function readDocuments<Schema extends z.ZodType>(
  schema: Schema,
  docs: readonly QueryDoc[],
  collection: ReadCollection,
): z.infer<Schema>[] {
  const readable = docs.flatMap((entry) => {
    const result = schema.safeParse({ id: entry.id, ...entry.data() });
    return result.success ? [result.data] : [];
  });

  const count = docs.length - readable.length;
  if (count > 0) {
    console.warn(`Skipped ${count} unreadable documents in ${collection}`);
    logEvent("unreadable_documents_skipped", { collection, count });
  }
  return readable;
}
