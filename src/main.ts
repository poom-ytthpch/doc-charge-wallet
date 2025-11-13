import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: { origin: '*' } });
  const port = process.env.PORT || 3000;
  const gRPCPort = process.env.GRPC_PORT || 9002;
  const grpcUrl = `0.0.0.0:${gRPCPort}`;

  const grpcServer = await app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      url: grpcUrl,
      package: 'wallet',
      protoPath: join(__dirname, '../proto/server/wallet.proto'),
    },
  });

  await grpcServer.listen().then(() => {
    console.log(`gRPC server is listening at ${grpcUrl}`);
  });

  const kafkaPort = process.env.KAFKA_PORT || 29092;
  const kafkaUrl = `localhost:${kafkaPort}`;

  const kafkaServer = await app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.KAFKA,
    options: {
      client: {
        brokers: [kafkaUrl],
      },
      consumer: {
        groupId: 'wallet',
      },
    },
  });

  await app.listen(port).then(() => {
    console.log(`Wallet service is running on http://localhost:${port}`);
  });

  await kafkaServer.listen().then(() => {
    console.log(`Kafka server is listening at ${kafkaUrl}`);
  });
}
bootstrap();
