"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

const initialState: LoginState = {};

export function LoginForm() {
  const [state, action, pending] = useActionState(login, initialState);

  return (
    <form action={action} className="mt-8 space-y-5" noValidate>
      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-semibold">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          defaultValue="admin@bostore.vn"
          aria-describedby={state.errors?.email ? "email-error" : undefined}
          className="h-12 w-full rounded-xl border bg-white px-4 text-base outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          required
        />
        {state.errors?.email && (
          <p id="email-error" role="alert" className="mt-2 text-sm font-medium text-danger">
            {state.errors.email[0]}
          </p>
        )}
      </div>
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="password" className="text-sm font-semibold">
            Mật khẩu
          </label>
          <span className="text-xs font-medium text-muted">Tối thiểu 6 ký tự</span>
        </div>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          defaultValue="Demo@123"
          aria-describedby={state.errors?.password ? "password-error" : undefined}
          className="h-12 w-full rounded-xl border bg-white px-4 text-base outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          required
        />
        {state.errors?.password && (
          <p id="password-error" role="alert" className="mt-2 text-sm font-medium text-danger">
            {state.errors.password[0]}
          </p>
        )}
      </div>
      {state.message && (
        <p role="alert" aria-live="polite" className="rounded-xl bg-warning/10 px-4 py-3 text-sm leading-6 text-[#774b0d]">
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="flex h-12 w-full cursor-pointer items-center justify-center rounded-xl bg-primary px-5 font-semibold text-white transition hover:bg-primary-strong disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "Đang đăng nhập..." : "Đăng nhập"}
      </button>
      <a
        href="/tong-quan"
        className="flex h-12 w-full items-center justify-center rounded-xl border bg-white px-5 font-semibold text-primary transition hover:bg-surface-soft"
      >
        Xem giao diện demo
      </a>
    </form>
  );
}
