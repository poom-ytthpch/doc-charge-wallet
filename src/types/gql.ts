
/*
 * -------------------------------------------------------
 * THIS FILE WAS AUTOMATICALLY GENERATED (DO NOT MODIFY)
 * -------------------------------------------------------
 */

/* tslint:disable */
/* eslint-disable */

export class TopUpRequest {
    amount: number;
}

export class Wallet {
    id?: Nullable<string>;
    mobile?: Nullable<string>;
    balance?: Nullable<number>;
    userId?: Nullable<string>;
    currency?: Nullable<string>;
    status?: Nullable<string>;
    createdAt?: Nullable<Date>;
    updatedAt?: Nullable<Date>;
}

export class CommonResponse {
    message: string;
    status: boolean;
}

export class GetBalanceByMobileResponse {
    message: string;
    status: boolean;
    data: Wallet;
}

export class TopUpResponse {
    message: string;
    status: boolean;
    paymentId?: Nullable<string>;
}

export abstract class IQuery {
    abstract getBalance(): GetBalanceByMobileResponse | Promise<GetBalanceByMobileResponse>;
}

export abstract class IMutation {
    abstract topUp(input: TopUpRequest): TopUpResponse | Promise<TopUpResponse>;
}

type Nullable<T> = T | null;
