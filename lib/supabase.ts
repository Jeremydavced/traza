import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { FurnitureItem, RoomPlan } from "./types";

interface PlanoRow {
  id: string;
  user_id: string;
  nombre: string;
  ancho_cm: number;
  largo_cm: number;
  muebles: FurnitureItem[];
  updated_at: string;
}

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }

  if (!cachedClient) {
    cachedClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL as string,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      },
    );
  }

  return cachedClient;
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

export async function listUserPlans(userId: string): Promise<RoomPlan[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("planos")
    .select("id, user_id, nombre, ancho_cm, largo_cm, muebles, updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return ((data ?? []) as PlanoRow[]).map(rowToRoomPlan);
}

export async function saveUserPlan(
  userId: string,
  plan: RoomPlan,
): Promise<RoomPlan> {
  const supabase = getSupabaseBrowserClient();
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
      .eq("user_id", userId)
      .select("id, user_id, nombre, ancho_cm, largo_cm, muebles, updated_at")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return rowToRoomPlan(data as PlanoRow);
  }

  const { data, error } = await supabase
    .from("planos")
    .insert({
      user_id: userId,
      nombre: plan.name.trim() || "Mi cuarto",
      ancho_cm: Math.round(plan.width),
      largo_cm: Math.round(plan.height),
      muebles: plan.items,
    })
    .select("id, user_id, nombre, ancho_cm, largo_cm, muebles, updated_at")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return rowToRoomPlan(data as PlanoRow);
}

export async function deleteUserPlan(
  userId: string,
  planId: string,
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;

  const { error } = await supabase
    .from("planos")
    .delete()
    .eq("id", planId)
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message);
  }
}
