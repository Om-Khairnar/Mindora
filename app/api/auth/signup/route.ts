import { createAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { email, password, displayName } = await request.json();

    if (!email || !password || !displayName) {
      return NextResponse.json(
        { error: "Enter email, password, and display name." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Create the auth user (trigger will create profile)
    const { data: authData, error: authError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Skip email confirmation for demo
      user_metadata: { display_name: displayName },
    });

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }

    const userId = authData.user.id;

    // Create organization
    const { data: org, error: orgError } = await admin
      .from("organizations")
      .insert({ name: `${displayName}'s Organization` })
      .select("id")
      .single();

    if (orgError) {
      // Clean up auth user if org creation fails
      await admin.auth.admin.deleteUser(userId);
      return NextResponse.json({ error: orgError.message }, { status: 500 });
    }

    // UPDATE the profile created by trigger with organization_id
    const { error: profileError } = await admin
      .from("profiles")
      .update({
        organization_id: org.id,
        display_name: displayName,
        role: "clinician",
      })
      .eq("id", userId);

    if (profileError) {
      // Clean up
      await admin.from("organizations").delete().eq("id", org.id);
      await admin.auth.admin.deleteUser(userId);
      return NextResponse.json({ error: profileError.message }, { status: 500 });
    }

    // Sign in the user to set session cookies
    const { error: signInError } = await admin.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      return NextResponse.json({ error: signInError.message }, { status: 500 });
    }

    // Return success - the client will redirect
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    );
  }
}