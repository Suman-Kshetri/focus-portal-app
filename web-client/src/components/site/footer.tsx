import Link from "next/link";
import { Logo } from "./logo";

export function Footer() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Logo />
          <p className="mt-2 text-sm text-muted-foreground">Questions, files and updates for focused study.</p>
        </div>
        <ul className="flex flex-wrap gap-6 text-sm text-muted-foreground">
          <li><Link href="/#features">Features</Link></li>
          <li><Link href="/#install">Install</Link></li>
          <li><Link href="/privacy">Privacy Policy</Link></li>
        </ul>
      </div>
      <p className="pb-6 text-center text-xs text-muted-foreground">© 2026 FocusPortal</p>
    </footer>
  );
}
