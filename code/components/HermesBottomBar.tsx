import {useRef, useState} from 'react';
import {ChevronDown, ChevronUp, Loader2, Plus, Send, Sparkles} from 'lucide-react';
import {getCopy, type Lang} from '../i18n';
import {hermesApi, type HermesRouteResponse} from '../mt5AndHermesClient';

interface HermesBottomBarProps {
  lang: Lang;
  onScanningChange?: (scanning: boolean) => void;
  onJumpToBindWithNotice?: (notice: string) => void;
}

export function HermesBottomBar({lang, onScanningChange, onJumpToBindWithNotice}: HermesBottomBarProps) {
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [messages, setMessages] = useState<Array<{role: 'user' | 'hermes'; text: string; demo?: boolean; agent?: string}>>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const copy = getCopy(lang);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || busy) return;
    setInput('');
    setExpanded(true);
    setBusy(true);
    onScanningChange?.(true);

    setMessages((prev) => [...prev, {role: 'user', text}]);

    try {
      const res: HermesRouteResponse = await hermesApi.route({
        action: 'CHAT',
        message: text,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'hermes',
          text: res.reply_text,
          demo: res.demo ?? true,
          agent: res.agent,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'hermes',
          text: copy.errors.unauthorized,
          demo: true,
        },
      ]);
    } finally {
      setBusy(false);
      onScanningChange?.(false);
    }
  };

  const handleUploadScreenshot = async (file: File) => {
    setExpanded(true);
    setBusy(true);
    onScanningChange?.(true);
    setMessages((prev) => [
      ...prev,
      {
        role: 'user',
        text: `${copy.uploadScreenshotAria}: ${file.name}`,
      },
    ]);

    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('read failed'));
        reader.readAsDataURL(file);
      });
      const res = await hermesApi.route({
        action: 'OCR_BIND',
        image_base64: base64.slice(0, 50000),
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'hermes',
          text: res.reply_text,
          demo: res.demo ?? true,
          agent: res.agent,
        },
      ]);
      if (!res.extracted_credentials && onJumpToBindWithNotice) {
        onJumpToBindWithNotice(res.reply_text);
      }
    } finally {
      setBusy(false);
      onScanningChange?.(false);
    }
  };

  return (
    <div className="sticky bottom-0 z-20 -mx-4 px-4 sm:mx-0 sm:px-0 pt-4 pb-[calc(12px+env(safe-area-inset-bottom))] bg-gradient-to-t from-[var(--kc-bg)] via-[var(--kc-bg)] to-transparent">
      {expanded && messages.length > 0 && (
        <div className="mb-3 m3-card-elevated rounded-[var(--kc-r-xl)] p-4 h-[52vh] max-h-[60vh] flex flex-col bg-[var(--kc-surface)] animate-page-enter">
          <div className="flex items-center justify-between border-b border-[var(--kc-line-soft)] pb-2.5 mb-3 shrink-0">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[var(--kc-ink)]">
              <Sparkles className="w-4 h-4 text-[var(--kc-primary)]" strokeWidth={1.75} />
              <span>Hermes</span>
            </span>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Hide chat stream"
              className="min-h-[44px] px-2.5 text-[12.5px] text-[var(--kc-ink-3)] hover:text-[var(--kc-ink)] inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronDown className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-[var(--kc-r-lg)] px-3.5 py-2.5 text-[13px] leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[var(--kc-primary-soft)] text-[var(--kc-ink)] ml-8'
                    : 'bg-[var(--kc-surface-2)] border border-[var(--kc-line-soft)] text-[var(--kc-ink)] mr-6'
                }`}
              >
                {m.role === 'hermes' && (
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-[var(--kc-primary-ink)]">Hermes ({m.agent || 'sentinel'})</span>
                    {m.demo && (
                      <span className="px-1.5 py-0.5 rounded bg-[var(--kc-notice-bg)] text-[var(--kc-notice-ink)] text-[11px] font-semibold">
                        {copy.demoBadge}
                      </span>
                    )}
                  </div>
                )}
                <div>{m.text}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="m3-card-elevated rounded-full px-2 py-1.5 flex items-center gap-1.5 bg-[var(--kc-surface)]">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          aria-label={copy.uploadScreenshotAria}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleUploadScreenshot(f);
            e.currentTarget.value = '';
          }}
        />

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          aria-label={copy.uploadScreenshotAria}
          className="min-w-[44px] min-h-[44px] rounded-full bg-[var(--kc-surface-2)] hover:bg-[var(--kc-primary-soft)] text-[var(--kc-primary)] flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-5 h-5" strokeWidth={1.75} />
        </button>

        <input
          type="text"
          value={input}
          aria-label={copy.askPlaceholder}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') sendMessage();
          }}
          placeholder={copy.askPlaceholder}
          className="flex-1 bg-transparent text-[14px] text-[var(--kc-ink)] placeholder:text-[var(--kc-ink-4)] outline-none px-1.5 min-w-0"
        />

        {messages.length > 0 && !expanded && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label="Expand chat"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-[var(--kc-surface-2)] text-[var(--kc-ink-3)] cursor-pointer"
          >
            <ChevronUp className="w-4 h-4" strokeWidth={1.75} />
          </button>
        )}

        <button
          type="button"
          onClick={() => sendMessage()}
          disabled={busy || !input.trim()}
          aria-label="Send message"
          className="min-w-[44px] min-h-[44px] rounded-full bg-[var(--kc-primary)] hover:bg-[var(--kc-primary-press)] text-[var(--kc-ink-inverse)] flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed m3-press"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} /> : <Send className="w-4 h-4" strokeWidth={1.75} />}
        </button>
      </div>
    </div>
  );
}
