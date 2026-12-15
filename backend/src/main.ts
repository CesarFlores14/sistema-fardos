import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './modules/app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const frontendUrl = config.get<string>('FRONTEND_URL', 'http://localhost:5173');

  const trustedProxyHops = Number(config.get('TRUST_PROXY_HOPS', 0));
  if (trustedProxyHops > 0) app.getHttpAdapter().getInstance().set('trust proxy', trustedProxyHops);

  app.setGlobalPrefix('api');
  app.enableCors({ origin: frontendUrl.split(',').map((url) => url.trim()), credentials: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

  const swagger = new DocumentBuilder()
    .setTitle('Sistema de Fardos API')
    .setDescription('API para inventario, compras, ventas, usuarios y reportes del Sistema de Fardos.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, swagger));

  await app.listen(config.get<number>('PORT', 3000), '0.0.0.0');
}
bootstrap();

