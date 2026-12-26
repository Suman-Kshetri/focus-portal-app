import { Download } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

type Props = { size?: "default" | "lg"; label?: string; className?: string };

export function DownloadButton({ size = "lg", label = "Download for Android", className }: Props) {
  if (!site.apkUrl) {
    return (
      <Button size={size} className={className} disabled>
        <Download /> Android build coming soon
      </Button>
    );
  }
  return (
    <a href={site.apkUrl} className={cn(buttonVariants({ size }), className)}>
      <Download /> {label}
    </a>
  );
}
