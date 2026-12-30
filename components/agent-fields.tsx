"use client";
import Link from "next/link";
import { Controller, useFormContext } from "react-hook-form";
import { AGENT_ICONS, PROVIDER_INFO, type ProviderId } from "@pkg/shared-types";
import { useOrgQuery } from "@/lib/org";
import { AGENT_ICON } from "./agent-avatar";
import { Button } from "./ui/button";
import { Field, Input, Select, Switch, Textarea } from "./ui/form";

const useErrors = () => {
  const { formState } = useFormContext();
  return (name: string) => name.split(".").reduce<any>((o, k) => o?.[k], formState.errors)?.message as string | undefined;
};

export function BasicFields() {
  const { register, control } = useFormContext();
  const error = useErrors();
  return (
    <div className="space-y-4">
      <Field label="Agent name" error={error("name")}><Input {...register("name")} placeholder="Support assistant" /></Field>
      <Field label="Description" error={error("description")}><Textarea {...register("description")} rows={2} /></Field>
      <Field label="Category"><Input {...register("category")} /></Field>
      <Controller control={control} name="avatar" render={({ field }) => (
        <fieldset>
          <legend className="mb-2 text-[13px] font-medium">Icon</legend>
          <div className="flex flex-wrap gap-2">
            {AGENT_ICONS.map((key) => {
              const { icon: Icon, label } = AGENT_ICON[key];
              return (
                <Button key={key} variant="secondary" size="icon" className="size-9 aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary-text" aria-label={label} aria-pressed={(field.value.icon ?? "bot") === key} onClick={() => field.onChange({ ...field.value, icon: key })}>
                  <Icon />
                </Button>
              );
            })}
          </div>
        </fieldset>
      )} />
    </div>
  );
}

export function InstructionFields() {
  const { register } = useFormContext();
  const error = useErrors();
  return (
    <div className="space-y-4">
      <Field label="System prompt" hint="What the agent is and what it should do" error={error("config.systemPrompt")}><Textarea rows={6} {...register("config.systemPrompt")} /></Field>
      <Field label="Personality" error={error("config.personality")}><Input {...register("config.personality")} placeholder="Friendly, concise, professional" /></Field>
      <Field label="Behaviour instructions" error={error("config.behaviour")}><Textarea {...register("config.behaviour")} placeholder="Ask a clarifying question when the request is ambiguous." /></Field>
      <Field label="Welcome message" error={error("config.welcomeMessage")}><Input {...register("config.welcomeMessage")} /></Field>
      <Field label="Fallback response" hint="Used when the agent cannot answer" error={error("config.fallbackResponse")}><Input {...register("config.fallbackResponse")} /></Field>
    </div>
  );
}

interface Provider { id: ProviderId; hasKey: boolean; platformQuota: unknown; defaultModel: string }

/**
 * "Default" is Groq with the model chosen for you. The other entries are the providers this
 * company added a key for under Integrations, and only those let you pick a model.
 */
export function ModelFields() {
  const { register, control, watch, setValue } = useFormContext();
  const error = useErrors();
  const provider = watch("config.provider") as ProviderId;
  const model = (watch("config.model") as string) ?? "";
  const temperature = watch("config.temperature");
  const providers = useOrgQuery<Provider[]>("/providers");
  const groq = providers.data?.find((p) => p.id === "groq");
  const configured = providers.data?.filter((p) => p.hasKey) ?? [];
  // On the free tier the model is fixed, whatever the agent had before.
  const isDefault = provider === "groq" && (!model || (!!providers.data && !groq?.hasKey));
  const selected = isDefault ? "default" : provider;
  const options = [
    { value: "default", label: "Default" },
    ...configured.map((p) => ({ value: p.id as string, label: PROVIDER_INFO[p.id].name })),
  ];
  // A provider whose key was removed stays visible, so that is noticed.
  if (!options.some((o) => o.value === selected)) options.push({ value: selected, label: `${PROVIDER_INFO[provider].name} (no API key)` });

  const choose = (value: string, onChange: (id: ProviderId) => void) => {
    const id = value === "default" ? "groq" : (value as ProviderId);
    onChange(id);
    setValue("config.model", value === "default" ? "" : (configured.find((p) => p.id === id)?.defaultModel ?? ""), { shouldDirty: true });
  };

  return (
    <div className="space-y-4">
      <Controller control={control} name="config.provider" render={({ field }) => (
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-medium">Provider</span>
          <Select label="Provider" value={selected} options={options} onChange={(v) => choose(v, field.onChange)} />
          <span className="block text-xs text-subtle">
            {isDefault ? "Nothing to set up: the model is chosen for you." : "Uses your own API key."}{" "}
            <Link href="/integrations/providers" className="text-primary-text hover:underline">Add another provider</Link>
          </span>
          {providers.error && <p role="alert" className="text-xs text-danger">{providers.error.message}</p>}
        </div>
      )} />
      {!isDefault && <ModelSelect key={provider} provider={provider} value={model} error={error("config.model")} onChange={(v) => setValue("config.model", v, { shouldDirty: true, shouldValidate: true })} />}
      <Field label={`Temperature: ${temperature}`} hint="Lower is more focused, higher is more varied"><input type="range" min={0} max={2} step={0.1} className="w-full " {...register("config.temperature", { valueAsNumber: true })} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Max output tokens" error={error("config.maxTokens")}><Input type="number" {...register("config.maxTokens", { valueAsNumber: true })} /></Field>
        <Field label="Top-P" hint="Optional, 0 to 1" error={error("config.topP")}><Input type="number" step={0.05} {...register("config.topP", { setValueAs: (v) => (v === "" || v == null ? null : Number(v)) })} /></Field>
      </div>
    </div>
  );
}

function ModelSelect({ provider, value, error, onChange }: { provider: ProviderId; value: string; error?: string; onChange: (v: string) => void }) {
  const models = useOrgQuery<{ id: string }[]>(`/providers/${provider}/models`, { retry: false });
  const ids = models.data?.map((m) => m.id) ?? [];
  if (value && !ids.includes(value)) ids.unshift(value);
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-medium">Model</span>
      <Select label="Model" value={value} placeholder={models.isLoading ? "Loading models…" : "Choose a model"} options={ids.map((id) => ({ value: id, label: id }))} onChange={(v) => v && onChange(v)} />
      {(error || models.error) && <p role="alert" className="text-xs text-danger">{error ?? models.error?.message}</p>}
    </div>
  );
}

export function AdvancedFields() {
  const { register, control } = useFormContext();
  const error = useErrors();
  const number = (name: string, label: string, hint: string, step = 1) => (
    <Field label={label} hint={hint} error={error(name)}><Input type="number" step={step} {...register(name, { valueAsNumber: true })} /></Field>
  );
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {number("config.topK", "Top-K retrieval", "Passages to retrieve (1–20)")}
        {number("config.similarityThreshold", "Similarity threshold", "Minimum relevance, 0 to 1", 0.05)}
        {number("config.contextWindow", "Context window", "Token budget for the prompt and reply")}
        {number("config.historyLimit", "Conversation history", "Earlier messages sent to the model")}
      </div>
      <Controller control={control} name="config.streaming" render={({ field }) => <Switch label="Stream responses" hint="Show the reply as it is generated" checked={field.value} onChange={field.onChange} />} />
      <Controller control={control} name="config.strictKnowledge" render={({ field }) => <Switch label="Answer only from knowledge" hint="Return the fallback when nothing relevant is retrieved" checked={field.value} onChange={field.onChange} />} />
    </div>
  );
}
