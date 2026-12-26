import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DownloadButton } from "./download-button";

const steps = [
  { title: "Download the APK", text: "Tap the download button on your Android phone." },
  { title: "Allow the install", text: "If Android asks, allow your browser to install this app. You can switch it off afterwards." },
  { title: "Sign in with Google", text: "Open FocusPortal, continue with Google and you are in." },
];

export function Install() {
  return (
    <section id="install" className="mx-auto max-w-5xl px-4 py-20 text-center">
      <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Install in three steps</h2>
      <ol className="mt-10 grid gap-4 text-left md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex">
            <Card className="w-full">
              <CardHeader>
                <span className="grid size-9 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{i + 1}</span>
                <CardTitle>{s.title}</CardTitle>
                <CardDescription>{s.text}</CardDescription>
              </CardHeader>
            </Card>
          </li>
        ))}
      </ol>
      <DownloadButton className="mt-10" />
    </section>
  );
}
