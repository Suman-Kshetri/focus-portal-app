import Image from "next/image";
import { cn } from "@/lib/utils";

type Props = { src: string; alt: string; className?: string; priority?: boolean; sizes?: string };

export function Phone({ src, alt, className, priority, sizes = "512px" }: Props) {
  return (
    <div className={cn("w-64 shrink-0 rounded-[2.5rem] border-4 border-neutral-800 bg-black p-1.5 shadow-2xl dark:border-neutral-700", className)}>
      <Image src={src} alt={alt} width={720} height={1600} preload={priority} sizes={sizes} quality={90} className="h-auto w-full rounded-[2rem]" />
    </div>
  );
}
