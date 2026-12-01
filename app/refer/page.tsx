import type { Metadata } from "next";
import { Suspense } from "react";
import { ReferFlow } from "./refer-flow";

export const metadata: Metadata = { title: "Self-test" };

export default function ReferPage() {
  return (
    <Suspense>
      <ReferFlow />
    </Suspense>
  );
}
