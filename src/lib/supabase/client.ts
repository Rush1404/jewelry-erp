import { createBrowserClient } from "@supabase/ssr";

/**
 * Browser-side Supabase client (Client Components, contexts, hooks).
 * Uses @supabase/ssr — the current recommended approach. The old
 * @supabase/auth-helpers-nextjs package is deprecated.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
