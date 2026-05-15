import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";

export async function assertAdminOrScheduler(
  req: Request,
  supabase: SupabaseClient,
  options: { allowSchedulerSecret?: boolean } = {},
) {
  const schedulerSecret = Deno.env.get("SCHEDULER_SECRET");
  const sentSchedulerSecret = req.headers.get("x-scheduler-secret");
  if (
    options.allowSchedulerSecret &&
    schedulerSecret &&
    sentSchedulerSecret &&
    schedulerSecret === sentSchedulerSecret
  ) {
    return { mode: "scheduler" as const };
  }

  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) {
    throw new Response("Missing authorization token", { status: 401 });
  }

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) {
    throw new Response("Invalid authorization token", { status: 401 });
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", userData.user.id)
    .maybeSingle();

  const metadataRole = userData.user.user_metadata?.role;
  if (profileError || (!profile?.is_admin && metadataRole !== "admin")) {
    throw new Response("Admin access required", { status: 403 });
  }

  return { mode: "admin" as const, userId: userData.user.id };
}
