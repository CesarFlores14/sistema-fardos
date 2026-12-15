import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface UserContext { id: number; nombre: string; usuario: string; correo: string; rol: string }

export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): UserContext => {
  return context.switchToHttp().getRequest().user as UserContext;
});

