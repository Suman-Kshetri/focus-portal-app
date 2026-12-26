import { Badge } from "@/components/ui/badge";
import { screens } from "@/lib/site";
import { Phone } from "./phone";

export function Screens() {
  return (
    <section id="screens" className="py-20">
      <h2 className="mx-auto max-w-2xl px-4 text-center text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        A dark, distraction-free interface <span className="text-muted-foreground">that is easy to follow.</span>
      </h2>
      <div className="mt-12 flex snap-x gap-6 overflow-x-auto px-6 pb-6 *:first:ml-auto *:last:mr-auto">
        {screens.map((s) => (
          <figure key={s.id} className="shrink-0 snap-center text-center">
            <Phone src={`/screens/${s.id}.webp`} alt={`${s.label} screen`} className="w-56" />
            <figcaption className="mt-4"><Badge>{s.label}</Badge></figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
