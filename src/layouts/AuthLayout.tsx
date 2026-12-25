import { Outlet } from "react-router";
import { Logo } from "@/components/base/Logo";

/** Single-column layout for login, OTP and onboarding routes. */
export function AuthLayout() {
  return (
    <main className="flex min-h-dvh items-center px-4 py-8">
      <div className="mx-auto flex w-full max-w-app flex-col gap-5">
        <div className="flex justify-center">
          <Logo />
        </div>
        <Outlet />
      </div>
    </main>
  );
}
