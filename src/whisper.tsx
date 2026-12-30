import { useEffect, useRef, type ReactNode } from "react";
import "./tree.css";
export type Note = {
  id: string;
  name: string;
  message: string;
  status: "pending" | "approved" | "hidden";
  created: number;
};
export type Page = { messages: Note[]; page: number; pages: number };
export async function request<T>(data: object, csrf = ""): Promise<T> {
  // Never send notes or admin credentials over an insecure LAN preview.
  if (!window.isSecureContext) throw 403;
  const res = await fetch("/api/whisper", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-Mmyz-Tree": "1",
      ...(csrf ? { "X-Tree-CSRF": csrf } : {}),
    },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw res.status;
  return res.json();
}
export function date(note: Note) {
  return new Date(note.created).toLocaleDateString(undefined, {
    dateStyle: "medium",
  });
}
export function Pager({
  data,
  load,
  busy,
}: {
  data: Page;
  load: (page: number) => void;
  busy: boolean;
}) {
  if (data.pages < 2) return null;
  return (
    <div className="pages">
      <button
        disabled={busy || data.page === 1}
        onClick={() => load(data.page - 1)}
      >
        Previous
      </button>
      <span>
        {data.page} / {data.pages}
      </span>
      <button
        disabled={busy || data.page === data.pages}
        onClick={() => load(data.page + 1)}
      >
        Next
      </button>
    </div>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className="treeDialog"
      aria-label={title}
      ref={ref}
      onCancel={close}
    >
      <div className="treeBar">
        <strong>{title}</strong>
        <button onClick={close}>Close ×</button>
      </div>
      {children}
    </dialog>
  );
}
