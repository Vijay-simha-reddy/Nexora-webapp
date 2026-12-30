"use client";
import { useQueryClient } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader, SettingRow } from "@/components/ui/display";
import { Field, Input, Select } from "@/components/ui/form";
import { api } from "@/lib/api";
import { useOrg, useOrgMutation } from "@/lib/org";

export default function Settings() {
  const { me, org, can } = useOrg();
  const client = useQueryClient();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const refresh = () => client.invalidateQueries({ queryKey: ["me"] });
  const rename = useOrgMutation((p, name: string) => api(p(""), "PATCH", { name }), "Organization saved", refresh);
  const profile = useOrgMutation((_p, name: string) => api("/auth/me", "PATCH", { name }), "Profile saved", refresh);
  const submit = (run: (v: string) => void) => (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); run(String(new FormData(e.currentTarget).get("name"))); };
  return (
    <>
      <PageHeader title="Settings" description="Company, profile and appearance." />
      <div>
        <SettingRow title="Company" description="Your company name.">
          <form className="flex items-end gap-2" onSubmit={submit(rename.mutate)}>
            <Field className="flex-1" label="Name"><Input name="name" defaultValue={org.name} required minLength={2} disabled={!can("org:update")} /></Field>
            {can("org:update") && <Button type="submit" loading={rename.isPending}>Save</Button>}
          </form>
        </SettingRow>
        <SettingRow title="Profile" description={me.user.email}>
          <form className="flex items-end gap-2" onSubmit={submit(profile.mutate)}>
            <Field className="flex-1" label="Your name"><Input name="name" defaultValue={me.user.name} required minLength={2} /></Field>
            <Button type="submit" loading={profile.isPending}>Save</Button>
          </form>
        </SettingRow>
        <SettingRow title="Appearance" description="Applies to this browser only.">
          {mounted && <Select label="Theme" className="w-48" value={theme} onChange={setTheme} options={[{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }, { value: "system", label: "System" }]} />}
        </SettingRow>
      </div>
    </>
  );
}
