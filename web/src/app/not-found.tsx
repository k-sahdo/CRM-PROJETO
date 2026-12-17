import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";

export default function NotFound() {
  return (
    <EmptyState title="Página não encontrada" action={<Link href="/">Voltar ao painel</Link>}>
      O endereço pode ter mudado ou sido digitado errado.
    </EmptyState>
  );
}
