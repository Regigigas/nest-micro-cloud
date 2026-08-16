import { HttpException, HttpStatus } from '@nestjs/common';
import { ErrorCode } from '@app/contracts';

export class BusinessException extends HttpException {
  constructor(
    public readonly code: ErrorCode | number,
    message: string,
    status: HttpStatus | number = HttpStatus.BAD_REQUEST,
  ) {
    super({ code, message }, status);
  }
}
