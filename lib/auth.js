import { supabase } from "./supabase";

export async function signUp({ name, username, email, password }) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: name,
        username: username.toLowerCase()
      }
    }
  });

  if (error) throw error;

  return data;
}

export async function signIn(identifier, password) {
  const isEmail = identifier.includes("@");

  let email = identifier;

  if (!isEmail) {
    const { data, error } = await supabase
      .from("profiles")
      .select("email")
      .eq("username", identifier.toLowerCase())
      .single();

    if (error) throw new Error("اسم المستخدم غير موجود");
    email = data.email;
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
