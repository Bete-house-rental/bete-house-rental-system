import React, { useMemo, useState } from 'react';
import { Lock, MessageSquare, Phone, Send, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';

interface MessagesPanelProps {
  initialThreadKey?: string;
}

export const MessagesPanel: React.FC<MessagesPanelProps> = ({ initialThreadKey }) => {
  const {
    language,
    currentUser,
    messages,
    houses,
    rentalRequests,
    brokerRequests,
    getUserById,
    sendMessage,
  } = useApp();

  const threads = useMemo(() => {
    if (!currentUser) return [];
    const map = new Map<
      string,
      {
        threadKey: string;
        otherUserId: string;
        houseId?: string;
        subtitle: string;
        lastMessage: string;
        lastTime: string;
      }
    >();

    // Ensure rental requests and broker requests create visible threads
    rentalRequests.forEach((req) => {
      if (req.clientId !== currentUser.id && req.recipientId !== currentUser.id) return;
      const key = `rental:${req.id}`;
      const otherId = req.clientId === currentUser.id ? req.recipientId : req.clientId;
      const house = houses.find((h) => h.id === req.houseId);
      map.set(key, {
        threadKey: key,
        otherUserId: otherId,
        houseId: req.houseId,
        subtitle: house ? house.title : 'House Inquiry',
        lastMessage: req.initialMessage,
        lastTime: req.createdAt,
      });
    });

    brokerRequests.forEach((breq) => {
      if (breq.ownerId !== currentUser.id && breq.brokerId !== currentUser.id) return;
      const key = `broker:${breq.ownerId}:${breq.brokerId}`;
      const otherId = breq.ownerId === currentUser.id ? breq.brokerId : breq.ownerId;
      map.set(key, {
        threadKey: key,
        otherUserId: otherId,
        subtitle: `Broker Partnership · ${breq.houseLocation}`,
        lastMessage: breq.notes || 'Broker request',
        lastTime: breq.createdAt,
      });
    });

    // Override with latest messages
    messages.forEach((m) => {
      if (m.senderId !== currentUser.id && m.receiverId !== currentUser.id) return;
      const otherId = m.senderId === currentUser.id ? m.receiverId : m.senderId;
      const existing = map.get(m.threadKey);
      const house = m.houseId ? houses.find((h) => h.id === m.houseId) : undefined;
      map.set(m.threadKey, {
        threadKey: m.threadKey,
        otherUserId: otherId,
        houseId: m.houseId || existing?.houseId,
        subtitle: existing?.subtitle || house?.title || 'Direct Conversation',
        lastMessage: m.text,
        lastTime: m.createdAt,
      });
    });

    return Array.from(map.values()).sort((a, b) =>
      b.lastTime.localeCompare(a.lastTime)
    );
  }, [currentUser, messages, rentalRequests, brokerRequests, houses]);

  const [selectedKey, setSelectedKey] = useState<string | undefined>(
    initialThreadKey || threads[0]?.threadKey
  );
  const [draft, setDraft] = useState('');
  const [sendError, setSendError] = useState('');
  const [sending, setSending] = useState(false);

  const activeThread =
    threads.find((th) => th.threadKey === selectedKey) || threads[0];

  const activeMessages = useMemo(() => {
    if (!activeThread) return [];
    return messages.filter((m) => m.threadKey === activeThread.threadKey);
  }, [messages, activeThread]);

  const otherUser = activeThread ? getUserById(activeThread.otherUserId) : undefined;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !draft.trim() || sending) return;
    setSendError('');
    setSending(true);
    try {
      const result = await sendMessage(activeThread.threadKey, activeThread.otherUserId, draft, activeThread.houseId);
      if (!result.ok) {
        setSendError(result.error || 'Message could not be sent.');
        return;
      }
      setDraft('');
    } catch (error) {
      setSendError(error instanceof Error ? error.message : 'Message could not be sent.');
    } finally {
      setSending(false);
    }
  };

  if (!currentUser) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="grid min-h-[540px] grid-cols-1 md:grid-cols-3">
          {/* Thread List */}
          <div className="border-b border-slate-200 bg-slate-50/70 md:border-b-0 md:border-r">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                <MessageSquare className="h-4 w-4 text-teal-600" />
                {t(language, 'messagesTab')}
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {threads.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-500">
                  {t(language, 'noMessagesYet')}
                </p>
              ) : (
                threads.map((th) => {
                  const person = getUserById(th.otherUserId);
                  const isActive = activeThread?.threadKey === th.threadKey;
                  return (
                    <button
                      key={th.threadKey}
                      onClick={() => setSelectedKey(th.threadKey)}
                      className={`w-full px-5 py-3.5 text-left transition ${
                        isActive ? 'bg-teal-50 border-l-4 border-teal-600' : 'hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {person?.name || 'User'}
                        </span>
                        <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-500 border border-slate-200">
                          {person?.role}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs font-semibold text-teal-700">
                        {th.subtitle}
                      </p>
                      <p className="mt-1 truncate text-xs text-slate-500">{th.lastMessage}</p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Active Chat Pane */}
          <div className="flex flex-col md:col-span-2">
            {activeThread ? (
              <>
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {otherUser?.name || 'Bete member'}
                      </h3>
                      {otherUser?.role === 'broker' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700 border border-teal-200">
                          <ShieldCheck className="h-3 w-3" />
                          {otherUser.licenseNumber}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">{activeThread.subtitle}</p>
                  </div>

                  {/* Respect Client Privacy Setting */}
                  {otherUser && <div className="text-xs">
                    {otherUser.phonePrivate ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-600">
                        <Lock className="h-3 w-3" />
                        {t(language, 'privacyActiveLabel')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 font-semibold text-teal-700">
                        <Phone className="h-3 w-3" />
                        {otherUser.phone}
                      </span>
                    )}
                  </div>}
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/40 p-6">
                  {activeMessages.map((m) => {
                    const isMe = m.senderId === currentUser.id;
                    return (
                      <div
                        key={m.id}
                        className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-2xs ${
                            isMe
                              ? 'bg-teal-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-800'
                          }`}
                        >
                          <p>{m.text}</p>
                          <p
                            className={`mt-1 text-[10px] ${
                              isMe ? 'text-teal-100' : 'text-slate-400'
                            }`}
                          >
                            {new Date(m.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {sendError && (
                  <p role="alert" className="border-t border-rose-100 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700">
                    {sendError}
                  </p>
                )}
                <form
                  onSubmit={handleSend}
                  className="flex items-center gap-2 border-t border-slate-200 bg-white p-4"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={t(language, 'typeMessagePlaceholder')}
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs focus:border-teal-500 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {t(language, 'sendMessageBtn')}
                  </button>
                </form>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center p-10 text-sm text-slate-400">
                {t(language, 'noMessagesYet')}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
