/**
 * Where "Report this answer" mailto links are addressed.
 *
 * One constant so the mailto builder below and the Privacy Policy / Terms
 * of Service text describing the report route stay pointed at the same
 * address if it ever changes.
 */
export const REPORT_EMAIL_ADDRESS = "siarkonyar@gmail.com";

/**
 * Builds the mailto: link for reporting a coach answer.
 *
 * A plain mailto rather than a backend call: reporting is rare enough that a
 * Cloud Function and an email-sending service would be infrastructure this
 * feature does not earn. The user's own mail app sends it, so nothing is
 * stored on our servers before the user has explicitly opted to send it.
 */
export const buildReportMailto = (
  reportedText: string,
  precedingUserText?: string,
): string => {
  const subject = "Reporting an AI coach answer";
  const context = precedingUserText
    ? `My message:\n${precedingUserText}\n\n`
    : "";
  const body = `${context}Coach's answer:\n${reportedText}\n\nWhat was wrong with this answer:\n`;

  return `mailto:${REPORT_EMAIL_ADDRESS}?subject=${encodeURIComponent(
    subject,
  )}&body=${encodeURIComponent(body)}`;
};
