import type { INestApplication } from '@nestjs/common';

/** Safe teardown when `compile()` failed and `app` was never set. */
export async function closeE2eApp(
  app: INestApplication | undefined,
): Promise<void> {
  if (!app) {
    return;
  }
  await app.close();
}
