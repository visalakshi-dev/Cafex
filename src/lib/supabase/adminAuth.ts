import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";

export async function requireStaffUser(): Promise<{
  user: User;
  adminClient: SupabaseClient;
} | null> {
  const serverClient = await createSupabaseServerClient();
  const adminClient = createSupabaseAdminClient();
  if (!serverClient || !adminClient) return null;

  const {
    data: { user },
    error,
  } = await serverClient.auth.getUser();

  if (error || !user) return null;
  return { user, adminClient };
}
