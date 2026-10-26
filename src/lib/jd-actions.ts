"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { JobDescription, Json } from "@/types/database";
import {
  CreateJobDescriptionInput,
  createJobDescriptionSchema,
  UpdateJobDescriptionInput,
  updateJobDescriptionSchema,
} from "@/lib/validation";
import { extractRoleProfileLocal, enhanceRoleProfileWithAI } from "@/lib/jd-extractor";
import { INITIAL_MOCK_JDS } from "@/lib/mock-data";

export interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string>;
  isDemo?: boolean;
}

/**
 * Retrieves all Job Descriptions belonging to the signed-in user,
 * ordered by most recently updated.
 */
export async function getJobDescriptionsAction(): Promise<ActionResult<JobDescription[]>> {
  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("interviewos_demo_user")?.value === "true";

  // Check Supabase authentication
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (user && !authError) {
      const { data, error } = await supabase
        .from("job_descriptions")
        .select("*")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false });

      if (error) {
        return { success: false, error: error.message };
      }

      return {
        success: true,
        data: data || [],
        isDemo: false,
      };
    }
  }

  // Fallback for Demo mode
  if (isDemoSession || !isSupabaseConfigured()) {
    const demoCookie = cookieStore.get("interviewos_demo_jds")?.value;
    let demoJDs: JobDescription[] = INITIAL_MOCK_JDS;
    if (demoCookie) {
      try {
        demoJDs = JSON.parse(demoCookie);
      } catch {
        demoJDs = INITIAL_MOCK_JDS;
      }
    }
    return {
      success: true,
      data: demoJDs,
      isDemo: true,
    };
  }

  return { success: false, error: "Unauthorized. Please sign in to view workspaces." };
}

/**
 * Creates a new Job Description workspace associated with the authenticated user.
 */
export async function createJobDescriptionAction(
  rawInput: CreateJobDescriptionInput
): Promise<ActionResult<JobDescription>> {
  // 1. Zod input validation
  const validation = createJobDescriptionSchema.safeParse(rawInput);
  if (!validation.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of validation.error.issues) {
      const path = issue.path[0] as string;
      fieldErrors[path] = issue.message;
    }
    return {
      success: false,
      error: "Validation failed. Please review the highlighted fields.",
      fieldErrors,
    };
  }

  const input = validation.data;
  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("interviewos_demo_user")?.value === "true";

  // 2. Extract local RoleProfile (deterministic, $0 cost, resilient)
  const roleProfile = extractRoleProfileLocal(
    input.title,
    input.raw_text,
    input.seniority_level
  );
  const parsedSkills = Array.from(
    new Set([...roleProfile.required_skills, ...roleProfile.preferred_skills])
  );

  // 3. Supabase live database insertion
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (user && !userError) {
      const now = new Date().toISOString();
      const insertPayload = {
        user_id: user.id,
        title: input.title,
        company: input.company,
        location: input.location || "Remote",
        employment_type: input.employment_type || "Full-time",
        seniority_level: input.seniority_level,
        raw_text: input.raw_text,
        parsed_skills: parsedSkills,
        requirements: roleProfile as unknown as Json,
        status: "active" as const,
        created_at: now,
        updated_at: now,
      };

      const { data, error } = await supabase
        .from("job_descriptions")
        .insert(insertPayload)
        .select()
        .single();

      if (error) {
        return { success: false, error: error.message };
      }

      revalidatePath("/jobs");
      revalidatePath("/dashboard");
      return { success: true, data };
    }
  }

  // 4. Demo mode persistence
  if (isDemoSession || !isSupabaseConfigured()) {
    const now = new Date().toISOString();
    const newDemoJD: JobDescription = {
      id: `demo-jd-${Date.now()}`,
      user_id: "demo-user",
      title: input.title,
      company: input.company,
      location: input.location || "Remote",
      employment_type: input.employment_type || "Full-time",
      seniority_level: input.seniority_level,
      raw_text: input.raw_text,
      parsed_skills: parsedSkills,
      requirements: roleProfile as unknown as Json,
      status: "active",
      created_at: now,
      updated_at: now,
    };

    const existingCookie = cookieStore.get("interviewos_demo_jds")?.value;
    let list: JobDescription[] = INITIAL_MOCK_JDS;
    if (existingCookie) {
      try {
        list = JSON.parse(existingCookie);
      } catch {
        list = INITIAL_MOCK_JDS;
      }
    }
    const updatedList = [newDemoJD, ...list];
    cookieStore.set("interviewos_demo_jds", JSON.stringify(updatedList), {
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    revalidatePath("/jobs");
    revalidatePath("/dashboard");
    return { success: true, data: newDemoJD };
  }

  return { success: false, error: "Unauthorized. Please sign in to create a workspace." };
}

/**
 * Updates an existing Job Description workspace.
 * Strictly verifies ownership so users can only update their own records.
 */
export async function updateJobDescriptionAction(
  id: string,
  rawInput: UpdateJobDescriptionInput
): Promise<ActionResult<JobDescription>> {
  const validation = updateJobDescriptionSchema.safeParse(rawInput);
  if (!validation.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of validation.error.issues) {
      const path = issue.path[0] as string;
      fieldErrors[path] = issue.message;
    }
    return {
      success: false,
      error: "Validation failed. Please correct the fields.",
      fieldErrors,
    };
  }

  const input = validation.data;
  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("interviewos_demo_user")?.value === "true";

  const roleProfile = extractRoleProfileLocal(
    input.title,
    input.raw_text,
    input.seniority_level
  );
  const parsedSkills = Array.from(
    new Set([...roleProfile.required_skills, ...roleProfile.preferred_skills])
  );

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from("job_descriptions")
        .update({
          title: input.title,
          company: input.company,
          location: input.location || "Remote",
          employment_type: input.employment_type || "Full-time",
          seniority_level: input.seniority_level,
          raw_text: input.raw_text,
          parsed_skills: parsedSkills,
          requirements: roleProfile as unknown as Json,
          updated_at: now,
        })
        .eq("id", id)
        .eq("user_id", user.id) // Enforce user ownership in server update
        .select()
        .single();

      if (error) {
        return { success: false, error: error.message };
      }

      revalidatePath("/jobs");
      revalidatePath("/dashboard");
      return { success: true, data };
    }
  }

  if (isDemoSession || !isSupabaseConfigured()) {
    const existingCookie = cookieStore.get("interviewos_demo_jds")?.value;
    let list: JobDescription[] = INITIAL_MOCK_JDS;
    if (existingCookie) {
      try {
        list = JSON.parse(existingCookie);
      } catch {
        list = INITIAL_MOCK_JDS;
      }
    }

    const updatedList = list.map((item) =>
      item.id === id
        ? {
            ...item,
            title: input.title,
            company: input.company,
            location: input.location || "Remote",
            seniority_level: input.seniority_level,
            raw_text: input.raw_text,
            parsed_skills: parsedSkills,
            requirements: roleProfile as unknown as Json,
            updated_at: new Date().toISOString(),
          }
        : item
    );

    cookieStore.set("interviewos_demo_jds", JSON.stringify(updatedList), {
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    const updated = updatedList.find((item) => item.id === id);
    revalidatePath("/jobs");
    revalidatePath("/dashboard");
    return { success: true, data: updated };
  }

  return { success: false, error: "Unauthorized." };
}

/**
 * Deletes a Job Description workspace.
 * Strictly verifies ownership so users cannot delete another user's records.
 */
export async function deleteJobDescriptionAction(id: string): Promise<ActionResult> {
  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("interviewos_demo_user")?.value === "true";

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { error } = await supabase
        .from("job_descriptions")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id); // Enforce user ownership in server delete

      if (error) {
        return { success: false, error: error.message };
      }

      revalidatePath("/jobs");
      revalidatePath("/dashboard");
      return { success: true };
    }
  }

  if (isDemoSession || !isSupabaseConfigured()) {
    const existingCookie = cookieStore.get("interviewos_demo_jds")?.value;
    let list: JobDescription[] = INITIAL_MOCK_JDS;
    if (existingCookie) {
      try {
        list = JSON.parse(existingCookie);
      } catch {
        list = INITIAL_MOCK_JDS;
      }
    }

    const updatedList = list.filter((item) => item.id !== id);
    cookieStore.set("interviewos_demo_jds", JSON.stringify(updatedList), {
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    revalidatePath("/jobs");
    revalidatePath("/dashboard");
    return { success: true };
  }

  return { success: false, error: "Unauthorized." };
}

/**
 * Optional AI Enhancement for a Job Description's extracted profile.
 * Does not block or replace basic CRUD.
 */
export async function enhanceJobWithAIAction(
  id: string
): Promise<ActionResult<JobDescription>> {
  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("interviewos_demo_user")?.value === "true";

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Unauthorized." };
    }

    const { data: jd, error: fetchError } = await supabase
      .from("job_descriptions")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !jd) {
      return { success: false, error: "Job description workspace not found." };
    }

    const aiResult = await enhanceRoleProfileWithAI(jd.title, jd.raw_text);
    if (!aiResult.success || !aiResult.data) {
      return {
        success: false,
        error: aiResult.message || "AI enhancement could not be performed.",
      };
    }

    const enhancedProfile = aiResult.data;
    const combinedSkills = Array.from(
      new Set([...enhancedProfile.required_skills, ...enhancedProfile.preferred_skills])
    );

    const { data: updated, error: updateError } = await supabase
      .from("job_descriptions")
      .update({
        parsed_skills: combinedSkills,
        requirements: enhancedProfile as unknown as Json,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .single();

    if (updateError) {
      return { success: false, error: updateError.message };
    }

    revalidatePath("/jobs");
    revalidatePath("/dashboard");
    return { success: true, data: updated };
  }

  if (isDemoSession || !isSupabaseConfigured()) {
    return {
      success: false,
      error: "AI enhancement is disabled in demo mode. Configure GEMINI_API_KEY in .env.local to enable live AI analysis.",
    };
  }

  return { success: false, error: "Unauthorized." };
}
