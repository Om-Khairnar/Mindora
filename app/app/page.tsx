import type { Metadata } from "next";
import { Suspense } from "react";
import { WorkspaceApp } from "@/components/workspace/workspace-app";

export const metadata: Metadata = { title: "Workspace" };

export default function AppPage() {
  return (
    <Suspense fallback={<div className="flex-1" aria-busy="true" />}>
      <WorkspaceApp />
    </Suspense>
  );
}
