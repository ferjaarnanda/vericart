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
    <div className="vc-container pt-[112px] pb-16 md:pt-[124px] md:pb-24 space-y-8">
      <h1 className="text-[32px] sm:text-[40px] font-bold leading-[1.12] tracking-[-0.02em] text-white">
        Akun
      </h1>

      <div className="max-w-2xl">
        <section
          aria-label="Detail akun"
          className="vc-panel-dense p-6 md:p-8 space-y-6"
        >
          <dl className="divide-y divide-vc-hairline text-[14px]">
            <div className="py-3.5 first:pt-0 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-normal text-vc-gray-dark">Nama</dt>
              <dd className="font-medium text-vc-ink">{user.nama}</dd>
            </div>
            <div className="py-3.5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-normal text-vc-gray-dark">Email</dt>
              <dd className="font-medium text-vc-ink break-all">{user.email}</dd>
            </div>
            <div className="py-3.5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-normal text-vc-gray-dark">Sejak</dt>
              <dd className="font-num font-medium text-vc-ink">
                {formattedCreatedAt}
              </dd>
            </div>
            <div className="py-3.5 last:pb-0 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-0.5">
                <dt className="font-normal text-vc-gray-dark">Paket</dt>
                <dd className="font-bold text-vc-ink">
                  {isPlus
                    ? `Plus${formattedTrialEnd ? ` · s.d. ${formattedTrialEnd}` : ""}`
                    : "Gratis"}
                </dd>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {isPlus ? (
                  <button
                    type="button"
                    onClick={() => revertToFree()}
                    className="vc-btn-secondary min-h-[40px] px-4 text-[13px]"
                  >
                    Ke Gratis
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => startPlusTrial()}
                    className="vc-btn-primary min-h-[40px] px-4 text-[13px]"
                  >
                    Coba Plus
                  </button>
                )}
                <Link
                  href="/paket"
                  className="text-[13px] font-medium text-vc-blue hover:underline px-1"
                >
                  Paket
                </Link>
              </div>
            </div>
          </dl>

          <div className="border-t border-vc-hairline pt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
              <span>Hapus akun</span>
            </button>
          </div>
        </section>
      </div>

      {/* Native <dialog> confirmation modal (never window.confirm) */}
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
              Profil, favorit, pantauan, dan paket{" "}
              <span className="font-medium text-vc-ink">{user.email}</span> akan
              dihapus permanen dari browser ini.
            </p>
          </div>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleConfirmDelete()}
              className="vc-control-lift inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center rounded-full border-[1.5px] border-vc-ink bg-vc-ink px-5 text-[14px] font-medium text-vc-white hover:opacity-90 cursor-pointer"
            >
              Hapus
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
