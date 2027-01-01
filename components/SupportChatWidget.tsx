"use client";

import React, { useEffect, useRef, useState } from "react";
import { MessageCircle, X, Send, Paperclip, Image as ImageIcon, Loader2, Bot } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://billing-api.swifftnet.site";

interface SupportChatWidgetProps {
  source: "LANDING" | "VPN";
}

export default function SupportChatWidget({ source }: SupportChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [threadCode, setThreadCode] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [body, setBody] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const storageKey = `rms_support_thread_${source.toLowerCase()}`;

  // Load saved thread & auto-fill kung logged in sa /vpn
  useEffect(() => {
    const savedThread = localStorage.getItem(storageKey);
    if (savedThread) {
      setThreadId(savedThread);
    }
    const savedCust = localStorage.getItem("rms_vpn_customer");
    if (savedCust) {
      try {
        const cust = JSON.parse(savedCust);
        if (cust.name) setName(cust.name);
        if (cust.email) setEmail(cust.email);
      } catch {}
    }
  }, [storageKey]);

  const fetchThread = async (id: string) => {
    try {
      const res = await fetch(`${API_URL}/api/support/threads/${id}`);
      if (!res.ok) {
        if (res.status === 404) {
          localStorage.removeItem(storageKey);
          setThreadId(null);
          setMessages([]);
        }
        return;
      }
      const data = await res.json();
      setThreadCode(data.threadCode);
      setMessages(data.messages || []);
    } catch {}
  };

  useEffect(() => {
    if (!threadId || !open) return;
    fetchThread(threadId);
    const interval = setInterval(() => fetchThread(threadId), 10000);
    return () => clearInterval(interval);
  }, [threadId, open]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      e.target.value = "";
      return alert("Max 4MB image.");
    }
    const reader = new FileReader();
    reader.onloadend = () => setImageUrl(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() && !imageUrl) return;
    if (!threadId && (!name.trim() || !email.trim())) {
      return alert("Ilagay ang pangalan at email address mo.");
    }

    setSending(true);
    try {
      const res = await fetch(`${API_URL}/api/support/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threadId,
          name: name.trim(),
          email: email.trim(),
          body: body.trim(),
          source,
          imageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) return alert(data.error || "Failed to send message.");

      if (data.thread?.id) {
        setThreadId(data.thread.id);
        setThreadCode(data.thread.threadCode);
        localStorage.setItem(storageKey, data.thread.id);
      }
      setBody("");
      setImageUrl(null);
      if (data.thread?.id) fetchThread(data.thread.id);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {open && (
        <div className="mb-3 w-[340px] sm:w-[370px] h-[480px] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                RMS Live Support
              </h3>
              <p className="text-[11px] text-slate-400">
                {threadCode ? `Ticket #${threadCode} • ` : ""}Replies via chat & email
              </p>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 text-xs">
            {messages.length === 0 ? (
              <div className="text-center text-slate-400 py-8 space-y-1">
                <p className="font-semibold text-slate-300">Kumusta! Paano kami makakatulong?</p>
                <p className="text-[11px]">
                  Mag-iwan ng message dito at magre-reply kami sa chat box at sa email mo (<span className="text-emerald-400">support@swifftnet.site</span>).
                </p>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col max-w-[85%] ${
                    m.sender === "CUSTOMER" ? "ml-auto items-end" : "mr-auto items-start"
                  }`}
                >
                  <div
                    className={`px-3 py-2 rounded-2xl whitespace-pre-wrap break-words ${
                      m.sender === "CUSTOMER"
                        ? "bg-emerald-500 text-slate-950 font-medium rounded-br-sm"
                        : "bg-slate-800 text-slate-100 rounded-bl-sm"
                    }`}
                  >
                    {m.imageUrl && (
                      <img
                        src={m.imageUrl}
                        alt="Attachment"
                        className="max-h-40 rounded-lg mb-1.5 border border-black/10"
                      />
                    )}
                    {m.body !== "[Image Attachment]" && m.body}
                  </div>
                  <span className="text-[9px] text-slate-500 mt-0.5 px-1">
                    {m.sender === "CUSTOMER" ? "You" : "RMS Support"} •{" "}
                    {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              ))
            )}
            <div ref={endRef} />
          </div>

          {/* Input Form */}
          <form onSubmit={handleSend} className="p-3 bg-slate-950 border-t border-slate-800 space-y-2">
            {!threadId && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Your Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
                <input
                  required
                  type="email"
                  placeholder="Your Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
            )}

            {imageUrl && (
              <div className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-emerald-400">
                <span className="flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" /> Screenshot attached
                </span>
                <button type="button" onClick={() => setImageUrl(null)} className="text-slate-400 hover:text-rose-400">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <label className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-400 hover:text-emerald-400 cursor-pointer">
                <Paperclip className="w-4 h-4" />
                <input type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
              </label>
              <input
                placeholder="Type your message..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={sending}
                className="p-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 disabled:opacity-50"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Floating Toggle Button with Robot Badge */}
      <div className="flex flex-col items-end gap-1.5">
        {!open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 border border-emerald-500/50 text-emerald-300 text-[11px] font-bold shadow-lg animate-bounce"
          >
            <Bot className="w-4 h-4 text-emerald-400" />
            <span>Need Help?</span>
          </button>
        )}
        <button
          onClick={() => setOpen((o) => !o)}
          className="relative w-14 h-14 rounded-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 shadow-lg shadow-emerald-500/25 flex items-center justify-center transition transform hover:scale-105"
          aria-label="Open Support Chat"
        >
          {open ? (
            <X className="w-6 h-6" />
          ) : (
            <>
              <Bot className="w-7 h-7" />
              <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-300 border-2 border-slate-950 animate-ping" />
              <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-300 border-2 border-slate-950" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}