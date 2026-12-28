import type { GenerationUsage } from "genkit";
import type { ModelMiddleware } from "genkit/model";

/** What one coach turn spent, over all of its model calls. */
export interface TurnUsage {
  totalTokens: number;
  inputTokens: number;
  outputTokens: number;
  thoughtsTokens: number;
}

/** Counts one turn. Never share a meter between turns. */
export interface UsageMeter {
  middleware: ModelMiddleware;
  total: () => TurnUsage;
}

const NO_USAGE: TurnUsage = {
  totalTokens: 0,
  inputTokens: 0,
  outputTokens: 0,
  thoughtsTokens: 0,
};

/**
 * Totals are summed from Gemini's own total for each call. Thinking tokens are
 * already in that total, so they must not be added to it again.
 */
const addUsage = (sum: TurnUsage, usage: GenerationUsage): TurnUsage => ({
  totalTokens: sum.totalTokens + (usage.totalTokens ?? 0),
  inputTokens: sum.inputTokens + (usage.inputTokens ?? 0),
  outputTokens: sum.outputTokens + (usage.outputTokens ?? 0),
  thoughtsTokens: sum.thoughtsTokens + (usage.thoughtsTokens ?? 0),
});

/**
 * Adds up the usage of every model call in a turn.
 *
 * Each tool round is another call, and Genkit's response.usage holds only the
 * last one (genkit-ai/genkit#2325). Middleware runs around every call, and its
 * count survives a later call that throws. A call that throws itself reports no
 * usage, so its tokens stay unknown.
 */
export const createUsageMeter = (): UsageMeter => {
  let sum = NO_USAGE;

  return {
    middleware: async (request, next) => {
      const response = await next(request);
      if (response.usage) sum = addUsage(sum, response.usage);
      return response;
    },
    total: () => sum,
  };
};
