import { supabase } from "./supabase";

export async function signUp({ name, username, email, password }) {
  const cleanUsername = username.trim().toLowerCase();

  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", cleanUsername)
    .maybeSingle();

  if (existing) {
    throw new Error("اسم المستخدم مستخدم بالفعل");
  }

  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      data: {
        full_name: name.trim(),
        username: cleanUsername
      }
    }
  });

  if (error) throw error;

  return data;
}

export async function signIn(identifier, password) {
  const value = identifier.trim().toLowerCase();

  let email = value;

  if (!value.includes("@")) {
    throw new Error("تسجيل الدخول باسم المستخدم يحتاج خطوة ربط إضافية");
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) throw error;

  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();

  if (error) throw error;
}
