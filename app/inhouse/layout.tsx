import type { ReactNode } from "react";
import AuthGate from "@/components/inhouse/AuthGate";
import SegGlide from "@/components/inhouse/SegGlide";

export default function InhouseLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGate>
      {children}
      <SegGlide />
    </AuthGate>
  );
}
