"use client";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

export default function Verify() {
  const token = useSearchParams().get("token") ?? "";
  const verify = useMutation({ mutationFn: () => api("/auth/verify-email", "POST", { token }) });
  return (
    <div className="space-y-4 text-center">
      <h1 className="text-title">Verify your email</h1>
      {verify.isSuccess ? (
        <><p className="text-sm text-success">Your email is verified.</p><Button asChild className="w-full"><Link href="/login">Sign in</Link></Button></>
      ) : (
        <>
          {/* A button, so that email link scanners do not consume the token. */}
          {verify.error && <p role="alert" className="text-sm text-danger">{verify.error.message}</p>}
          <Button className="w-full" disabled={!token} loading={verify.isPending} onClick={() => verify.mutate()}>Confirm email address</Button>
        </>
      )}
    </div>
  );
}
