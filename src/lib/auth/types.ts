import { z } from "zod";

export const SESSION_TTL_DAYS = 7;

export interface AuthUser {
  id: string;
  nama: string;
  email: string;
  createdAt: string;
}

export interface StoredAuthUserRecord extends AuthUser {
  saltHex: string;
  passwordHash: string;
}

export interface AuthSession {
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface SignUpInput {
  nama: string;
  email: string;
  password: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

export type AuthField = "nama" | "email" | "password";

export type AuthResult =
  | { ok: true; user: AuthUser }
  | { ok: false; error: string; field?: AuthField };

export interface AuthProvider {
  signUp(input: SignUpInput): Promise<AuthResult>;
  signIn(input: SignInInput): Promise<AuthResult>;
  signOut(): Promise<void>;
  currentUser(): Promise<AuthUser | null>;
  deleteAccountData?(userId: string): Promise<void>;
}

export const signUpSchema = z.object({
  nama: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter.")
    .max(80, "Nama maksimal 80 karakter."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Masukkan alamat email yang valid."),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter.")
    .max(128, "Kata sandi maksimal 128 karakter."),
});

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Masukkan alamat email yang valid."),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter.")
    .max(128, "Kata sandi maksimal 128 karakter."),
});

/**
 * Validates that a ?next= redirect target is a safe relative in-app path.
 */
export function sanitizeNextPath(raw: string | null | undefined): string {
  if (!raw) return "/dashboard";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/dashboard";
  }
  if (trimmed === "/masuk" || trimmed === "/daftar") {
    return "/dashboard";
  }
  return trimmed;
}

export function getUserInitial(nama: string): string {
  const cleaned = nama.trim();
  if (!cleaned) return "U";
  return cleaned.charAt(0).toUpperCase();
}
