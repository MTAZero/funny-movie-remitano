import { NestFactory } from '@nestjs/core';
import { configureApp } from './app-bootstrap';
import { AppModule } from './app.module';

export async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  const parsed = parseInt(process.env.PORT ?? '', 10);
  const port = Number.isFinite(parsed) && parsed > 0 ? parsed : 3000;
  await app.listen(port);
}

/** Used by tests and `runBootstrapUnlessTesting` (avoids branching on env inline). */
export function isUnderTestEnvironment(): boolean {
  return process.env.NODE_ENV === 'test';
}

/** Entry side-effect (test env skips auto-start). */
export function runBootstrapUnlessTesting(): void {
  if (!isUnderTestEnvironment()) {
    // Resolve via module.exports so tests can `jest.spyOn(Main, 'bootstrap')`.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { bootstrap: run } = require('./main') as typeof import('./main');
    void run();
  }
}

runBootstrapUnlessTesting();
