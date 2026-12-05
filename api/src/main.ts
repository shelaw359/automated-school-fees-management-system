import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Reject unknown fields and convert payloads to the DTO types.
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // Only the configured frontend address may call the API from a browser.
  app.enableCors({
    origin: (process.env.FRONTEND_URL ?? "http://localhost:5173")
      .split(",")
      .map((origin) => origin.trim()),
  });

  await app.listen(process.env.PORT ?? 3000);
}

void bootstrap();