import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export type Profile = {
  id: string;
  brand_id: string;
  name: string;
  role: "owner" | "manager" | "staff";
};

// 로그인 + 프로필(역할) 확인. 없으면 로그인 페이지로 보냄.
// 각 페이지 맨 위에서 호출해서 "누구나 들어올 수 없게" 막는 용도.
export async function requireProfile(): Promise<Profile> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, brand_id, name, role")
    .eq("id", user!.id)
    .is("deleted_at", null)
    .single();

  if (!profile) {
    // 로그인은 됐는데 회사 프로필이 없는 경우 (관리자가 아직 등록 안 함)
    redirect("/login?error=no_profile");
  }

  return profile as Profile;
}
