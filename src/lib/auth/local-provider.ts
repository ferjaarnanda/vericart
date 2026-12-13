import {
  generateSaltHex,
  generateUserId,
  hashPasswordPBKDF2,
  verifyPasswordPBKDF2,
} from "./crypto";
import {
  adoptLegacyUnscopedDataIfNeeded,
  AUTH_SESSION_KEY,
  AUTH_USERS_KEY,
  clearUserScopedData,
  getBrowserStorage,
  readJson,
  writeJson,
  type KeyValueStorage,
} from "./storage";
import {
  SESSION_TTL_DAYS,
  signInSchema,
  signUpSchema,
  type AuthField,
  type AuthProvider,
  type AuthResult,
  type AuthSession,
  type AuthUser,
  type SignInInput,
  type SignUpInput,
  type StoredAuthUserRecord,
} from "./types";

function toPublicUser(record: StoredAuthUserRecord): AuthUser {
  return {
    id: record.id,
    nama: record.nama,
    email: record.email,
    createdAt: record.createdAt,
  };
}

export interface LocalAuthProviderOptions {
  storage?: KeyValueStorage | null;
  now?: () => Date;
  pbkdf2Iterations?: number;
}

export class LocalAuthProvider implements AuthProvider {
  private readonly customStorage?: KeyValueStorage | null;
  private readonly nowFn: () => Date;
  private readonly iterations?: number;

  constructor(options: LocalAuthProviderOptions = {}) {
    this.customStorage = options.storage;
    this.nowFn = options.now ?? (() => new Date());
    this.iterations = options.pbkdf2Iterations;
  }

  private getStorage(): KeyValueStorage | null {
    if (this.customStorage !== undefined) return this.customStorage;
    return getBrowserStorage();
  }

  private readUsers(storage: KeyValueStorage | null): StoredAuthUserRecord[] {
    const raw = readJson<unknown>(storage, AUTH_USERS_KEY, []);
    return Array.isArray(raw) ? (raw as StoredAuthUserRecord[]) : [];
  }

  private writeUsers(
    storage: KeyValueStorage | null,
    users: StoredAuthUserRecord[]
  ): void {
    writeJson(storage, AUTH_USERS_KEY, users);
  }

  private writeSession(storage: KeyValueStorage | null, userId: string): void {
    const now = this.nowFn();
    const expires = new Date(
      now.getTime() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
    );
    const session: AuthSession = {
      userId,
      createdAt: now.toISOString(),
      expiresAt: expires.toISOString(),
    };
    writeJson(storage, AUTH_SESSION_KEY, session);
  }

  async signUp(input: SignUpInput): Promise<AuthResult> {
    const parsed = signUpSchema.safeParse(input);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      const field = first?.path?.[0] as AuthField | undefined;
      return {
        ok: false,
        error: first?.message ?? "Periksa kembali data pendaftaranmu.",
        field,
      };
    }

    const storage = this.getStorage();
    const users = this.readUsers(storage);
    const normalizedEmail = parsed.data.email;

    if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return {
        ok: false,
        error: "Email ini sudah terdaftar. Silakan masuk dengan akun tersebut.",
        field: "email",
      };
    }

    const isFirstAccount = users.length === 0;
    const saltHex = generateSaltHex(16);
    const passwordHash = await hashPasswordPBKDF2(
      parsed.data.password,
      saltHex,
      this.iterations
    );

    const record: StoredAuthUserRecord = {
      id: generateUserId(),
      nama: parsed.data.nama,
      email: normalizedEmail,
      saltHex,
      passwordHash,
      createdAt: this.nowFn().toISOString(),
    };

    this.writeUsers(storage, [...users, record]);

    // Adopt any existing unscoped favorites/watches only on the first sign-up
    if (isFirstAccount) {
      adoptLegacyUnscopedDataIfNeeded(storage, record.id);
    }

    this.writeSession(storage, record.id);
    return { ok: true, user: toPublicUser(record) };
  }

  async signIn(input: SignInInput): Promise<AuthResult> {
    const parsed = signInSchema.safeParse(input);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      const field = first?.path?.[0] as AuthField | undefined;
      return {
        ok: false,
        error: first?.message ?? "Periksa kembali email dan kata sandimu.",
        field,
      };
    }

    const storage = this.getStorage();
    const users = this.readUsers(storage);
    const record = users.find(
      (u) => u.email.toLowerCase() === parsed.data.email
    );

    if (!record) {
      return {
        ok: false,
        error: "Email atau kata sandi tidak cocok.",
        field: "password",
      };
    }

    const valid = await verifyPasswordPBKDF2(
      parsed.data.password,
      record.saltHex,
      record.passwordHash,
      this.iterations
    );

    if (!valid) {
      return {
        ok: false,
        error: "Email atau kata sandi tidak cocok.",
        field: "password",
      };
    }

    this.writeSession(storage, record.id);
    return { ok: true, user: toPublicUser(record) };
  }

  async signOut(): Promise<void> {
    const storage = this.getStorage();
    storage?.removeItem(AUTH_SESSION_KEY);
  }

  async currentUser(): Promise<AuthUser | null> {
    const storage = this.getStorage();
    const session = readJson<AuthSession | null>(
      storage,
      AUTH_SESSION_KEY,
      null
    );
    if (!session || typeof session.userId !== "string") {
      return null;
    }

    const expiresMs = Date.parse(session.expiresAt);
    if (Number.isNaN(expiresMs) || this.nowFn().getTime() >= expiresMs) {
      storage?.removeItem(AUTH_SESSION_KEY);
      return null;
    }

    const users = this.readUsers(storage);
    const record = users.find((u) => u.id === session.userId);
    if (!record) {
      storage?.removeItem(AUTH_SESSION_KEY);
      return null;
    }

    return toPublicUser(record);
  }

  async deleteAccountData(userId: string): Promise<void> {
    const storage = this.getStorage();
    clearUserScopedData(storage, userId);
    const users = this.readUsers(storage);
    this.writeUsers(
      storage,
      users.filter((u) => u.id !== userId)
    );
    storage?.removeItem(AUTH_SESSION_KEY);
  }
}
