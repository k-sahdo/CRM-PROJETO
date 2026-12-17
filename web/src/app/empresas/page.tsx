import type { Metadata } from "next";
import { Suspense } from "react";
import { CompaniesView } from "@/features/companies/CompaniesView";

export const metadata: Metadata = { title: "Empresas" };

export default function CompaniesPage() {
  return (
    <Suspense>
      <CompaniesView />
    </Suspense>
  );
}
