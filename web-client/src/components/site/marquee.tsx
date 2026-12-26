import { Bell, CheckCircle2, FolderOpen, Hash, ArrowBigUp, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const items = [
  { icon: CheckCircle2, label: "Accepted answers" },
  { icon: ArrowBigUp, label: "Voting" },
  { icon: Hash, label: "Topic tags" },
  { icon: FolderOpen, label: "Cloud folders" },
  { icon: Bell, label: "Notifications" },
  { icon: Users, label: "Follow people" },
];

export function Marquee() {
  return (
    <div className="overflow-hidden py-10 [mask-image:linear-gradient(to_right,transparent,black_15%,black_85%,transparent)]">
      <div className="flex w-max motion-safe:animate-[marquee_25s_linear_infinite]">
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1} className="flex gap-3 pr-3">
            {items.map(({ icon: Icon, label }) => (
              <li key={label}>
                <Badge className="px-4 py-2 text-sm whitespace-nowrap"><Icon /> {label}</Badge>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
