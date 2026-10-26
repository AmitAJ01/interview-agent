"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export interface AuthActionResult {
  success: boolean;
  message?: string;
  error?: string;
}

export async function signInWithEmail(formData: FormData): Promise<AuthActionResult> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { success: false, error: "Please provide both email and password." };
  }

  // Graceful fallback if Supabase credentials are not yet configured
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    cookieStore.set("interviewos_demo_user", "true", { path: "/", maxAge: 60 * 60 * 24 * 7 });
    return { success: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/", "layout");
  return { success: true };
}

export async function signUpWithEmail(formData: FormData): Promise<AuthActionResult> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const fullName = formData.get("fullName") as string;

  if (!email || !password) {
    return { success: false, error: "Please enter your email and password." };
  }

  if (password.length < 8) {
    return { success: false, error: "Password must be at least 8 characters long." };
  }

  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    cookieStore.set("interviewos_demo_user", "true", { path: "/", maxAge: 60 * 60 * 24 * 7 });
    return { success: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/auth/callback`,
    },
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { 
    success: true, 
    message: "Registration successful! Please check your email to verify your account." 
  };
}

export async function resetPasswordForEmail(formData: FormData): Promise<AuthActionResult> {
  const email = formData.get("email") as string;

  if (!email) {
    return { success: false, error: "Please provide your email address." };
  }

  if (!isSupabaseConfigured()) {
    return { 
      success: true, 
      message: "Demo Mode: A simulated password reset link has been dispatched." 
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/reset-password`,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return {
    success: true,
    message: "Password reset link has been sent to your email.",
  };
}

export async function signOutAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete("interviewos_demo_user");

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }

  revalidatePath("/", "layout");
  redirect("/login");
}

export async function enterDemoMode(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set("interviewos_demo_user", "true", { path: "/", maxAge: 60 * 60 * 24 * 7 });
  revalidatePath("/", "layout");
  redirect("/dashboard");
}
