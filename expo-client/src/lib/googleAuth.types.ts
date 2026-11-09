export type GoogleAuth = {
  /** Returns a Google ID token, or null if the user closed the dialog. */
  signIn: () => Promise<string | null>;
  signOut: () => Promise<void>;
};
