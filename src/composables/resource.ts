import { use, type ReactPromise } from "react";

/**
 * A tiny thenable resource compatible with React's `use()`.
 *
 * Mock services can return a value immediately, which keeps the approved first
 * paint synchronous. API and slow-network services start a pending resource;
 * the surrounding Suspense boundary shows the loading state. Errors are kept
 * on the resource so React's error boundary can render the error state.
 */
export type MaybePromise<T> = T | Promise<T>;

export interface Resource<T> extends PromiseLike<T> {
  status: "pending" | "fulfilled" | "rejected";
  value?: T;
  reason?: unknown;
}

function isThenable<T>(value: MaybePromise<T>): value is Promise<T> {
  return typeof (value as Promise<T>).then === "function";
}

export function createResource<T>(load: () => MaybePromise<T>): Resource<T> {
  let resource: Resource<T>;
  let completion: Promise<void>;

  try {
    const result = load();
    const pending = isThenable(result);
    resource = {
      status: pending ? "pending" : "fulfilled",
      value: pending ? undefined : result,
      then<R1, R2>(
        onFulfilled?: ((value: T) => R1 | PromiseLike<R1>) | null,
        onRejected?: ((reason: unknown) => R2 | PromiseLike<R2>) | null,
      ): PromiseLike<R1 | R2> {
        return completion
          .then(() => {
            if (resource.status === "rejected") throw resource.reason;
            return resource.value as T;
          })
          .then(onFulfilled, onRejected);
      },
    };
    completion = Promise.resolve(result).then(
      (value) => {
        resource.status = "fulfilled";
        resource.value = value;
      },
      (reason) => {
        resource.status = "rejected";
        resource.reason = reason;
      },
    );
  } catch (reason) {
    resource = {
      status: "rejected",
      reason,
      then<R1, R2>(
        onFulfilled?: ((value: T) => R1 | PromiseLike<R1>) | null,
        onRejected?: ((reason: unknown) => R2 | PromiseLike<R2>) | null,
      ): PromiseLike<R1 | R2> {
        return Promise.resolve()
          .then(() => {
            throw reason;
          })
          .then(onFulfilled, onRejected);
      },
    };
  }

  return resource;
}

/** React's runtime accepts this resource; the cast bridges its narrower promise union. */
export function useResource<T>(resource: Resource<T>): T {
  return use(resource as unknown as ReactPromise<T>);
}
