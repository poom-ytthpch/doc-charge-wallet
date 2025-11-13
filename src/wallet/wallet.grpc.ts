import { Controller, Get } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { GrpcMethod } from '@nestjs/microservices';
import { Metadata } from '@grpc/grpc-js';
import { wallet } from 'src/types/grpc/proto/server/wallet';
import { get } from 'lodash';
import { PrismaService } from 'src/common/prisma/prisma.service';
@Controller()
export class WalletGrpc {
  constructor(
    private readonly walletService: WalletService,
    private repos: PrismaService,
  ) {}

  @GrpcMethod('WalletService', 'UpdateBalance')
  async updateBalance(
    data: wallet.UpdateBalanceRequest,
    metadata: Metadata,
  ): Promise<wallet.CreateWalletResponse> {
    try {
      const { mobile, amount } = data;

      if (!mobile || !amount) {
        return {
          data: undefined,
          status: 400,
          message: 'Mobile and amount is required',
        };
      }

      const wallet = await this.walletService.updateBalance({ mobile, amount });

      return {
        data: {
          ...wallet,
          userId: wallet?.userId || '',
          createdAt: wallet.createdAt.getTime(),
          updatedAt: wallet.updatedAt.getTime(),
        },
        status: 200,
        message: 'success',
      };
    } catch (error) {
      return {
        data: undefined,
        status: 500,
        message: error.message,
      };
    }
  }

  @GrpcMethod('WalletService', 'CreateWallet')
  async createWallet(
    data: wallet.CreateWalletRequest,
    metadata: Metadata,
  ): Promise<wallet.CreateWalletResponse> {
    try {
      if (
        data.mobile === undefined ||
        data.mobile === null ||
        data.mobile === ''
      ) {
        return {
          data: undefined,
          status: 400,
          message: 'Mobile is required',
        };
      }

      const isExist = await this.repos.wallet.findUnique({
        where: {
          mobile: data.mobile,
        },
      });

      if (isExist) {
        return {
          data: undefined,
          status: 400,
          message: 'Wallet already exist',
        };
      }

      const mobile = get(data, 'mobile', null);

      const wallet = await this.walletService.create({ mobile });

      return {
        data: {
          ...wallet,
          userId: wallet?.userId || '',
          createdAt: wallet.createdAt.getTime(),
          updatedAt: wallet.updatedAt.getTime(),
        },
        status: 200,
        message: 'success',
      };
    } catch (error) {
      return {
        data: undefined,
        status: 500,
        message: error.message,
      };
    }
  }
}
