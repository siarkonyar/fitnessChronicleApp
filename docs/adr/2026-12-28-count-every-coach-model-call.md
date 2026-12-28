# Count every model call in a coach turn and raise the free allowance

- Date: 2026-12-28
- Status: Accepted
- Related: #113, #116, #117

## Context

A coach turn that looks something up makes several Gemini calls, but Genkit's
`response.usage` holds only the last one. The allowance, usage bar, `ai_turn` log,
and PostHog were all too low for these turns.

## Decision

- Count usage in a per-turn Genkit model middleware, which runs around every call.
- Raise the free cap from 40,000 to 60,000 tokens as a provisional value, so
  full counting does not shrink the free tier too much. Keep the headroom at 5,000,
  which leaves 55,000 spendable. The final limits are left to #117.
- Record the tokens of failed turns in the log and PostHog, but do not charge them.

## Alternatives considered

- Run the tool loop ourselves: more code and more risk for the same numbers.
- Upgrade Genkit: 1.45.0 has the same problem (genkit-ai/genkit#2325).
- Keep the old cap: full counting would use it up faster.
- Raise the headroom to 10,000: it fits a program turn better, but lowers what
  every tier can spend. Kept at 5,000.
- Measure before changing the cap: users would lose allowance in the meantime.

## Changes

- `functions/src/ai/usageMeter.ts` is new; the coach flow and callable use it.
- `functions/src/quota/caps.ts` has the new free cap.
- Unit tests run the real tool loop and Gemini plugin with a fake network.

## Consequences

- A test with real Gemini matched our count exactly. One program conversation used
  39,163 tokens with a year of sample workouts, so the free cap covers about one
  such program; a second only gets through by overshooting. The estimate
  without history is 12,000 to 15,000. #116 covers cheaper lookups.
- The free cap is 50% higher in counted tokens. The last turn can still overshoot it.
- A program turn (26,343 tokens in that test) started near the limit can overshoot
  the cap. It finishes and is charged in full.
- Reported usage steps up at deployment. Stored totals are not corrected.
- A model call that itself fails reports no usage, so its tokens stay unknown.
- Streaming (#105) uses the same meter, so its test now expects the summed totals.
