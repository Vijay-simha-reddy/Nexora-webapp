"use client";
import { AnalyticsView } from "@/components/analytics-view";
import { PageHeader } from "@/components/ui/display";

export default function Analytics() {
  return (
    <>
      <PageHeader title="Analytics" description="Conversations, performance and reliability across your agents." />
      <AnalyticsView />
    </>
  );
}
