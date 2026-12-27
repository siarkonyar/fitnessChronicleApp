# Stream the coach's reply and its real steps

- Date: 2026-12-27
- Status: Accepted
- Related: issue #105

## Context

The coach showed a spinner and then the whole answer at once. The issue asks for the answer to appear as it is made, with a live view of what the coach is working on.

## Decision

`chatWithCoach` streams through Firebase's own streaming callables, which React Native Firebase 27 supports. The server sends facts (the step and, for workouts, the dates); the app owns the wording. Steps come from the tools the model really requests, so nothing shown is invented.

The final result stays unchanged and authoritative, so installed builds that do not stream keep working.

## Alternatives considered

- Server-sent events through `expo/fetch`: needed only while React Native Firebase could not stream.
- A Firestore document as the stream: a write per chunk, plus new rules and deletion paths.
- A typewriter effect in the app: it would not show real progress.
- Showing the model's thought summaries: the coach thinks at the `MINIMAL` level, so they would be sparse, and raising the level costs more tokens per turn.

## Changes

- Server: `ai/progress.ts` turns Genkit chunks into progress chunks; the flow and callable forward them.
- App: `callCoach` reads the stream, `useChatBox` exposes `progress`, and `CoachProgressBubble` replaces `TypingIndicator`.
- The chat follows a growing reply only while the user is at its end.
- The clear button is off while a reply is being made, because the reply would land in the cleared chat.
- `callCoach` gives up after 75 seconds. Neither native SDK reports a stream that ends without a result, which would leave the chat sending forever.
- `coachErrors.ts` also reads the refusal reason from where Android puts it for streamed calls.

## Consequences

- The functions must be deployed before users see progress; until then the chat shows "Sending your message" and then the full reply.
- "Putting your program together" appears late, because Gemini sends a tool request only once it is complete.
