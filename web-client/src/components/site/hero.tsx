import Link from "next/link";
import { Smartphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { DownloadButton } from "./download-button";
import { Phone } from "./phone";

export function Hero() {
  return (
    <section className="overflow-hidden px-4 pt-20 text-center">
      <Badge><Smartphone className="text-primary" /> Android app for students and developers</Badge>
      <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
        Ask, answer and keep your study files <span className="text-primary">in one place</span>
      </h1>
      <p className="mx-auto mt-5 max-w-xl text-muted-foreground text-balance">
        FocusPortal brings a Q&amp;A feed, your own cloud folders and instant activity updates into a single focused app.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <DownloadButton />
        <Link href="#screens" className={buttonVariants({ size: "lg", variant: "outline" })}>
          See the app
        </Link>
      </div>
      <div className="relative mx-auto mt-16 h-[30rem] max-w-4xl">
        <div aria-hidden className="absolute inset-x-0 top-8 mx-auto aspect-square max-w-3xl rounded-full bg-linear-to-b from-accent to-transparent dark:from-primary/20" />
        <Phone src="/screens/feed.webp" alt="Question feed screen" className="absolute top-20 left-4 hidden -rotate-6 md:block" />
        <Phone src="/screens/files.webp" alt="My Files screen" className="absolute top-20 right-4 hidden rotate-6 md:block" />
        <Phone src="/screens/home.webp" alt="Dashboard with activity overview" priority sizes="576px" className="absolute top-0 left-1/2 w-72 -translate-x-1/2" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-32 bg-linear-to-t from-background to-transparent" />
      </div>
    </section>
  );
}
