"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";

export async function signUpWithOrg(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const displayName = String(formData.get("displayName") ?? "").trim();

  if (!email || !password || !displayName) {
    return { error: "Enter email, password, and display name." };
  }

  const admin = createAdminClient();

  // Create the auth user
  const { data: authData, error: authError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true, // Skip email confirmation for demo
    user_metadata: { display_name: displayName },
  });

  if (authError) {
    return { error: authError.message };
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
    return { error: orgError.message };
  }

  // Create profile with organization
  const { error: profileError } = await admin.from("profiles").insert({
    id: userId,
    organization_id: org.id,
    display_name: displayName,
    role: "clinician",
  });

  if (profileError) {
    // Clean up
    await admin.from("organizations").delete().eq("id", org.id);
    await admin.auth.admin.deleteUser(userId);
    return { error: profileError.message };
  }

  // Sign in the user
  const { error: signInError } = await admin.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    return { error: signInError.message };
  }

  redirect("/app");
}

export async function ensureUserOrganization(userId: string) {
  const admin = createAdminClient();

  // Check if user already has an organization
  const { data: profile } = await admin
    .from("profiles")
    .select("organization_id")
    .eq("id", userId)
    .single();

  if (profile?.organization_id) {
    return { organizationId: profile.organization_id };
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
    return { error: orgError.message };
  }

  // Update profile
  const { error: profileError } = await admin
    .from("profiles")
    .update({ organization_id: org.id })
    .eq("id", userId);

  if (profileError) {
    return { error: profileError.message };
  }

  return { organizationId: org.id };
}