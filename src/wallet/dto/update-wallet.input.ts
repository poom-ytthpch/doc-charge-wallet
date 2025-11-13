import { CreateWalletInput } from './create-wallet.input';
import { PartialType } from '@nestjs/mapped-types';

export class UpdateWalletInput extends PartialType(CreateWalletInput) {
  id: number;
}
