"use client";
import { useEffect, useRef } from "react";
import { X, PackageOpen } from "lucide-react";

export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      aria-label={title}
      className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-6 text-slate-800 shadow-2xl backdrop:bg-slate-900/50 backdrop:backdrop-blur-sm"
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <h2 className="text-xl font-bold">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng hộp thoại"
          className="rounded-lg p-1 hover:bg-slate-100"
        >
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Notice({
  children,
  success = false,
}: {
  children: React.ReactNode;
  success?: boolean;
}) {
  return (
    <p
      role={success ? "status" : "alert"}
      className={`rounded-xl border p-3 text-sm ${success ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-700"}`}
    >
      {children}
    </p>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <PackageOpen className="mx-auto mb-3 text-slate-400" size={38} />
      <h2 className="font-semibold text-slate-800">{title}</h2>
      <div className="mt-2 text-sm text-slate-500">{children}</div>
    </div>
  );
}
export function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  if (pages < 2) return null;
  return (
    <nav
      aria-label="Phân trang"
      className="mt-6 flex items-center justify-center gap-4 text-sm"
    >
      <button
        className="btn-secondary"
        disabled={page === 0}
        onClick={() => onChange(page - 1)}
      >
        Trang trước
      </button>
      <span>
        {page + 1} / {pages}
      </span>
      <button
        className="btn-secondary"
        disabled={page + 1 >= pages}
        onClick={() => onChange(page + 1)}
      >
        Trang sau
      </button>
    </nav>
  );
}
