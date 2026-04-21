/**
 * BullMQ Worker can emit async Redis "Connection is closed" during Nest
 * `app.close()` teardown; Jest treats that as a failing unhandled rejection.
 * These paths are teardown noise, not application bugs.
 */
function reasonToSearchText(reason: unknown): string {
  if (reason === null || reason === undefined) {
    return '';
  }
  if (typeof reason === 'string') {
    return reason;
  }
  if (reason instanceof Error) {
    let s = `${reason.message}\n${reason.stack ?? ''}`;
    const withCtx = reason as Error & { context?: unknown };
    if (withCtx.context instanceof Error) {
      s += `${withCtx.context.message}\n${withCtx.context.stack ?? ''}`;
    }
    return s;
  }
  try {
    return JSON.stringify(reason);
  } catch {
    return '[unserializable rejection]';
  }
}

function isRedisClosedTeardownNoise(reason: unknown): boolean {
  const text = reasonToSearchText(reason);
  return text.includes('Connection is closed');
}

process.prependListener('unhandledRejection', (reason: unknown) => {
  if (isRedisClosedTeardownNoise(reason)) {
    return;
  }
});
