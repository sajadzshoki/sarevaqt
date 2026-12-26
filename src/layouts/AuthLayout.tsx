import { Outlet } from "react-router";

/** Single-column layout for login, OTP and onboarding routes. */
export function AuthLayout() {
  return (
    <main className="flex min-h-dvh items-start px-4 pb-8 pt-safe">
      <div className="mx-auto flex w-full max-w-app flex-col gap-5">
        <Outlet />
      </div>
    </main>
  );
}
