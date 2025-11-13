import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { join } from 'path';

@Module({
  imports: [
    ClientsModule.registerAsync({
      clients: [
        {
          inject: [ConfigService],
          name: 'AUTH_SERVICE',
          useFactory: (config: ConfigService) => ({
            transport: Transport.GRPC,
            options: {
              package: 'auth',
              url: `${config.get('AUTH_SERVICE')}`,
              protoPath: join(__dirname, '../../proto/client/auth.proto'),
            },
          }),
        },
      ],
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
