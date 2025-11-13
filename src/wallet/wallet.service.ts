import { Injectable } from '@nestjs/common';
import { CreateWalletInput } from './dto/create-wallet.input';
import { PrismaService } from 'src/common/prisma/prisma.service';
import { GqlError } from 'src/common/error';
import { Wallet } from 'generated/prisma/client';
import { GetBalanceByMobileResponse, TopUpResponse } from 'src/types/gql';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { updateBalanceInput } from './dto/update-balancr.input';

@Injectable()
export class WalletService {
  constructor(
    private repos: PrismaService,
    @InjectQueue('wallet') private walletQueue: Queue,
  ) {}

  async create(createWalletInput: CreateWalletInput): Promise<Wallet> {
    try {
      const wallet = await this.repos.wallet.create({
        data: {
          mobile: createWalletInput.mobile,
          balance: 0,
          currency: 'THB',
          status: 'ACTIVE',
        },
      });
      return wallet as Wallet;
    } catch (error) {
      throw GqlError.Internal(error.message);
    }
  }

  async getBalanceByMobile(
    mobile: string,
  ): Promise<GetBalanceByMobileResponse> {
    try {
      const wallet = await this.repos.wallet.findUnique({
        where: { mobile },
      });
      return { status: true, message: 'success', data: wallet as Wallet };
    } catch (error) {
      throw GqlError.Internal(error.message);
    }
  }

  async getWalletByMobile(mobile: string): Promise<Wallet> {
    try {
      const wallet = await this.repos.wallet.findUnique({
        where: { mobile },
      });
      return wallet as Wallet;
    } catch (error) {
      throw GqlError.Internal(error.message);
    }
  }

  async topUp(mobile: string, amount: number): Promise<TopUpResponse> {
    try {
      const wallet = await this.getWalletByMobile(mobile);
      if (!wallet) {
        throw GqlError.BadRequest('Wallet not found');
      }

      const payment = await this.repos.paymentIntent.create({
        data: {
          walletId: wallet.id,
          gateway: 'MOCK',
          method: 'QR',
          amount,
          status: 'SUCCESS',
        },
      });

      const existingJob = await this.walletQueue.getJob(payment.id);
      if (!existingJob) {
        await this.walletQueue.add(
          'topupWallet',
          { paymentIntentId: payment.id },
          {
            jobId: payment.id,
            attempts: 3,
            backoff: { type: 'exponential', delay: 2000 },
            removeOnComplete: true,
            removeOnFail: false,
          },
        );
      }

      return {
        message: '✅ Mock topup queued',
        status: true,
        paymentId: payment.id,
      };
    } catch (error) {
      throw GqlError.Internal(error.message);
    }
  }

  async updateBalance(input: updateBalanceInput): Promise<Wallet> {
    try {
      const updateBalance = await this.repos.wallet.update({
        where: { mobile: input.mobile },
        data: {
          balance: {
            decrement: input.amount,
          },
        },
      });

      return updateBalance as Wallet;
    } catch (error) {
      throw GqlError.Internal(error.message);
    }
  }
}
