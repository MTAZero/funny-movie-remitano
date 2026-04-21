import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

export async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const parsed = parseInt(process.env.PORT ?? '', 10);
  const port = Number.isFinite(parsed) && parsed > 0 ? parsed : 3000;
  await app.listen(port);
}

if (process.env.NODE_ENV !== 'test') {
  void bootstrap();
}
