import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy Policy" };

const sections = [
  { title: "What we collect", text: "From Google sign-in: your name, email address and profile photo. From your use of the app: profile details you add, questions, answers, votes, follows, notifications, and the images and files you upload." },
  { title: "Why we use it", text: "To sign you in, run the app's features and protect the service from abuse." },
  { title: "Who processes it", text: "Google (sign-in), MongoDB (database), Cloudinary (images), Tigris (files), Arcjet (abuse protection) and Vercel (hosting)." },
  { title: "What others can see", text: "Your public profile and the questions and answers you post are visible to other people." },
  { title: "Deleting your account and data", text: "Email us from the address you signed up with and ask us to delete your account and data." },
];

export default function Privacy() {
  return (
    <article className="mx-auto max-w-2xl px-4 py-20">
      <h1 className="text-4xl font-semibold tracking-tight">Privacy Policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated: 26 December 2026</p>
      {sections.map((s) => (
        <section key={s.title} className="mt-8">
          <h2 className="text-xl font-semibold">{s.title}</h2>
          <p className="mt-2 text-muted-foreground">{s.text}</p>
        </section>
      ))}
      <section className="mt-8">
        <h2 className="text-xl font-semibold">Contact</h2>
        {site.contactEmail ? (
          <a className="mt-2 block text-primary underline" href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
        ) : (
          <p className="mt-2 text-muted-foreground">Contact address not yet published.</p>
        )}
      </section>
    </article>
  );
}
