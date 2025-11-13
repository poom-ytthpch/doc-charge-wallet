import { Module } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { WalletResolver } from './wallet.resolver';
import { WalletGrpc } from './wallet.grpc';
import { PrismaService } from 'src/common/prisma/prisma.service';
import { WalletProcessor } from './wallet.processor';
import { BullModule } from '@nestjs/bull';
import { WalletTasksService } from './wallet.task.service';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'wallet',
    }),
  ],
  controllers: [WalletGrpc],
  providers: [
    WalletResolver,
    WalletService,
    PrismaService,
    WalletProcessor,
    WalletTasksService,
  ],
})
export class WalletModule {}
