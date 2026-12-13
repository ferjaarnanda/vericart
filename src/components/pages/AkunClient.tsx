"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Trash2 } from "lucide-react";
import { formatFullDateId } from "@/lib/engine";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { usePlan } from "@/lib/store/usePlanStore";
import { RequireAuth } from "@/components/auth/RequireAuth";

function AkunContent() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const deleteAccount = useAuthStore((s) => s.deleteAccount);

  const { isPlus, trialEndsAt, startPlusTrial, revertToFree } = usePlan();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const dialogTitleId = useId();
  const dialogDescId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (confirmOpen && !dialog.open) {
      dialog.showModal();
      // Safe action receives initial focus for destructive confirmations
      cancelBtnRef.current?.focus();
    } else if (!confirmOpen && dialog.open) {
      dialog.close();
    }
  }, [confirmOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => {
      dialog.returnValue = "";
      setConfirmOpen(false);
    };
    dialog.addEventListener("close", onClose);
    return () => dialog.removeEventListener("close", onClose);
  }, []);

  if (!user) return null;

  const formattedTrialEnd = trialEndsAt
    ? formatFullDateId(trialEndsAt.slice(0, 10))
    : null;
  const formattedCreatedAt = formatFullDateId(user.createdAt.slice(0, 10));

  const handleSignOut = async () => {
    setBusy(true);
    await signOut();
    router.replace("/");
  };

  const handleConfirmDelete = async () => {
    setBusy(true);
    setConfirmOpen(false);
    await deleteAccount();
    router.replace("/");
  };

  return (
    <div className="vc-container pt-[112px] pb-16 md:pt-[124px] md:pb-24 space-y-10">
      <header className="space-y-2 max-w-2xl">
        <h1 className="text-[32px] sm:text-[42px] font-bold leading-[1.12] tracking-[-0.02em] text-white">
          Akun
        </h1>
        <p className="text-[15px] font-normal leading-[1.6] text-white/85">
          Detail profil, status paket, dan pengelolaan data akun yang tersimpan
          di browser ini.
        </p>
      </header>

      <div className="max-w-3xl space-y-6">
        <section
          aria-labelledby="profile-heading"
          className="vc-panel-dense p-6 md:p-8 space-y-6"
        >
          <div className="space-y-1">
            <h2
              id="profile-heading"
              className="text-[20px] font-bold text-vc-ink"
            >
              Profil akun
            </h2>
            <p className="text-[13px] font-normal text-vc-gray-dark">
              Akunmu tersimpan di browser ini.
            </p>
          </div>

          <dl className="divide-y divide-vc-hairline border-y border-vc-hairline text-[14px]">
            <div className="py-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-normal text-vc-gray-dark">Nama</dt>
              <dd className="font-medium text-vc-ink">{user.nama}</dd>
            </div>
            <div className="py-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-normal text-vc-gray-dark">Email</dt>
              <dd className="font-medium text-vc-ink break-all">{user.email}</dd>
            </div>
            <div className="py-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-normal text-vc-gray-dark">Terdaftar sejak</dt>
              <dd className="font-num font-medium text-vc-ink">
                {formattedCreatedAt}
              </dd>
            </div>
          </dl>

          {/* Plan status row */}
          <div className="space-y-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <h3 className="text-[16px] font-bold text-vc-ink">
                  {isPlus
                    ? `Paket Plus aktif${formattedTrialEnd ? ` sampai ${formattedTrialEnd}` : ""}`
                    : "Paket Gratis (Rp0)"}
                </h3>
                <p className="text-[14px] font-normal text-vc-gray-dark">
                  {isPlus
                    ? "Cek produk tanpa batas, toko global, audit reputasi lengkap, riwayat 30 hari, dan hingga 20 pantauan."
                    : "Kuota 10 cek produk per hari, favorit tanpa batas, dan hingga 2 pantauan harga."}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {isPlus ? (
                  <button
                    type="button"
                    onClick={() => revertToFree()}
                    className="vc-btn-secondary px-5 text-[14px]"
                  >
                    Kembali ke Gratis
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => startPlusTrial()}
                    className="vc-btn-primary px-5 text-[14px]"
                  >
                    Coba Plus 7 hari
                  </button>
                )}
              </div>
            </div>

            <Link
              href="/paket"
              className="inline-block text-[13px] font-medium text-vc-blue hover:underline"
            >
              Lihat perbandingan lengkap Tamu, Gratis, dan Plus
            </Link>
          </div>

          {/* Account actions */}
          <div className="border-t border-vc-hairline pt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSignOut()}
              className="vc-btn-secondary px-5 text-[14px] w-full sm:w-auto"
            >
              <LogOut size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Keluar</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmOpen(true)}
              className="vc-control-lift inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-full border-[1.5px] border-dashed border-vc-ink bg-vc-white/75 px-5 text-[14px] font-medium text-vc-ink hover:bg-vc-white cursor-pointer"
            >
              <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Hapus data akun di browser ini</span>
            </button>
          </div>
        </section>
      </div>

      {/* Native <dialog> destructive confirmation modal (NEVER window.confirm) */}
      <dialog
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        aria-describedby={dialogDescId}
        className="vc-modal-dialog"
        {...({ closedby: "closerequest" } as Record<string, string>)}
      >
        <div className="p-6 sm:p-7 space-y-5">
          <div className="space-y-2">
            <h1
              id={dialogTitleId}
              className="text-[20px] font-bold leading-snug text-vc-ink"
            >
              Hapus data akun di browser ini?
            </h1>
            <p
              id={dialogDescId}
              className="text-[14px] font-normal leading-[1.6] text-vc-gray-dark"
            >
              Seluruh favorit, pantauan harga, status paket, dan profil{" "}
              <span className="font-medium text-vc-ink">{user.email}</span> akan
              dihapus permanen dari penyimpanan browser ini. Tindakan ini tidak
              dapat dibatalkan.
            </p>
          </div>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleConfirmDelete()}
              className="vc-control-lift inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center rounded-full border-[1.5px] border-vc-ink bg-vc-ink px-5 text-[14px] font-medium text-vc-white hover:opacity-90 cursor-pointer"
            >
              Hapus data akun
            </button>
            <form method="dialog" className="w-full sm:w-auto">
              <button
                ref={cancelBtnRef}
                type="submit"
                value="cancel"
                autoFocus
                className="vc-btn-secondary w-full sm:w-auto px-5 text-[14px]"
              >
                Batal
              </button>
            </form>
          </div>
        </div>
      </dialog>
    </div>
  );
}

export function AkunClient() {
  return (
    <RequireAuth>
      <AkunContent />
    </RequireAuth>
  );
}
