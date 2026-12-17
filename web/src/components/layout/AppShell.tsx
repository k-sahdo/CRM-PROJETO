"use client";

import { Building2, Columns3, LayoutDashboard, RotateCcw, Search, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { isDemo } from "@/lib/api";
import { resetState } from "@/lib/demo/store";
import { CommandPalette } from "./CommandPalette";
import { Logo } from "./Logo";
import styles from "./AppShell.module.css";

const NAV = [
  { href: "/", label: "Painel", icon: LayoutDashboard },
  { href: "/pipeline", label: "Pipeline", icon: Columns3 },
  { href: "/contatos", label: "Contatos", icon: Users },
  { href: "/empresas", label: "Empresas", icon: Building2 },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function restoreDemo() {
    resetState();
    // The demo API keeps its own copy in memory, so a reload is the cleanest reset.
    window.location.reload();
  }

  return (
    <div className={styles.shell}>
      <a href="#conteudo" className={styles.skip}>
        Pular para o conteúdo
      </a>

      <aside className={styles.sidebar}>
        <Link href="/" className={styles.brand}>
          <Logo className={styles.logo} />
          <span>Rumo</span>
        </Link>

        <button type="button" className={styles.searchButton} onClick={() => setSearchOpen(true)}>
          <Search aria-hidden />
          <span>Buscar</span>
          <kbd className={styles.kbd} aria-label="atalho Ctrl K">
            Ctrl K
          </kbd>
        </button>

        <nav aria-label="Principal" className={styles.nav}>
          <ul>
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link href={href} className={styles.navLink} aria-current={active ? "page" : undefined}>
                    <Icon aria-hidden />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {isDemo && (
          <div className={styles.demo}>
            <p>
              <strong>Modo demonstração.</strong> Os dados ficam salvos só neste navegador.
            </p>
            <button type="button" onClick={restoreDemo}>
              <RotateCcw aria-hidden />
              Restaurar exemplo
            </button>
          </div>
        )}
      </aside>

      <main id="conteudo" className={styles.main} tabIndex={-1}>
        {children}
      </main>

      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
