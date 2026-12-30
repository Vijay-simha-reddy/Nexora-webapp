"use client";
import { McpIntegrations } from "@/components/mcp";
import { PageHeader } from "@/components/ui/display";

export default function Mcp() {
  return (
    <>
      <PageHeader title="MCP integrations" description="Connect a server once, then enable its tools on each agent." />
      <McpIntegrations />
    </>
  );
}
