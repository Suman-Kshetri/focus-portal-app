"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { navLinks } from "@/lib/site";
import { cn } from "@/lib/utils";

export function MobileMenu() {
  return (
    <Sheet>
      <SheetTrigger className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "md:hidden")} aria-label="Open menu">
        <Menu />
      </SheetTrigger>
      <SheetContent>
        <SheetTitle className="font-bold">Menu</SheetTitle>
        {navLinks.map((l) => (
          <SheetClose key={l.href} nativeButton={false} render={<Link href={l.href} />} className="py-2">
            {l.label}
          </SheetClose>
        ))}
      </SheetContent>
    </Sheet>
  );
}
