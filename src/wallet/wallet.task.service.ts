// wallet.tasks.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { PrismaService } from 'src/common/prisma/prisma.service';
import moment from 'moment';
import { PaymentIntentStatus } from 'generated/prisma/enums';

@Injectable()
export class WalletTasksService {
  private readonly logger = new Logger(WalletTasksService.name);

  constructor(
    private readonly repos: PrismaService,
    @InjectQueue('wallet') private readonly walletQueue: Queue,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async checkPendingPayments() {
    try {
      this.logger.debug('Cron: checkPendingPayments running...');

      const cutoff = moment().subtract(5, 'minutes').toDate();

      const pendingPayments = await this.repos.paymentIntent.findMany({
        where: {
          status: PaymentIntentStatus.PENDING,
          createdAt: { lt: cutoff },
        },
        orderBy: { createdAt: 'asc' },
        take: 100,
      });

      this.logger.debug(`Found ${pendingPayments.length} pending payment(s)`);

      for (const p of pendingPayments) {
        await this.repos.paymentIntent.update({
          where: {
            id: p.id,
            status: PaymentIntentStatus.PENDING,
            createdAt: { lt: cutoff },
          },
          data: {
            status: PaymentIntentStatus.SUCCESS,
          },
        });

        const job = await this.walletQueue.getJob(p.id);

        if (job) {
          this.logger.debug(
            `Job already exists for payment ${p.id}, skipping enqueue`,
          );
          continue;
        }

        await this.walletQueue.add(
          'topupWallet',
          { paymentIntentId: p.id },
          {
            jobId: p.id,
            attempts: 3,
            backoff: { type: 'exponential', delay: 2000 },
            removeOnComplete: true,
            removeOnFail: false,
          },
        );

        this.logger.log(`Enqueued topup job for payment ${p.id}`);
      }
    } catch (error) {
      this.logger.error('Cron error in checkPendingPayments', error);
    }
  }
}
