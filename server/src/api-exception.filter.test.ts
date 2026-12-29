import { BadRequestException, HttpException, Logger, NotFoundException } from "@nestjs/common";
import type { ArgumentsHost } from "@nestjs/common";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiExceptionFilter } from "./api-exception.filter.js";

function mockHost(): { host: ArgumentsHost; status: ReturnType<typeof vi.fn>; json: ReturnType<typeof vi.fn> } {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
    }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe("ApiExceptionFilter", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("maps 400 and other 4xx errors to http codes instead of internal", () => {
    const filter = new ApiExceptionFilter();
    const badRequest = mockHost();
    filter.catch(new BadRequestException("invalid"), badRequest.host);
    expect(badRequest.status).toHaveBeenCalledWith(400);
    expect(badRequest.json).toHaveBeenCalledWith({ error: { code: "http: 400", message: "invalid" } });

    const missing = mockHost();
    filter.catch(new NotFoundException("gone"), missing.host);
    expect(missing.json).toHaveBeenCalledWith({ error: { code: "http: 404", message: "gone" } });

    const conflict = mockHost();
    filter.catch(new HttpException("busy", 409), conflict.host);
    expect(conflict.json).toHaveBeenCalledWith({ error: { code: "http: 409", message: "busy" } });
  });

  it("keeps an explicit domain error code", () => {
    const filter = new ApiExceptionFilter();
    const target = mockHost();
    filter.catch(
      new HttpException({ error: { code: "auth: invalid_otp", message: "bad code" } }, 401),
      target.host,
    );
    expect(target.status).toHaveBeenCalledWith(401);
    expect(target.json).toHaveBeenCalledWith({
      error: { code: "auth: invalid_otp", message: "bad code" },
    });
  });

  it("logs the stack of unhandled errors and hides it from the response", () => {
    const errorSpy = vi.spyOn(Logger.prototype, "error").mockImplementation(() => undefined);
    const filter = new ApiExceptionFilter();
    const target = mockHost();
    const failure = new Error("boom");
    filter.catch(failure, target.host);

    expect(errorSpy).toHaveBeenCalledWith("Unhandled error", failure.stack);
    expect(target.status).toHaveBeenCalledWith(500);
    expect(target.json).toHaveBeenCalledWith({
      error: { code: "internal", message: "Internal server error" },
    });
    expect(JSON.stringify(target.json.mock.calls[0]?.[0])).not.toMatch(/boom|stack/i);
  });
});
