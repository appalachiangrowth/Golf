import { ArgumentsHost, BadRequestException, Catch } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';

/** Node's JSON parse errors quote part of the request body, which could contain a secret key. */
@Catch(BadRequestException)
export class InvalidJsonFilter extends BaseExceptionFilter {
  catch(err: BadRequestException, host: ArgumentsHost) {
    super.catch(/\bJSON\b/.test(err.message) ? new BadRequestException('The request is not valid JSON.') : err, host);
  }
}
