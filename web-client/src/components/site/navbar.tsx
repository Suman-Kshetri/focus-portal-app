import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { navLinks } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { ThemeToggle } from "./theme-toggle";

export function Navbar() {
  return (
    <header className="sticky top-3 z-40 px-4">
      <nav className="mx-auto flex h-14 max-w-4xl items-center justify-between rounded-full border bg-card/85 pr-2 pl-4 shadow-sm backdrop-blur">
        <Logo />
        <ul className="hidden gap-8 text-sm text-muted-foreground md:flex">
          {navLinks.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="hover:text-foreground">{l.label}</Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Link href="/#install" className={cn(buttonVariants({ variant: "dark" }), "hidden md:inline-flex")}>
            Get the app
          </Link>
          <MobileMenu />
        </div>
      </nav>
    </header>
  );
}
