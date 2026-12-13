import React, { useState, useRef, useEffect } from 'react';
import { X, Send, Loader2, Sparkles, ArrowLeft } from 'lucide-react';
import { PROPERTIES, type Property } from '../data/asirData';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendedIds?: string[];
}

interface AiAdvisorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenProperty: (property: Property) => void;
}

const QUICK_PROMPTS = [
  'أبحث عن فيلا جبلية بإطلالة ضباب في النماص أو بلسمر بميزانية 3 مليون',
  'قارن العائد السياحي بين رجال ألمع وبلحمر وتنومة',
  'كم ضريبة التصرفات العقارية للمسكن الأول في السعودية؟',
  'ما أفضل الأحياء السكنية في أبها القريبة من المطار؟',
];

export function AiAdvisorDrawer({
  isOpen,
  onClose,
  onOpenProperty,
}: AiAdvisorDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'أهلاً بك في المستشار العقاري الذكي لمنصة قمم عسير. اسألني عن أسعار الأحياء في أبها ورجال ألمع وبلحمر وبلسمر والنماص وتنومة، أو قارن العائد الاستثماري، أو اطلب ترشيحاً دقيقاً يناسب ميزانيتك.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  if (!isOpen) return null;

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        recommendedIds?: string[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'تعذر الحصول على رد من المستشار العقاري الذكي.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply || '',
          recommendedIds: data.recommendedIds,
        },
      ]);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'حدث خطأ أثناء الاتصال بالمستشار الذكي.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="المستشار العقاري الذكي"
    >
      <div className="w-full max-w-lg bg-white h-full flex flex-col border-r border-slate-200 shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-sky-100 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">المستشار العقاري الذكي</h2>
              <p className="text-xs text-slate-500">خبير أبها ورجال ألمع والنماص وتنومة وعسير</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المستشار الذكي"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50">
          {messages.map((msg) => {
            const matchedProps =
              msg.recommendedIds
                ?.map((id) => PROPERTIES.find((p) => p.id === id))
                .filter((p): p is Property => Boolean(p)) ?? [];

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-start' : 'items-end'
                } space-y-2`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line shadow-xs ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-900'
                  }`}
                >
                  {msg.text}
                </div>

                {matchedProps.length > 0 && (
                  <div className="w-full max-w-[90%] space-y-1.5">
                    {matchedProps.map((prop) => (
                      <button
                        key={prop.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenProperty(prop);
                        }}
                        className="w-full text-right p-3 rounded-xl bg-white border border-slate-200 hover:border-blue-500 hover:shadow-sm transition-all flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] text-blue-600 font-bold">
                            {prop.city} · {prop.areaSqm.toLocaleString('en-US')} م²
                          </div>
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {prop.title}
                          </div>
                          <div className="text-xs text-slate-500 tabular-nums">
                            {prop.priceSar.toLocaleString('en-US')} ر.س
                          </div>
                        </div>
                        <ArrowLeft className="w-4 h-4 text-blue-600 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {loading && (
            <div className="flex justify-end">
              <div className="px-4 py-3 rounded-2xl bg-white border border-slate-200 text-xs text-slate-500 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                <span>جاري تحليل بيانات سوق عسير ومؤشر وزارة العدل...</span>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Quick Prompts + Input */}
        <div className="p-4 border-t border-slate-200 bg-white space-y-3">
          {messages.length <= 2 && (
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loading}
                  onClick={() => void sendMessage(q)}
                  className="text-right text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 hover:border-blue-500 hover:text-blue-600 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اسأل عن عقارات النماص أو أبها أو الأسعار..."
              className="flex-1 px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="إرسال السؤال"
              className="p-2.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-sm shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
