// Why something can't be migrated, in words for the person who runs the codemod.
export class Problem extends Error {}

export function fail(reason: string): never {
  throw new Problem(reason);
}

// The result, or the reason when it can't be migrated.
export function attempt<Result>(action: () => Result): { result?: Result; problem: string | null } {
  try {
    return { result: action(), problem: null };
  } catch (error) {
    if (error instanceof Problem) return { problem: error.message };
    throw error;
  }
}
