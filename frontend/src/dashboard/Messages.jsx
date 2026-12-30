import { useState } from "react";
import { useCan } from "../context/AuthContext";
import Icon from "../components/ui/Icon";
import api, { errorMessage } from "../lib/api";
import { useApi } from "../lib/hooks";
import { cls, dateTime } from "../lib/format";
import { useToast } from "../context/ToastContext";
import { Confirm, PageHeader } from "./ui";

export default function Messages() {
  const can = useCan("messages");
  const { data: messages, setData, loading } = useApi("/contact/", { initial: [] });
  const [openId, setOpenId] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const toast = useToast();
  const open = messages.find((m) => m.id === openId);

  async function select(m) {
    setOpenId(m.id);
    if (!m.is_read && can.change) {
      setData((list) => list.map((x) => (x.id === m.id ? { ...x, is_read: true } : x)));
      api.patch(`/contact/${m.id}/`, { is_read: true }).catch(() => {});
    }
  }

  async function remove() {
    try {
      await api.delete(`/contact/${deleting.id}/`);
      setData((list) => list.filter((x) => x.id !== deleting.id));
      if (openId === deleting.id) setOpenId(null);
      setDeleting(null);
      toast("Message deleted");
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  }

  return (
    <div>
      <PageHeader title="Messages" subtitle="Enquiries sent from the contact page." />
      <div className="card grid min-h-[520px] overflow-hidden lg:grid-cols-[360px_1fr]">
        <ul className="divide-y divide-slate-100 border-r border-slate-100">
          {loading && <li className="p-6 text-sm text-slate-500">Loading…</li>}
          {!loading && !messages.length && <li className="p-6 text-sm text-slate-500">No messages yet.</li>}
          {messages.map((m) => (
            <li key={m.id}>
              <button onClick={() => select(m)} className={cls("w-full px-4 py-3.5 text-left transition", openId === m.id ? "bg-slate-50" : "hover:bg-slate-50")}>
                <div className="flex items-center gap-2">
                  {!m.is_read && <span className="h-2 w-2 shrink-0 rounded-full bg-sky-500" aria-label="Unread" />}
                  <p className={cls("flex-1 truncate text-sm", !m.is_read && "font-semibold")}>{m.name}</p>
                  <span className="text-xs text-slate-400">{dateTime(m.created_at)}</span>
                </div>
                <p className="mt-0.5 truncate text-sm text-slate-700">{m.subject || "(no subject)"}</p>
                <p className="truncate text-xs text-slate-500">{m.message}</p>
              </button>
            </li>
          ))}
        </ul>
        <div className="p-6">
          {open ? (
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold">{open.subject || "(no subject)"}</h2>
                  <p className="text-sm text-slate-500">
                    {open.name} · {open.email} · {dateTime(open.created_at)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <a href={`mailto:${open.email}?subject=Re: ${encodeURIComponent(open.subject || "Your message to MANOR")}`} className="d-btn-primary">
                    <Icon name="mail" size={16} /> Reply
                  </a>
                  <button hidden={!can.delete} onClick={() => setDeleting(open)} className="d-btn-ghost px-2.5" aria-label="Delete message">
                    <Icon name="trash" size={16} />
                  </button>
                </div>
              </div>
              <p className="mt-6 text-sm leading-relaxed whitespace-pre-line text-slate-700">{open.message}</p>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-center text-sm text-slate-400">
              <Icon name="message" size={32} stroke={1.2} />
              <p className="mt-3">Select a message to read it.</p>
            </div>
          )}
        </div>
      </div>
      <Confirm open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} title="Delete message?" />
    </div>
  );
}
