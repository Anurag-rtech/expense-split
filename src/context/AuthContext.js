import React, { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  const signUp = async (email, password, fullName, phone) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      phone: phone || undefined,
      options: { data: { full_name: fullName, phone } },
    });
    return { error };
  };

  // identifier can be an email or a phone number (E.164 format, e.g. +919876543210)
  const signIn = async (identifier, password) => {
    const isEmail = identifier.includes("@");
    const { error } = await supabase.auth.signInWithPassword(
      isEmail ? { email: identifier, password } : { phone: identifier, password }
    );
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider
      value={{ session, user: session?.user ?? null, loading, signUp, signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
