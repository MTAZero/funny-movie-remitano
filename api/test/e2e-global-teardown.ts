const globalForRedis = globalThis as typeof globalThis & {
  __E2E_REDIS__?: { stop: () => Promise<void> };
};

export default async function globalTeardown(): Promise<void> {
  await globalForRedis.__E2E_REDIS__?.stop();
}
