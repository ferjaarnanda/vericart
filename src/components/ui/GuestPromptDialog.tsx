"use client";

import { useEffect, useId, useRef } from "react";
import Link from "next/link";
import { useGuestPromptStore } from "@/lib/store/useGuestPromptStore";

export function GuestPromptDialog() {
  const titleId = useId();
  const open = useGuestPromptStore((s) => s.open);
  const nextPath = useGuestPromptStore((s) => s.nextPath);
  const closePrompt = useGuestPromptStore((s) => s.closePrompt);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  // Sync store open flag with native showModal() / close()
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Listen to native close event & attach light-dismiss fallback when closedby is unsupported
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      closePrompt();
    };

    dialog.addEventListener("close", handleClose);

    const hasNativeClosedBy =
      typeof HTMLDialogElement !== "undefined" &&
      "closedBy" in HTMLDialogElement.prototype;

    if (!hasNativeClosedBy) {
      const isOutside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };

      const onPointerDown = (e: PointerEvent) => {
        pressedOutsideRef.current = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutsideRef.current && isOutside(e)) {
          dialog.close();
        }
        pressedOutsideRef.current = false;
      };

      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);

      return () => {
        dialog.removeEventListener("close", handleClose);
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
    };
  }, [closePrompt]);

  const encodedNext = encodeURIComponent(nextPath);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="vc-modal-dialog"
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="p-6 sm:p-7 space-y-5">
        <div className="space-y-2">
          <h1
            id={titleId}
            className="text-[20px] font-bold leading-snug text-vc-ink"
          >
            Simpan favorit &amp; pantau harga
          </h1>
          <p className="text-[14px] font-normal leading-[1.6] text-vc-gray-dark">
            Masuk untuk menyimpan favorit dan menerima notifikasi penurunan
            harga.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <Link
            href={`/masuk?next=${encodedNext}`}
            onClick={() => closePrompt()}
            className="vc-btn-primary px-6 text-[14px] w-full sm:w-auto"
          >
            Masuk
          </Link>
          <Link
            href={`/daftar?next=${encodedNext}`}
            onClick={() => closePrompt()}
            className="vc-btn-secondary px-5 text-[14px] w-full sm:w-auto"
          >
            Daftar gratis
          </Link>
          <form method="dialog" className="w-full sm:w-auto sm:ml-auto">
            <button
              type="submit"
              value="dismiss"
              className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center rounded-full px-3 text-[14px] font-medium text-vc-gray-dark hover:text-vc-ink cursor-pointer"
            >
              Nanti saja
            </button>
          </form>
        </div>
      </div>
    </dialog>
  );
}
