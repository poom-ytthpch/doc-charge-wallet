import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { GqlError } from 'src/common/error';
import { auth } from 'src/types/grpc/proto/client/auth';
import { get } from 'lodash';
@Injectable()
export class AuthService implements OnModuleInit {
  private authService: auth.AuthService;
  constructor(@Inject('AUTH_SERVICE') private authClient: ClientGrpc) {}

  onModuleInit() {
    this.authService =
      this.authClient.getService<auth.AuthService>('AuthService');
  }

  async verifyToken(token: string) {
    try {
      const verify = await firstValueFrom(
        this.authService.verifyToken({ token }),
      );

      if (!verify.status) {
        const message = get(verify, 'message') || 'Token is not valid';
        throw GqlError.Unauthorized(message);
      }

      return { status: true, message: 'success', data: verify.data };
    } catch (error) {
      throw GqlError.Internal(error.message);
    }
  }
}
