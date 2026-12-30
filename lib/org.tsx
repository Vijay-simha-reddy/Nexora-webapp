"use client";
import { useMutation, useQuery, useQueryClient, type UseQueryOptions } from "@tanstack/react-query";
import { createContext, useContext } from "react";
import { toast } from "sonner";
import { can, type Permission, type Role } from "@pkg/shared-types";
import { api } from "./api";

export interface Org { id: string; name: string; role: Role }
export interface Me { user: { id: string; email: string; name: string }; organizations: Org[] }

export const OrgContext = createContext<{ me: Me; org: Org } | null>(null);

export function useOrg() {
  const ctx = useContext(OrgContext);
  if (!ctx) throw new Error("useOrg must be used inside the app shell");
  return {
    ...ctx,
    path: (p: string) => `/orgs/${ctx.org.id}${p}`,
    can: (permission: Permission) => can(ctx.org.role, permission),
  };
}

/** GET an organization-scoped resource. Cache keys include the organization id. */
export function useOrgQuery<T = any>(url: string, options?: Partial<UseQueryOptions<T>>) {
  const { org, path } = useOrg();
  return useQuery<T>({ queryKey: [org.id, url], queryFn: () => api<T>(path(url)), ...options });
}

export function useOrgMutation<V = void, R = any>(run: (path: (p: string) => string, vars: V) => Promise<R>, success?: string, onDone?: (result: R, vars: V) => void) {
  const { org, path } = useOrg();
  const client = useQueryClient();
  return useMutation<R, Error, V>({
    mutationFn: (vars) => run(path, vars),
    onSuccess: async (result, vars) => {
      await client.invalidateQueries({ queryKey: [org.id] });
      if (success) toast.success(success);
      onDone?.(result, vars);
    },
  });
}
