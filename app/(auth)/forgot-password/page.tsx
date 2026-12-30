"use client";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { api } from "@/lib/api";

export default function Forgot() {
  const send = useMutation({ mutationFn: (email: string) => api("/auth/forgot-password", "POST", { email }) });
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send.mutate(String(new FormData(e.currentTarget).get("email"))); }}>
      <h1 className="text-title">Reset your password</h1>
      {send.isSuccess ? (
        <p className="text-sm text-subtle">If an account exists for that email, a reset link is on its way.</p>
      ) : (
        <>
          <Field label="Email"><Input name="email" type="email" required autoComplete="email" /></Field>
          <Button type="submit" className="w-full" loading={send.isPending}>Send reset link</Button>
        </>
      )}
      <Link className="block text-center text-sm text-primary-text" href="/login">Back to sign in</Link>
    </form>
  );
}
