import { LocalAuthProvider } from "./local-provider";
import type { AuthProvider } from "./types";

let activeAuthProvider: AuthProvider = new LocalAuthProvider();

export function getAuthProvider(): AuthProvider {
  return activeAuthProvider;
}

export function setAuthProvider(provider: AuthProvider): void {
  activeAuthProvider = provider;
}

export * from "./types";
export * from "./crypto";
export * from "./storage";
export * from "./local-provider";
export * from "./guards";
