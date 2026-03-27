import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/AppShell";
import { InternalLayout } from "@/layouts/InternalLayout";
import { Landing } from "@/pages/Landing";
import { ClaimIntake } from "@/pages/ClaimIntake";
import { ClaimDone } from "@/pages/ClaimDone";
import { InternalClaims } from "@/pages/InternalClaims";
import { InternalClaimDetail } from "@/pages/InternalClaimDetail";

export default function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/claim/:id" element={<ClaimIntake />} />
        <Route path="/claim/:id/done" element={<ClaimDone />} />
        <Route path="/internal" element={<InternalLayout />}>
          <Route index element={<InternalClaims />} />
          <Route path="claim/:id" element={<InternalClaimDetail />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}
