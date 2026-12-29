import { redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { homeFor, type Role } from "./sparebay";
export async function requireRole(wanted: Role) {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw redirect({ to: "/auth" });
  const r = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
  if (r.error) throw Error(r.error.message);
  const role = r.data?.[0]?.role;
  if (!role) throw Error("No account role found.");
  if (role !== wanted) throw redirect({ to: homeFor(role) });
  return { role, userId: data.user.id };
}
