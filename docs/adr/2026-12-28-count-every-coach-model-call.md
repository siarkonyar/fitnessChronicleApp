# Count every model call in a coach turn and raise the free allowance

- Date: 2026-12-28
- Status: Accepted
- Related: #113

## Context

A coach turn that looks something up makes several Gemini calls, but Genkit's
`response.usage` holds only the last one. The allowance, usage bar, `ai_turn` log,
and PostHog were all too low for these turns.

## Decision

- Count usage in a per-turn Genkit model middleware, which runs around every call.
- Raise the free cap from 40,000 to 60,000 tokens and the headroom from 5,000 to
  10,000, so the free tier still covers about three programs.
- Record the tokens of failed turns in the log and PostHog, but do not charge them.

## Alternatives considered

- Run the tool loop ourselves: more code and more risk for the same numbers.
- Upgrade Genkit: 1.45.0 has the same problem (genkit-ai/genkit#2325).
- Keep the old cap: an estimated two or three programs instead of three.
- Measure before changing the cap: users would lose allowance in the meantime.

## Changes

- `functions/src/ai/usageMeter.ts` is new; the coach flow and callable use it.
- `functions/src/quota/caps.ts` has the new cap and headroom.
- Unit tests run the real tool loop and Gemini plugin with a fake network.

## Consequences

- The caps rest on estimates (12,000 to 15,000 tokens per program conversation).
  Check them against `ai_turn` logs.
- The free cap is 50% higher in counted tokens. The last turn can still overshoot it.
- The headroom applies to every tier, so paid users stop 5,000 tokens earlier.
- Reported usage steps up at deployment. Stored totals are not corrected.
- A model call that itself fails reports no usage, so its tokens stay unknown.
- #105 changes the same flow, and its streaming test expects the old totals.
