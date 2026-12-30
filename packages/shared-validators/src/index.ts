import { z } from "zod";
import { AGENT_ICONS, PROVIDERS } from "@pkg/shared-types";

export const objectId = z.string().regex(/^[A-Za-z0-9]{8}$/, "Invalid id");
const text = (max: number) => z.string().trim().max(max);
const name = z.string().trim().min(2, "At least 2 characters").max(80);
const email = z.email("Enter a valid email").trim().toLowerCase().max(200);
export const websiteSourceSchema = z.object({ url: z.string().trim().url("Enter a full address, such as https://example.com").max(2000), crawl: z.boolean().default(false) });
export const qaSourceSchema = z.object({ question: text(500).min(3, "Enter a question"), answer: text(10_000).min(1, "Enter an answer") });
export const textSourceSchema = z.object({ title: text(120).min(2, "Enter a title"), content: text(50_000).min(10, "Enter at least 10 characters") });

export const password = z
  .string()
  .min(10, "At least 10 characters")
  .max(128)
  .regex(/[a-z]/i, "Include a letter")
  .regex(/[0-9]/, "Include a number");

/** One person per company account. */
export const signupSchema = z.object({
  name,
  email,
  password,
  organizationName: z.string().trim().min(2, "Enter your company name").max(80),
});
export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password").max(128) });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ token: z.string().min(1).max(200), password });
export const verifySchema = z.object({ token: z.string().min(1).max(200) });

export const orgUpdateSchema = z.object({
  name: name.optional(),
  dailyTokenLimit: z.number().int().min(0).max(1_000_000_000).nullable().optional(),
});
export const agentConfigSchema = z.object({
  systemPrompt: text(8000).default("You are a helpful assistant."),
  personality: text(1000).default(""),
  behaviour: text(4000).default(""),
  welcomeMessage: text(500).default("Hi! How can I help you today?"),
  fallbackResponse: text(500).default("Sorry, I don't have enough information to answer that."),
  provider: z.enum(PROVIDERS).default("groq"),
  model: text(200).default(""),
  temperature: z.number().min(0).max(2).default(0.3),
  maxTokens: z.number().int().min(16).max(16000).default(1024),
  topP: z.number().min(0).max(1).nullable().default(null),
  knowledgeBaseIds: z.array(objectId).max(10).default([]),
  topK: z.number().int().min(1).max(20).default(5),
  similarityThreshold: z.number().min(0).max(1).default(0.3),
  contextWindow: z.number().int().min(1000).max(200_000).default(8000),
  historyLimit: z.number().int().min(0).max(50).default(10),
  streaming: z.boolean().default(true),
  strictKnowledge: z.boolean().default(false),
  mcpTools: z.array(z.object({ serverId: objectId, name: z.string().max(128) })).max(128).default([]),
});

export const avatarSchema = z.object({
  icon: z.enum(AGENT_ICONS).default("bot"),
  color: z.string().regex(/^#[0-9a-f]{6}$/i).default("#1f5fcc"),
});

export const agentCreateSchema = z.object({
  name,
  description: text(500).default(""),
  category: text(60).default("General"),
  avatar: avatarSchema.prefault({}),
  config: agentConfigSchema.prefault({}),
});
export const agentUpdateSchema = z.object({
  name: name.optional(),
  description: text(500).optional(),
  category: text(60).optional(),
  avatar: avatarSchema.optional(),
  config: agentConfigSchema.optional(),
});

export const providerKeySchema = z.object({ apiKey: z.string().trim().min(8).max(400).regex(/^\S+$/, "No spaces allowed") });

export const mcpServerSchema = z.object({
  name,
  url: z.string().trim().max(500).pipe(z.url("Enter a valid URL")),
  token: z.string().trim().max(2000).regex(/^\S*$/, "No spaces allowed").optional(),
});
export const mcpShareSchema = z.object({ shareSignIn: z.boolean() });
export const mcpToolsSchema = z.object({ enabled: z.array(z.string().max(128)).max(64) });

export const chatSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  conversationId: objectId.optional(),
});

const domain = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^(\*\.)?(localhost|[a-z0-9-]+(\.[a-z0-9-]+)+)(:\d{1,5})?$/, "Use a host such as example.com, *.example.com or localhost:3000");
export const widgetSchema = z.object({
  enabled: z.boolean(),
  allowedDomains: z.array(domain).max(50),
  appearance: z.object({
    title: text(60),
    color: z.string().regex(/^#[0-9a-f]{6}$/i),
    position: z.enum(["bottom-right", "bottom-left"]),
    showBranding: z.boolean(),
    brandingText: text(60),
  }),
  rateLimitPerMinute: z.number().int().min(1).max(1000),
  dailyMessageLimit: z.number().int().min(1).max(1_000_000),
});
