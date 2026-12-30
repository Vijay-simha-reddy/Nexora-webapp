export const ROLES = ["owner", "admin", "developer", "viewer"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = {
  "org:read": ["owner", "admin", "developer", "viewer"],
  "org:update": ["owner", "admin"],
  "org:delete": ["owner"],
  "providers:manage": ["owner", "admin"],
  "agents:write": ["owner", "admin", "developer"],
  "agents:delete": ["owner", "admin"],
  "agents:publish": ["owner", "admin", "developer"],
  "knowledge:write": ["owner", "admin", "developer"],
  "knowledge:delete": ["owner", "admin"],
  "playground:use": ["owner", "admin", "developer"],
  "audit:read": ["owner", "admin"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;
export const can = (role: Role | undefined, permission: Permission): boolean =>
  !!role && (PERMISSIONS[permission] as readonly Role[]).includes(role);

export const PROVIDERS = ["groq", "openai", "openrouter", "huggingface"] as const;
export type ProviderId = (typeof PROVIDERS)[number];

export const PROVIDER_INFO: Record<ProviderId, { name: string; description: string; needsKey: boolean }> = {
  groq: { name: "Groq", description: "Fast open models. The default provider for new agents.", needsKey: false },
  openai: { name: "OpenAI", description: "Bring your own API key.", needsKey: true },
  openrouter: { name: "OpenRouter", description: "Many models behind one key.", needsKey: true },
  huggingface: { name: "Hugging Face", description: "Inference Providers with your access token.", needsKey: true },
};

export type AgentStatus = "draft" | "processing" | "published" | "disabled" | "failed";

export const AGENT_ICONS = ["bot", "message", "headset", "book", "cart", "briefcase", "brain", "wrench"] as const;
export type AgentIcon = (typeof AGENT_ICONS)[number];

export interface AgentConfig {
  systemPrompt: string;
  personality: string;
  behaviour: string;
  welcomeMessage: string;
  fallbackResponse: string;
  provider: ProviderId;
  model: string;
  temperature: number;
  maxTokens: number;
  topP: number | null;
  knowledgeBaseIds: string[];
  topK: number;
  similarityThreshold: number;
  contextWindow: number;
  historyLimit: number;
  streaming: boolean;
  strictKnowledge: boolean;
  /** Set by the server from the agent's MCP servers. */
  mcpTools: { serverId: string; name: string }[];
}

export interface Source {
  n: number;
  documentId: string;
  knowledgeBaseId: string;
  filename: string;
  page: number | null;
  score: number;
  snippet: string;
  cited?: boolean;
}

export interface RunMetrics {
  provider: ProviderId;
  model: string;
  inputTokens: number;
  outputTokens: number;
  estimated: boolean;
  cost: number | null;
  latencyMs: number;
  retrievalMs: number;
  usedFallback: boolean;
  toolCalls?: { name: string; ok: boolean }[];
}

export type ChatStreamEvent =
  | { type: "meta"; conversationId: string; sources: Source[] }
  | { type: "delta"; text: string }
  | { type: "tool"; name: string; status: "running" | "done" | "failed" }
  | { type: "done"; messageId: string; sources: Source[]; metrics?: RunMetrics }
  | { type: "error"; message: string };

export interface WidgetAppearance {
  title: string;
  color: string;
  position: "bottom-right" | "bottom-left";
  showBranding: boolean;
  brandingText: string;
}
