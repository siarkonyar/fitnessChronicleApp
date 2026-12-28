/** The coach's side of the chat while a reply is being made. */
import CoachProgressBubble from "@/components/ai/CoachProgressBubble";
import { render, screen } from "@testing-library/react-native";
import React from "react";

jest.mock("@/lib/dateUtils", () => ({ getTodayString: () => "2026-12-27" }));
jest.mock("@react-native-firebase/firestore", () => ({}));

test("says the message is being sent until the server reports a step", async () => {
  await render(<CoachProgressBubble progress={{ steps: [], text: "" }} />);

  expect(screen.getByText("Sending your message")).toBeTruthy();
});

test("lists the steps and announces the running one", async () => {
  await render(
    <CoachProgressBubble
      progress={{
        steps: [
          { step: "thinking" },
          { step: "readingWorkouts", startDate: "2026-12-01", endDate: "2026-12-27" },
        ],
        text: "",
      }}
    />,
  );

  expect(screen.getByText("Thinking about your question")).toBeTruthy();
  expect(screen.getByText("Reading your workouts, 1 Dec – 27 Dec")).toBeTruthy();
  expect(screen.getByLabelText("Reading your workouts, 1 Dec – 27 Dec")).toBeTruthy();
});

test("shows the reply as it is written, with nothing to report yet", async () => {
  await render(
    <CoachProgressBubble progress={{ steps: [{ step: "thinking" }], text: "You trained" }} />,
  );

  expect(screen.getByText("You trained")).toBeTruthy();
  expect(screen.queryByText("Thinking about your question")).toBeNull();
  expect(screen.queryByLabelText("Report this answer")).toBeNull();
});
