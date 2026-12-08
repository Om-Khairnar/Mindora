import { createAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const admin = createAdminClient();

    // Check if user already has an organization
    const { data: profile } = await admin
      .from("profiles")
      .select("organization_id")
      .eq("id", userId)
      .single();

    if (profile?.organization_id) {
      return NextResponse.json({ organizationId: profile.organization_id });
    }

    // Get user email for org name
    const { data: { user } } = await admin.auth.admin.getUserById(userId);
    const displayName = user?.user_metadata?.display_name || user?.email?.split("@")[0] || "User";

    // Create organization
    const { data: org, error: orgError } = await admin
      .from("organizations")
      .insert({ name: `${displayName}'s Organization` })
      .select("id")
      .single();

    if (orgError) {
      return NextResponse.json({ error: orgError.message }, { status: 500 });
    }

    // Update profile
    const { error: profileError } = await admin
      .from("profiles")
      .update({ organization_id: org.id })
      .eq("id", userId);

    if (profileError) {
      return NextResponse.json({ error: profileError.message }, { status: 500 });
    }

    return NextResponse.json({ organizationId: org.id });
  } catch (error) {
    console.error("Error ensuring organization:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    );
  }
}