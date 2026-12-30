"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { loginSchema } from "@pkg/shared-validators";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { api } from "@/lib/api";

export default function Login() {
  const next = useSearchParams().get("next");
  const form = useForm<{ email: string; password: string }>({ resolver: zodResolver(loginSchema) as any });
  const login = useMutation({
    mutationFn: (v: unknown) => api("/auth/login", "POST", v),
    // Only same-site paths are followed.
    onSuccess: () => window.location.assign(next?.startsWith("/") && !next.startsWith("//") ? next : "/overview"),
  });
  const resend = useMutation({ mutationFn: () => api("/auth/resend-verification", "POST", { email: form.getValues("email") }), onSuccess: () => toast.success("Verification email sent") });
  const unverified = (login.error as any)?.details?.unverified;
  const { errors } = form.formState;
  return (
    <form onSubmit={form.handleSubmit((v) => login.mutate(v))} className="space-y-4" noValidate>
      <h1 className="text-title">Sign in</h1>
      <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" {...form.register("email")} /></Field>
      <Field label="Password" error={errors.password?.message}><Input type="password" autoComplete="current-password" {...form.register("password")} /></Field>
      {login.error && <p role="alert" className="text-sm text-danger">{login.error.message}</p>}
      {unverified && <Button variant="secondary" className="w-full" loading={resend.isPending} onClick={() => resend.mutate()}>Resend verification email</Button>}
      <Button type="submit" className="w-full" loading={login.isPending}>Sign in</Button>
      <div className="flex justify-between text-sm">
        <Link className="text-subtle hover:text-fg" href="/forgot-password">Forgot password?</Link>
        <Link className="text-primary-text" href="/signup">Create account</Link>
      </div>
    </form>
  );
}
