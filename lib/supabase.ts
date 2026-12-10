import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { FurnitureItem, RoomPlan } from "./types";

interface PlanoRow {
  id: string;
  nombre: string;
  ancho_cm: number;
  largo_cm: number;
  muebles: FurnitureItem[];
  updated_at: string;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function getSupabaseBrowserClient(
  getToken: () => Promise<string | null>,
): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;

  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
    { accessToken: getToken },
  );
}

function rowToRoomPlan(row: PlanoRow): RoomPlan {
  return {
    id: row.id,
    name: row.nombre || "Mi cuarto",
    width: row.ancho_cm,
    height: row.largo_cm,
    items: Array.isArray(row.muebles) ? row.muebles : [],
    updatedAt: row.updated_at,
  };
}

export async function listUserPlans(supabase: SupabaseClient | null): Promise<RoomPlan[]> {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("planos")
    .select("id, nombre, ancho_cm, largo_cm, muebles, updated_at")
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return ((data ?? []) as PlanoRow[]).map(rowToRoomPlan);
}

export async function saveUserPlan(
  supabase: SupabaseClient | null,
  userId: string,
  plan: RoomPlan,
): Promise<RoomPlan> {
  if (!supabase) {
    throw new Error("Supabase no está configurado en las variables de entorno.");
  }

  if (plan.id) {
    const { data, error } = await supabase
      .from("planos")
      .update({
        nombre: plan.name.trim() || "Mi cuarto",
        ancho_cm: Math.round(plan.width),
        largo_cm: Math.round(plan.height),
        muebles: plan.items,
      })
      .eq("id", plan.id)
        .select("id, nombre, ancho_cm, largo_cm, muebles, updated_at")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return rowToRoomPlan(data as PlanoRow);
  }

  const { data, error } = await supabase
    .from("planos")
    .insert({
      clerk_user_id: userId,
      nombre: plan.name.trim() || "Mi cuarto",
      ancho_cm: Math.round(plan.width),
      largo_cm: Math.round(plan.height),
      muebles: plan.items,
    })
    .select("id, nombre, ancho_cm, largo_cm, muebles, updated_at")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return rowToRoomPlan(data as PlanoRow);
}

export async function deleteUserPlan(
  supabase: SupabaseClient | null,
  planId: string,
): Promise<void> {
  if (!supabase) return;

  const { error } = await supabase
    .from("planos")
    .delete()
    .eq("id", planId)
    .select("id")
    .single();

  if (error) {
    throw new Error(error.message);
  }
}
