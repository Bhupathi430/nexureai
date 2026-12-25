import { useState, useRef, useEffect, type FormEvent } from 'react';
import {
  ArrowUp,
  RotateCcw,
  AlertCircle,
  Copy,
  Check,
} from 'lucide-react';
import { NexureAvatar } from './NexureEmblem';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface NexureAgentProps {
  queuedPrompt: string | null;
  onPromptConsumed: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}

function nowTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function createInitialMessage(): Message {
  return {
    id: 'welcome',
    role: 'assistant',
    content:
      'Hello, I am Nexure — your AI Agent from NexureAi (Nexure Studio Groups). Ask me about our March 2027 launch, features, or transparent ₹ and $ plans.',
    timestamp: nowTime(),
  };
}

function renderFormattedText(content: string) {
  const lines = content.split('\n');
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={idx} className="h-2" />;
    const isBullet = /^[-*•]\s+/.test(trimmed);
    const cleanText = isBullet ? trimmed.replace(/^[-*•]\s+/, '') : trimmed;
    if (isBullet) {
      return (
        <div key={idx} className="flex items-start gap-2.5 mt-1.5">
          <span
            className="mt-[9px] h-[1.5px] w-2.5 bg-[#2563EB] shrink-0"
            aria-hidden="true"
          />
          <span>{cleanText}</span>
        </div>
      );
    }
    return (
      <p key={idx} className={idx > 0 ? 'mt-1.5' : ''}>
        {cleanText}
      </p>
    );
  });
}

export default function NexureAgent({
  queuedPrompt,
  onPromptConsumed,
  inputRef,
}: NexureAgentProps) {
  const [messages, setMessages] = useState<Message[]>(() => [createInitialMessage()]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedText, setLastFailedText] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, error]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setError(null);
    setLastFailedText(null);
    setInput('');

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: nowTime(),
    };

    const assistantId = `assistant-${Date.now() + 1}`;
    const historyForApi = [...messages, userMsg]
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: assistantId, role: 'assistant', content: '', timestamp: nowTime() },
    ]);
    setLoading(true);

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: historyForApi }),
      });

      const contentType = response.headers.get('content-type') || '';

      if (!response.ok || !contentType.includes('text/event-stream')) {
        const data = await response.json().catch(() => ({}));
        const message =
          typeof data.error === 'string'
            ? data.error
            : 'Unable to reach Nexure right now. Please try again.';
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        setError(message);
        setLastFailedText(trimmed);
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        setError('Streaming connection unavailable. Please try again.');
        setLastFailedText(trimmed);
        return;
      }

      const decoder = new TextDecoder();
      let buffer = '';
      let streamText = '';
      let streamErrored = false;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const chunk of events) {
          const line = chunk
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!line) continue;

          try {
            const payload = JSON.parse(line.slice(6)) as {
              type?: string;
              text?: string;
              error?: string;
            };

            if (payload.type === 'delta' && typeof payload.text === 'string') {
              streamText += payload.text;
              const current = streamText;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: current } : m
                )
              );
            } else if (payload.type === 'error') {
              streamErrored = true;
              setMessages((prev) => prev.filter((m) => m.id !== assistantId));
              setError(
                payload.error || 'Nexure could not respond right now. Please try again.'
              );
              setLastFailedText(trimmed);
            }
          } catch {
            // Ignore malformed SSE fragments
          }
        }
      }

      if (!streamErrored && !streamText.trim()) {
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        setError('Nexure could not respond right now. Please try again.');
        setLastFailedText(trimmed);
      }
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== assistantId));
      setError('Connection error while contacting Nexure. Please try again.');
      setLastFailedText(trimmed);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (queuedPrompt && !loading) {
      const prompt = queuedPrompt;
      onPromptConsumed();
      void sendMessage(prompt);
    }
  }, [queuedPrompt]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage(input);
  };

  const handleReset = () => {
    setMessages([createInitialMessage()]);
    setError(null);
    setLastFailedText(null);
    setInput('');
    inputRef.current?.focus();
  };

  return (
    <section id="nexure" className="scroll-mt-20 py-16 sm:py-20 md:py-28">
      <div className="mx-auto max-w-[900px] px-5 sm:px-6">
        <div className="reveal text-center mb-12">
          <p className="text-[12.5px] font-semibold tracking-[0.12em] uppercase text-[#1D4ED8] mb-3">
            Nexure AI Agent
          </p>
          <h2
            className="text-[clamp(2rem,3.6vw,3rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-[#0A162E]"
            style={{ textWrap: 'balance' }}
          >
            Chat with <span className="blue-text-gradient">Nexure.</span>
          </h2>
          <p className="mt-4 text-[16px] leading-[1.6] text-[#425573] max-w-[52ch] mx-auto">
            Fast, instant replies from your personal AI Agent at{' '}
            <span className="font-brand text-[18px] blue-text-gradient align-baseline">
              NexureAi
            </span>
            .
          </p>
        </div>

        <div className="reveal rounded-3xl studio-card overflow-hidden flex flex-col min-h-[460px] sm:min-h-[540px]">
          {/* Focused Workspace Header */}
          <div className="px-6 py-4 bg-white/95 border-b border-[#1E40AF]/10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <NexureAvatar size={42} active={loading} />
              <div className="min-w-0">
                <h3 className="text-[15.5px] font-semibold text-[#0A162E] leading-tight truncate">
                  Nexure
                </h3>
                <p className="text-[12px] text-[#5B6F8E] mt-0.5 truncate">
                  {loading ? 'Streaming reply…' : 'AI Agent · NexureAi'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleReset}
              disabled={messages.length <= 1 && !error}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-medium text-[#425573] hover:text-[#1D4ED8] bg-[#F2F7FF] hover:bg-[#DBEAFE]/70 disabled:opacity-35 disabled:pointer-events-none rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New chat</span>
            </button>
          </div>

          {/* Scrollable Conversation Canvas */}
          <div
            ref={scrollRef}
            className="flex-1 px-6 sm:px-7 py-7 space-y-6 max-h-[480px] overflow-y-auto bg-[#FAFCFF]"
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isEmptyStreaming = !isUser && !msg.content && loading;
              const isCopied = copiedId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3.5 ${
                    isUser ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {!isUser && (
                    <div className="mt-0.5 shrink-0">
                      <NexureAvatar size={34} active={isEmptyStreaming} />
                    </div>
                  )}

                  <div
                    className={`max-w-[82%] flex flex-col ${
                      isUser ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`rounded-2xl px-4.5 py-3.5 text-[14.5px] leading-[1.62] ${
                        isUser
                          ? 'bg-gradient-to-br from-[#2563EB] to-[#1E40AF] text-white font-medium rounded-tr-sm shadow-[0_10px_24px_-12px_rgba(37,99,235,0.5)]'
                          : 'bg-white text-[#0F2347] border border-[#1E40AF]/12 rounded-tl-sm shadow-[0_6px_20px_-14px_rgba(15,42,102,0.16)]'
                      }`}
                    >
                      {isEmptyStreaming ? (
                        <div className="flex items-center gap-1.5 py-1" aria-label="Nexure is responding">
                          {[0, 1, 2].map((dot) => (
                            <span
                              key={dot}
                              className="w-1.5 h-1.5 rounded-full bg-[#2563EB] animate-bounce"
                              style={{ animationDelay: `${dot * 0.14}s` }}
                            />
                          ))}
                        </div>
                      ) : (
                        renderFormattedText(msg.content)
                      )}
                    </div>

                    <div className="mt-1.5 px-1 flex items-center gap-3 text-[11.5px] text-[#647899] tabular-nums">
                      <span>{isUser ? 'You' : 'Nexure'} · {msg.timestamp}</span>
                      {!isUser && msg.content && !isEmptyStreaming && (
                        <button
                          type="button"
                          onClick={() => void handleCopy(msg.id, msg.content)}
                          className="inline-flex items-center gap-1 text-[#475A78] hover:text-[#1D4ED8] transition-colors cursor-pointer"
                          aria-label="Copy reply"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3 h-3 text-[#2563EB]" />
                              <span className="text-[#2563EB] font-medium">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3.5 text-[13.5px] text-[#991B1B]"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <div className="flex-1">
                  <p>{error}</p>
                  {lastFailedText && (
                    <button
                      type="button"
                      onClick={() => void sendMessage(lastFailedText)}
                      className="mt-1.5 text-[12px] font-semibold text-[#7F1D1D] underline hover:no-underline cursor-pointer"
                    >
                      Try again
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Sleek Single-Focus Composer */}
          <form
            onSubmit={handleSubmit}
            className="p-4 bg-white border-t border-[#1E40AF]/10"
          >
            <div className="flex items-center gap-2.5 p-1.5 pl-4 rounded-2xl bg-[#F4F8FF] border border-[#1E40AF]/16 focus-within:border-[#2563EB] focus-within:bg-white transition-colors">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Nexure anything…"
                disabled={loading}
                aria-label="Message Nexure"
                className="flex-1 py-2.5 text-[15px] text-[#0A162E] placeholder-[#7B8FA9] bg-transparent focus:outline-none disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message to Nexure"
                className="blue-btn inline-flex items-center justify-center gap-1.5 px-4.5 h-10 rounded-xl shrink-0 text-[13px] font-semibold whitespace-nowrap cursor-pointer disabled:opacity-35 disabled:pointer-events-none"
              >
                <span>Send</span>
                <ArrowUp className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
