export const buildUsername = (email: string, clerkId: string, clerkUsername?: string | null) =>
  (clerkUsername ?? `${email.split("@")[0]}_${clerkId.slice(-6)}`).toLowerCase();
