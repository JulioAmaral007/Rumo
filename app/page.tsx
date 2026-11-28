import { Suspense } from "react";

import { Dashboard } from "./_dashboard/dashboard";

export default function DashboardPage() {
  return (
    <Suspense fallback={null}>
      <Dashboard />
    </Suspense>
  );
}
