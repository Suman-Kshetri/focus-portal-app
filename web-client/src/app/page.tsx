import { Features } from "@/components/site/features";
import { Hero } from "@/components/site/hero";
import { Install } from "@/components/site/install";
import { Marquee } from "@/components/site/marquee";
import { Screens } from "@/components/site/screens";

export default function Home() {
  return (
    <>
      <Hero />
      <Marquee />
      <Features />
      <Screens />
      <Install />
    </>
  );
}
