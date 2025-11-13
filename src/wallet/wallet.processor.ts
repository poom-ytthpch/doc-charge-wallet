// wallet.processor.ts
import { Processor, Process } from '@nestjs/bull';
import { Job } from 'bull';
import { Logger } from '@nestjs/common';
import { PrismaService } from 'src/common/prisma/prisma.service';
import { TransactionStatus } from 'generated/prisma/client';

@Processor('wallet')
export class WalletProcessor {
  private readonly logger = new Logger(WalletProcessor.name);

  constructor(private readonly repos: PrismaService) {}

  @Process('topupWallet')
  async handleTopup(job: Job<{ paymentIntentId: string }>) {
    const { paymentIntentId } = job.data;
    this.logger.log(
      `💰 [job=${job.id}] Processing topup for paymentIntentId=${paymentIntentId} (attempt ${job.attemptsMade + 1})`,
    );

    const payment = await this.repos.paymentIntent.findUnique({
      where: { id: paymentIntentId },
    });
    if (!payment) {
      this.logger.error(`PaymentIntent ${paymentIntentId} not found`);
      return;
    }

    console.log({ payment });

    if (payment.status !== 'SUCCESS') {
      this.logger.warn(
        `PaymentIntent ${paymentIntentId} not in SUCCESS state (status=${payment.status}). skip.`,
      );
      return;
    }

    const wallet = await this.repos.wallet.findUnique({
      where: { id: payment.walletId },
    });
    if (!wallet) {
      this.logger.error(
        `Wallet ${payment.walletId} not found for payment ${paymentIntentId}`,
      );
      return;
    }

    const existingTx = await this.repos.transaction.findFirst({
      where: { refId: payment.id },
    });
    if (existingTx) {
      this.logger.warn(
        `Transaction for payment ${payment.id} already exists (txId=${existingTx.id}). skipping.`,
      );
      return;
    }

    try {
      await this.repos.$transaction(async (tx) => {
        await tx.transaction.create({
          data: {
            walletId: wallet.id,
            type: 'TOPUP',
            amount: payment.amount,
            refId: payment.id,
            description: 'Topup via mock gateway (queue)',
            status: TransactionStatus.SUCCESS,
          },
        });

        await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: { increment: payment.amount } },
        });
      });

      const updatedWallet = await this.repos.wallet.findUnique({
        where: { id: wallet.id },
      });
      this.logger.log(
        `✅ Topup completed for wallet ${wallet.mobile}: +${payment.amount} => ${updatedWallet?.balance}`,
      );
    } catch (err) {
      this.logger.error(
        `Failed to process topup for payment ${paymentIntentId}: ${err?.message || err}`,
        err?.stack,
      );
      throw err;
    }
  }
}
