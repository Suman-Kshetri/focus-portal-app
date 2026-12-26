export const site = {
  name: "FocusPortal",
  // Set both in .env.local and in your Vercel project settings.
  apkUrl: process.env.NEXT_PUBLIC_APK_URL ?? "",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
};

export const navLinks = [
  { href: "/#features", label: "Features" },
  { href: "/#screens", label: "Screens" },
  { href: "/#install", label: "Install" },
];

export const screens = [
  { id: "home", label: "Dashboard" },
  { id: "feed", label: "Questions" },
  { id: "files", label: "Files" },
  { id: "notifications", label: "Notifications" },
];
