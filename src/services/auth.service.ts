import { supabase } from "@/integrations/supabase/client";
import type {
  AuthChangeEvent,
  ResendParams,
  Session,
  SignInWithOAuthCredentials,
  SignInWithPasswordCredentials,
  SignUpWithPasswordCredentials,
  UserAttributes,
} from "@supabase/supabase-js";

/**
 * Thin pass-throughs over `supabase.auth` so components, pages and contexts
 * don't import the Supabase client directly (ARCH-001). Each returns exactly
 * what the underlying Supabase call returns.
 */

export function getSession() {
  return supabase.auth.getSession();
}

export function signOut() {
  return supabase.auth.signOut();
}

export function onAuthStateChange(
  callback: (event: AuthChangeEvent, session: Session | null) => void
) {
  return supabase.auth.onAuthStateChange(callback);
}

export function signInWithPassword(credentials: SignInWithPasswordCredentials) {
  return supabase.auth.signInWithPassword(credentials);
}

export function signUp(credentials: SignUpWithPasswordCredentials) {
  return supabase.auth.signUp(credentials);
}

export function signInWithOAuth(credentials: SignInWithOAuthCredentials) {
  return supabase.auth.signInWithOAuth(credentials);
}

export function resendAuthEmail(params: ResendParams) {
  return supabase.auth.resend(params);
}

export function resetPasswordForEmail(email: string, options: { redirectTo?: string }) {
  return supabase.auth.resetPasswordForEmail(email, options);
}

export function updateUser(attributes: UserAttributes) {
  return supabase.auth.updateUser(attributes);
}
