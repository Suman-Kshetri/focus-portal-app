import Image from "next/image";
import { Bell, FolderOpen, LayoutDashboard, MessagesSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const features = [
  { icon: MessagesSquare, title: "Q&A feed", text: "Post questions with tags and images, vote, and accept the answer that solved it. Sort by newest, top or unanswered.", image: "feed", span: "md:col-span-3", tone: "bg-accent dark:bg-card" },
  { icon: FolderOpen, title: "Your files", text: "Upload documents, organise them in folders and search inside them.", image: "files", span: "md:col-span-2", tone: "bg-secondary dark:bg-card" },
  { icon: LayoutDashboard, title: "Activity overview", text: "Questions asked, solved, files uploaded and unread updates at a glance.", image: "home", span: "md:col-span-2", tone: "bg-muted dark:bg-card" },
  { icon: Bell, title: "Notifications", text: "Know when someone answers, upvotes your post or accepts your answer.", image: "notifications", span: "md:col-span-3", tone: "bg-accent dark:bg-card" },
];

export function Features() {
  return (
    <section id="features" className="mx-auto max-w-5xl px-4 py-20">
      <Badge>Features</Badge>
      <div className="mt-4 grid gap-6 md:grid-cols-2 md:items-end">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Everything you need for <span className="text-muted-foreground">focused study.</span>
        </h2>
        <p className="text-muted-foreground">Less app switching: get help, keep your notes and follow what matters from one sign-in.</p>
      </div>
      <div className="mt-10 grid gap-4 md:grid-cols-5">
        {features.map(({ icon: Icon, title, text, image, span, tone }) => (
          <Card key={title} className={cn("overflow-hidden pb-0", span, tone)}>
            <CardHeader>
              <Icon className="size-6 text-primary" />
              <CardTitle>{title}</CardTitle>
              <CardDescription>{text}</CardDescription>
            </CardHeader>
            <CardContent className="mt-auto">
              <div className="mx-auto h-64 max-w-64 overflow-hidden rounded-t-3xl border-x-4 border-t-4 border-neutral-800">
                <Image src={`/screens/${image}.webp`} alt="" width={720} height={1600} sizes="512px" quality={90} className="h-auto w-full" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
