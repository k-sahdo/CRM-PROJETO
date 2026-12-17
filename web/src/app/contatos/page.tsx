import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactsView } from "@/features/contacts/ContactsView";

export const metadata: Metadata = { title: "Contatos" };

export default function ContactsPage() {
  return (
    <Suspense>
      <ContactsView />
    </Suspense>
  );
}
