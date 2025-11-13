import {
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GqlExecutionContext } from '@nestjs/graphql';
import { JwtService } from '@nestjs/jwt';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';
import { RoleType } from 'src/types/common/roles';
import { get } from 'lodash';
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly reflector: Reflector,
  ) {
    super();
  }

  getRequest(context: ExecutionContext) {
    const ctx = GqlExecutionContext.create(context);
    return ctx.getContext().req;
  }

  async canActivate(context: ExecutionContext) {
    const req = this.getRequest(context);
    const authorizationHeader = req.headers.authorization;

    if (!authorizationHeader) {
      throw new HttpException('Unauthorized', HttpStatus.UNAUTHORIZED);
    }

    const token = authorizationHeader.replace('Bearer ', '');
    const secret = this.config.get<string>('JWT_SECRET');

    try {
      const decoded = await this.jwt.verifyAsync(token, { secret });

      const payload = get(decoded, 'payload');
      const user = get(payload, 'userInfo');

      if (user?.status !== 'ACTIVE') {
        throw new HttpException('Unauthorized', HttpStatus.UNAUTHORIZED);
      }

      const requiredRoles =
        this.reflector.getAllAndOverride<RoleType[]>(ROLES_KEY, [
          context.getHandler(),
          context.getClass(),
        ]) || [];

      if (requiredRoles.length > 0) {
        const hasRole = requiredRoles.some((role) =>
          user?.roles.includes(role),
        );
        if (!hasRole) {
          throw new HttpException('Unauthorized', HttpStatus.UNAUTHORIZED);
        }
      }

      req.user = user;
      return true;
    } catch (error) {
      console.error('JWT verify failed:', error);
      throw new HttpException('Unauthorized', HttpStatus.UNAUTHORIZED);
    }
  }
}
