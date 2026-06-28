import logger from "./logger";

interface RetryOptions {
  maxRetries: number;
  baseDelayMs: number;
  maxDelayMs: number;
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  options: Partial<RetryOptions> = {},
  context?: string
): Promise<T> {
  const { maxRetries = 3, baseDelayMs = 200, maxDelayMs = 5000 } = options;

  let lastError: Error | undefined;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      if (attempt < maxRetries) {
        const delay = Math.min(baseDelayMs * Math.pow(2, attempt - 1), maxDelayMs);
        logger.warn(
          { attempt, maxRetries, delayMs: delay, error: lastError.message, context },
          `Retry attempt ${attempt}/${maxRetries}`
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  logger.error(
    { maxRetries, error: lastError?.message, context },
    `All ${maxRetries} retry attempts failed`
  );

  throw lastError;
}
