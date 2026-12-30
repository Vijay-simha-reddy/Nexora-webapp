"use client";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { api } from "@/lib/api";

export default function Reset() {
  const token = useSearchParams().get("token") ?? "";
  const reset = useMutation({ mutationFn: (password: string) => api("/auth/reset-password", "POST", { token, password }) });
  if (!token) return <p className="text-sm text-subtle">This link is missing its token. <Link className="text-primary-text" href="/forgot-password">Request a new one</Link>.</p>;
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); reset.mutate(String(new FormData(e.currentTarget).get("password"))); }}>
      <h1 className="text-title">Choose a new password</h1>
      {reset.isSuccess ? (
        <p className="text-sm text-success">Your password was updated.</p>
      ) : (
        <>
          <Field label="New password" hint="10+ characters with a letter and a number" error={reset.error?.message}><Input name="password" type="password" minLength={10} required autoComplete="new-password" /></Field>
          <Button type="submit" className="w-full" loading={reset.isPending}>Update password</Button>
        </>
      )}
      <Link className="block text-center text-sm text-primary-text" href="/login">Back to sign in</Link>
    </form>
  );
}
