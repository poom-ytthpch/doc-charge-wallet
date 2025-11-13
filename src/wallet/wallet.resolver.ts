import { Resolver, Query, Mutation, Args, Context } from '@nestjs/graphql';
import { WalletService } from './wallet.service';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from 'src/common/jwt/jwt-auth-guard';
import { Roles } from 'src/common/jwt/roles.decorator';
import { RoleType } from 'src/types/common/roles';
import { TopUpRequest } from 'src/types/gql';

@Resolver('Wallet')
export class WalletResolver {
  constructor(private readonly walletService: WalletService) {}

  @UseGuards(JwtAuthGuard)
  @Roles(RoleType.USER, RoleType.ADMIN, RoleType.ROOT)
  @Query('getBalance')
  async getBalance(@Context() context) {
    return await this.walletService.getBalanceByMobile(context.req.user.mobile);
  }

  @UseGuards(JwtAuthGuard)
  @Roles(RoleType.USER, RoleType.ADMIN, RoleType.ROOT)
  @Mutation('topUp')
  async topUp(@Args('input') input: TopUpRequest, @Context() context) {
    return await this.walletService.topUp(
      context.req.user.mobile,
      input.amount,
    );
  }
}
