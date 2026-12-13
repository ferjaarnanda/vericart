"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import {
  sanitizeNextPath,
  signInSchema,
  signUpSchema,
  type AuthField,
} from "@/lib/auth";
import { useAuthStore } from "@/lib/store/useAuthStore";

interface AuthFormClientProps {
  mode: "signin" | "signup";
}

function NextParamReader({
  onNext,
}: {
  onNext: (rawNext: string | null) => void;
}) {
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");

  useEffect(() => {
    onNext(rawNext);
  }, [rawNext, onNext]);

  return null;
}

export function AuthFormClient({ mode }: AuthFormClientProps) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  const signIn = useAuthStore((s) => s.signIn);
  const signUp = useAuthStore((s) => s.signUp);

  const isSignUp = mode === "signup";

  const [rawNext, setRawNext] = useState<string | null>(null);
  const handleNext = useCallback((val: string | null) => {
    setRawNext(val);
  }, []);
  const targetNext = sanitizeNextPath(rawNext);
  const cameFromGuard = Boolean(rawNext);

  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [touched, setTouched] = useState<Record<AuthField, boolean>>({
    nama: false,
    email: false,
    password: false,
  });
  const [submitted, setSubmitted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<AuthField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const namaRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const announceTimerRef = useRef<number | null>(null);

  const namaId = useId();
  const namaErrId = useId();
  const emailId = useId();
  const emailErrId = useId();
  const passId = useId();
  const passHintId = useId();
  const passErrId = useId();

  // Redirect authenticated users straight to ?next= or /dashboard
  useEffect(() => {
    if (initialized && user) {
      router.replace(targetNext);
    }
  }, [initialized, user, router, targetNext]);

  useEffect(() => {
    return () => {
      if (announceTimerRef.current !== null) {
        window.clearTimeout(announceTimerRef.current);
      }
    };
  }, []);

  const announce = useCallback((message: string) => {
    if (announceTimerRef.current !== null) {
      window.clearTimeout(announceTimerRef.current);
    }
    setLiveAnnouncement("");
    announceTimerRef.current = window.setTimeout(() => {
      setLiveAnnouncement(message);
    }, 350);
  }, []);

  const validateSingleField = useCallback(
    (field: AuthField, values: { nama: string; email: string; password: string }): string | undefined => {
      if (isSignUp) {
        const res = signUpSchema.safeParse(values);
        if (res.success) return undefined;
        return res.error.issues.find((i) => i.path[0] === field)?.message;
      }
      const res = signInSchema.safeParse({
        email: values.email,
        password: values.password,
      });
      if (res.success) return undefined;
      return res.error.issues.find((i) => i.path[0] === field)?.message;
    },
    [isSignUp]
  );

  const handleBlur = (field: AuthField) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const err = validateSingleField(field, { nama, email, password });
    setFieldErrors((prev) => ({ ...prev, [field]: err }));
    if (err) {
      const label =
        field === "nama" ? "Nama" : field === "email" ? "Email" : "Kata sandi";
      announce(`${label}: ${err}`);
    }
  };

  const handleFieldChange = (field: AuthField, value: string) => {
    const nextVals = {
      nama: field === "nama" ? value : nama,
      email: field === "email" ? value : email,
      password: field === "password" ? value : password,
    };
    if (field === "nama") setNama(value);
    if (field === "email") setEmail(value);
    if (field === "password") setPassword(value);
    setFormError(null);

    if (touched[field] || submitted) {
      const err = validateSingleField(field, nextVals);
      setFieldErrors((prev) => ({ ...prev, [field]: err }));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setFormError(null);

    const parsed = isSignUp
      ? signUpSchema.safeParse({ nama, email, password })
      : signInSchema.safeParse({ email, password });

    if (!parsed.success) {
      const nextErrors: Partial<Record<AuthField, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as AuthField | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      setTouched({ nama: true, email: true, password: true });

      // Focus the first invalid field per accessible-error-announcement guidance
      if (isSignUp && nextErrors.nama) {
        namaRef.current?.focus();
      } else if (nextErrors.email) {
        emailRef.current?.focus();
      } else if (nextErrors.password) {
        passwordRef.current?.focus();
      }
      return;
    }

    setSubmitting(true);
    try {
      const result = isSignUp
        ? await signUp({ nama, email, password })
        : await signIn({ email, password });

      if (!result.ok) {
        if (result.field) {
          setFieldErrors((prev) => ({ ...prev, [result.field!]: result.error }));
          if (result.field === "email") emailRef.current?.focus();
          else if (result.field === "password") passwordRef.current?.focus();
          else if (result.field === "nama") namaRef.current?.focus();
        } else {
          setFormError(result.error);
        }
        announce(result.error);
        return;
      }

      router.replace(targetNext);
    } finally {
      setSubmitting(false);
    }
  };

  const namaErr = (touched.nama || submitted) ? fieldErrors.nama : undefined;
  const emailErr = (touched.email || submitted) ? fieldErrors.email : undefined;
  const passErr =
    (touched.password || submitted) ? fieldErrors.password : undefined;

  const altHref = rawNext
    ? `${isSignUp ? "/masuk" : "/daftar"}?next=${encodeURIComponent(rawNext)}`
    : isSignUp
      ? "/masuk"
      : "/daftar";

  return (
    <div className="vc-container pt-[112px] pb-16 md:pt-[132px] md:pb-24">
      <Suspense fallback={null}>
        <NextParamReader onNext={handleNext} />
      </Suspense>

      <div aria-live="polite" className="visually-hidden">
        {liveAnnouncement}
      </div>

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-16 lg:items-center">
        {/* Left column directly over fixed wallpaper */}
        <header className="lg:col-span-5 space-y-4">
          <h1 className="text-[32px] sm:text-[42px] font-bold leading-[1.12] tracking-[-0.02em] text-white">
            {isSignUp
              ? "Daftar gratis untuk menyimpan favorit dan pantauanmu"
              : "Masuk untuk menyimpan favorit dan pantauanmu"}
          </h1>
          <p className="max-w-[46ch] text-[15px] font-normal leading-[1.6] text-white/85">
            Simpan produk favorit, pasang target penurunan total bayar, dan
            gunakan Bandingkan Sendiri kapan saja.
          </p>
          <p className="max-w-[46ch] text-[14px] font-normal leading-[1.6] text-white/75">
            Akun Gratis memberi kuota 10 cek produk per hari tanpa biaya, serta
            opsi uji coba Plus 7 hari kapan pun kamu butuh.
          </p>
        </header>

        {/* Right column: ONE glass panel with the form */}
        <section
          aria-label={isSignUp ? "Formulir pendaftaran akun" : "Formulir masuk"}
          className="vc-panel-dense lg:col-span-7 p-6 sm:p-8 md:p-10 space-y-6"
        >
          {!isSignUp && cameFromGuard && (
            <p
              role="status"
              className="border-b border-vc-hairline pb-4 text-[14px] font-medium text-vc-ink"
            >
              Masuk untuk membuka halaman ini.
            </p>
          )}

          <div className="space-y-1">
            <h2 className="text-[22px] font-bold text-vc-ink">
              {isSignUp ? "Buat akun baru" : "Masuk ke akun VeriCart"}
            </h2>
            <p className="text-[14px] font-normal text-vc-gray-dark">
              {isSignUp
                ? "Cukup nama, email, dan kata sandi minimal 8 karakter."
                : "Gunakan email dan kata sandi yang kamu daftarkan di browser ini."}
            </p>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
            {isSignUp && (
              <div className="space-y-1.5">
                <label
                  htmlFor={namaId}
                  className="block text-[14px] font-medium text-vc-ink"
                >
                  Nama lengkap
                </label>
                <input
                  ref={namaRef}
                  id={namaId}
                  name="nama"
                  type="text"
                  required
                  autoComplete="name"
                  enterKeyHint="next"
                  value={nama}
                  onChange={(e) => handleFieldChange("nama", e.target.value)}
                  onBlur={() => handleBlur("nama")}
                  aria-invalid={namaErr ? "true" : "false"}
                  aria-describedby={namaErr ? namaErrId : undefined}
                  placeholder="Misal: Fajar Pratama"
                  className={`vc-input min-h-[46px] w-full px-5 text-[15px] font-normal ${
                    namaErr ? "border-dashed border-vc-ink" : ""
                  }`}
                />
                {namaErr && (
                  <p
                    id={namaErrId}
                    className="flex items-center gap-1.5 text-[13px] font-medium text-vc-ink"
                  >
                    <AlertCircle
                      size={14}
                      strokeWidth={1.75}
                      aria-hidden="true"
                      className="shrink-0"
                    />
                    <span>{namaErr}</span>
                  </p>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor={emailId}
                className="block text-[14px] font-medium text-vc-ink"
              >
                Email
              </label>
              <input
                ref={emailRef}
                id={emailId}
                name="email"
                type="email"
                required
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="next"
                value={email}
                onChange={(e) => handleFieldChange("email", e.target.value)}
                onBlur={() => handleBlur("email")}
                aria-invalid={emailErr ? "true" : "false"}
                aria-describedby={emailErr ? emailErrId : undefined}
                placeholder="nama@contoh.com"
                className={`vc-input min-h-[46px] w-full px-5 text-[15px] font-normal ${
                  emailErr ? "border-dashed border-vc-ink" : ""
                }`}
              />
              {emailErr && (
                <p
                  id={emailErrId}
                  className="flex items-center gap-1.5 text-[13px] font-medium text-vc-ink"
                >
                  <AlertCircle
                    size={14}
                    strokeWidth={1.75}
                    aria-hidden="true"
                    className="shrink-0"
                  />
                  <span>{emailErr}</span>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor={passId}
                  className="block text-[14px] font-medium text-vc-ink"
                >
                  Kata sandi
                </label>
                {/* Hint placed above input so mobile keyboards do not cover it */}
                <span
                  id={passHintId}
                  className="text-[12px] font-normal text-vc-gray-dark"
                >
                  Minimal 8 karakter
                </span>
              </div>
              <div className="relative">
                <input
                  ref={passwordRef}
                  id={passId}
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  enterKeyHint="done"
                  value={password}
                  onChange={(e) => handleFieldChange("password", e.target.value)}
                  onBlur={() => handleBlur("password")}
                  aria-invalid={passErr ? "true" : "false"}
                  aria-describedby={
                    passErr ? `${passHintId} ${passErrId}` : passHintId
                  }
                  placeholder="••••••••"
                  className={`vc-input min-h-[46px] w-full pl-5 pr-12 text-[15px] font-normal ${
                    passErr ? "border-dashed border-vc-ink" : ""
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  aria-pressed={showPassword}
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full text-vc-gray-dark hover:text-vc-ink cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff size={17} strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Eye size={17} strokeWidth={1.75} aria-hidden="true" />
                  )}
                </button>
              </div>
              {passErr && (
                <p
                  id={passErrId}
                  className="flex items-center gap-1.5 text-[13px] font-medium text-vc-ink"
                >
                  <AlertCircle
                    size={14}
                    strokeWidth={1.75}
                    aria-hidden="true"
                    className="shrink-0"
                  />
                  <span>{passErr}</span>
                </p>
              )}
            </div>

            {formError && (
              <p
                role="alert"
                className="flex items-center gap-2 text-[13px] font-medium text-vc-ink"
              >
                <AlertCircle
                  size={15}
                  strokeWidth={1.75}
                  aria-hidden="true"
                  className="shrink-0"
                />
                <span>{formError}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="vc-btn-primary w-full px-6 text-[15px]"
            >
              {submitting
                ? "Memproses..."
                : isSignUp
                  ? "Daftar gratis"
                  : "Masuk"}
            </button>
          </form>

          <div className="border-t border-vc-hairline pt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-[13px]">
            <p className="font-normal text-vc-gray-dark">
              {isSignUp ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
              <Link
                href={altHref}
                className="font-medium text-vc-blue hover:underline"
              >
                {isSignUp ? "Masuk di sini" : "Daftar gratis"}
              </Link>
            </p>
            <p className="font-normal text-vc-gray">
              Akunmu tersimpan di browser ini.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
