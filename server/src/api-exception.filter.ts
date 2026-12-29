import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { Response } from "express";

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const status = exception instanceof HttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    let code = defaultErrorCode(status);
    let message = status >= 500 ? "Internal server error" : "Request failed";

    if (exception instanceof HttpException) {
      const payload = exception.getResponse();
      if (typeof payload === "string") {
        message = payload;
      } else if (payload && typeof payload === "object") {
        const body = payload as { error?: { code?: string; message?: string }; message?: string | string[] };
        if (body.error?.code) code = body.error.code;
        if (body.error?.message) message = body.error.message;
        else if (typeof body.message === "string") message = body.message;
      }
    } else {
      this.logger.error(
        "Unhandled error",
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    response.status(status).json({ error: { code, message } });
  }
}

function defaultErrorCode(status: number): string {
  if (status >= 500) return "internal";
  if (status >= 400) return `http: ${status}`;
  return "internal";
}
