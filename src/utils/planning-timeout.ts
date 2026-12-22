export class PlanningTimeoutError extends Error {
  readonly code = "AI_PLANNING_TIMEOUT";

  constructor() {
    super("The AI trip-planning request timed out.");
    this.name = "PlanningTimeoutError";
  }
}

export function getPlanningTimeoutMs(): number {
  const timeoutMs = Number(
    process.env.AI_PLANNING_TIMEOUT_MS ?? 10000
  );

  if (
    !Number.isSafeInteger(timeoutMs) ||
    timeoutMs <= 0 ||
    timeoutMs > 10000
  ) {
    throw new Error(
      "AI_PLANNING_TIMEOUT_MS must be between 1 and 10000."
    );
  }

  return timeoutMs;
}

export function ensurePlanningActive(
  signal?: AbortSignal
): void {
  if (signal?.aborted) {
    throw new PlanningTimeoutError();
  }
}

export async function withPlanningTimeout<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number = getPlanningTimeoutMs()
): Promise<T> {
  const controller = new AbortController();

  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>(
    (_, reject) => {
      timer = setTimeout(() => {
        const error = new PlanningTimeoutError();

        controller.abort(error);
        reject(error);
      }, timeoutMs);
    }
  );

  try {
    return await Promise.race([
      timeoutPromise,
      operation(controller.signal),
    ]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}