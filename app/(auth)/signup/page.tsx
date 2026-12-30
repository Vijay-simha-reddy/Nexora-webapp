"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { signupSchema } from "@pkg/shared-validators";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { api } from "@/lib/api";

type Values = { name: string; email: string; password: string; organizationName: string };

export default function Signup() {
  const form = useForm<Values>({ resolver: zodResolver(signupSchema) as any });
  const signup = useMutation({
    mutationFn: (v: Values) => api("/auth/signup", "POST", v),
    onSuccess: (r) => !r.verificationRequired && window.location.assign("/overview"),
  });
  const { errors } = form.formState;
  if (signup.data?.verificationRequired)
    return (
      <div className="space-y-3 text-center">
        <h1 className="text-title">Check your email</h1>
        <p className="text-sm text-subtle">We sent a verification link to {signup.variables?.email}. Open it, then sign in.</p>
        <Button asChild className="w-full"><Link href="/login">Go to sign in</Link></Button>
      </div>
    );
  return (
    <form onSubmit={form.handleSubmit((v) => signup.mutate(v))} className="space-y-4" noValidate>
      <h1 className="text-title">Create your company account</h1>
      <Field label="Your name" error={errors.name?.message}><Input autoComplete="name" {...form.register("name")} /></Field>
      <Field label="Company name" error={errors.organizationName?.message}><Input autoComplete="organization" {...form.register("organizationName")} /></Field>
      <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" {...form.register("email")} /></Field>
      <Field label="Password" hint="10+ characters with a letter and a number" error={errors.password?.message}><Input type="password" autoComplete="new-password" {...form.register("password")} /></Field>
      {signup.error && <p role="alert" className="text-sm text-danger">{signup.error.message}</p>}
      <Button type="submit" className="w-full" loading={signup.isPending}>Create account</Button>
      <p className="text-center text-sm text-subtle">Already have an account? <Link className="text-primary-text" href="/login">Sign in</Link></p>
    </form>
  );
}
