"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { MessageCircle, Send, RefreshCw, CheckCircle2, RotateCcw, X } from "lucide-react";

export default function AdminSupportChatPage() {
  const [threads, setThreads] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [previewImg, setPreviewImg] = useState<string | null>(null);

  const loadThreads = async () => {
    const res = await apiFetch("/api/admin/support-threads");
    if (Array.isArray(res)) {
      setThreads(res);
      if (!selectedId && res.length > 0) setSelectedId(res[0].id);
    }
  };

  useEffect(() => {
    loadThreads();
    const interval = setInterval(loadThreads, 10000);
    return () => clearInterval(interval);
  }, []);

  const selected = threads.find((t) => t.id === selectedId) || null;

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !reply.trim()) return;
    setSending(true);
    try {
      const res = await apiFetch(`/api/admin/support-threads/${selected.id}/reply`, {
        method: "POST",
        body: JSON.stringify({ body: reply.trim() }),
      });
      if (res.error) return alert(res.error);
      setReply("");
      loadThreads();
    } finally {
      setSending(false);
    }
  };

  const toggleStatus = async (status: "OPEN" | "CLOSED") => {
    if (!selected) return;
    await apiFetch(`/api/admin/support-threads/${selected.id}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    });
    loadThreads();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-emerald-400" /> Live Support Chat (Super Admin)
          </h1>
          <p className="text-xs text-slate-400">
            Ang replies dito ay lalabas sa web chat ng customer at mase-send din sa email nila mula sa support@swifftnet.site.
          </p>
        </div>
        <button
          onClick={loadThreads}
          className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-emerald-500/40 text-xs font-semibold text-emerald-400 flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-4 h-[620px]">
        {/* Thread List */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-y-auto divide-y divide-slate-800">
          {threads.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">Wala pang support chats.</div>
          ) : (
            threads.map((t) => {
              const lastMsg = t.messages?.[t.messages.length - 1];
              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full text-left p-4 hover:bg-slate-800/50 transition ${
                    selectedId === t.id ? "bg-slate-800/80 border-l-4 border-emerald-500" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white text-xs truncate">{t.name}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
                        t.status === "OPEN" ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-700 text-slate-300"
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">
                    #{t.threadCode} • {t.source} • {t.email}
                  </p>
                  {lastMsg && (
                    <p className="text-[11px] text-slate-300 truncate mt-1">{lastMsg.body}</p>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Conversation Panel */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col overflow-hidden">
          {!selected ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
              Pumili ng conversation sa kaliwa.
            </div>
          ) : (
            <>
              <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-white">
                    {selected.name} <span className="text-emerald-400 font-mono text-xs">#{selected.threadCode}</span>
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    {selected.email} • Source: {selected.source}
                  </p>
                </div>
                {selected.status === "OPEN" ? (
                  <button
                    onClick={() => toggleStatus("CLOSED")}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Close Chat
                  </button>
                ) : (
                  <button
                    onClick={() => toggleStatus("OPEN")}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reopen
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
                {selected.messages?.map((m: any) => (
                  <div
                    key={m.id}
                    className={`flex flex-col max-w-[80%] ${
                      m.sender === "ADMIN" ? "ml-auto items-end" : "mr-auto items-start"
                    }`}
                  >
                    <div
                      className={`px-3.5 py-2.5 rounded-2xl whitespace-pre-wrap break-words ${
                        m.sender === "ADMIN"
                          ? "bg-emerald-500 text-slate-950 font-medium rounded-br-sm"
                          : "bg-slate-800 text-slate-100 rounded-bl-sm"
                      }`}
                    >
                      {m.imageUrl && (
                        <img
                          src={m.imageUrl}
                          alt="Customer attachment"
                          onClick={() => setPreviewImg(m.imageUrl)}
                          className="max-h-48 rounded-lg mb-1.5 cursor-pointer border border-black/10"
                        />
                      )}
                      {m.body !== "[Image Attachment]" && m.body}
                    </div>
                    <span className="text-[9px] text-slate-500 mt-0.5 px-1">
                      {m.sender === "ADMIN" ? "You (Support)" : selected.name} •{" "}
                      {new Date(m.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>

              <form onSubmit={handleReply} className="p-3 bg-slate-950 border-t border-slate-800 flex gap-2">
                <input
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Write a reply (sent to web chat + customer email)..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" /> Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {previewImg && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewImg(null)}
        >
          <div className="relative max-w-3xl w-full bg-slate-900 border border-slate-700 rounded-2xl p-3">
            <button
              onClick={() => setPreviewImg(null)}
              className="absolute top-3 right-3 p-1.5 rounded-lg bg-slate-800 text-white"
            >
              <X className="w-4 h-4" />
            </button>
            <img src={previewImg} alt="Preview" className="max-h-[80vh] mx-auto rounded-lg" />
          </div>
        </div>
      )}
    </div>
  );
}