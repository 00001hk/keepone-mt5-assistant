import {useRef, useState} from 'react';
import {ChevronDown, ChevronUp, Loader2, Plus, Send, Sparkles} from 'lucide-react';
import {hermesApi, type HermesRouteResponse, type Lang} from '../mt5AndHermesClient';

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
          text: lang === 'zh' ? '请先完成模拟登录后再向 Hermes 提问。' : 'Please sign in to chat with Hermes.',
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
        text: lang === 'zh' ? `上传 MT5 截图：${file.name}` : `Uploaded MT5 screenshot: ${file.name}`,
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
    <div className="sticky bottom-0 z-20 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] bg-gradient-to-t from-white via-white to-white/0">
      {/* Expanded 60% viewport stream card */}
      {expanded && messages.length > 0 && (
        <div className="mb-3 m3-card-elevated rounded-[20px] p-4 h-[52vh] max-h-[60vh] flex flex-col bg-white animate-page-enter">
          <div className="flex items-center justify-between border-b border-[#E9ECF0] pb-2.5 mb-3 shrink-0">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0F1319]">
              <Sparkles className="w-4 h-4 text-[#1A73E8]" />
              <span>{lang === 'zh' ? 'Hermes 对话流' : 'Hermes Stream'}</span>
            </span>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="min-h-[44px] px-2.5 text-[12.5px] text-[#6B7684] hover:text-[#0F1319] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{lang === 'zh' ? '收起' : 'Hide'}</span>
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-[16px] px-3.5 py-2.5 text-[13px] leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[#E8F0FE] text-[#0F1319] ml-8'
                    : 'bg-[#F8F9FA] border border-[#E9ECF0] text-[#0F1319] mr-6'
                }`}
              >
                {m.role === 'hermes' && (
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-[#1967D2]">Hermes ({m.agent || 'sentinel'})</span>
                    {m.demo && (
                      <span className="px-1.5 py-0.5 rounded bg-[#FEF7E0] text-[#7A5B00] text-[11px] font-semibold">
                        {lang === 'zh' ? '演示' : 'Demo'}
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

      {/* Capsule input bar with 44x44 touch targets */}
      <div className="m3-card-elevated rounded-full px-2 py-1.5 flex items-center gap-1.5 bg-white">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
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
          aria-label={lang === 'zh' ? '上传 MT5 截图' : 'Upload MT5 Screenshot'}
          className="min-w-[44px] min-h-[44px] rounded-full bg-[#F8F9FA] hover:bg-[#E8F0FE] text-[#1A73E8] flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-5 h-5" />
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') sendMessage();
          }}
          placeholder={lang === 'zh' ? '问一句 / 上传 MT5 截图' : 'Ask Hermes / Upload MT5 screenshot'}
          className="flex-1 bg-transparent text-[14px] text-[#0F1319] placeholder:text-[#AEB6C2] outline-none px-1.5 min-w-0"
        />

        {messages.length > 0 && !expanded && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label="Expand chat"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-[#F8F9FA] text-[#6B7684] cursor-pointer"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => sendMessage()}
          disabled={busy || !input.trim()}
          aria-label="Send"
          className="min-w-[44px] min-h-[44px] rounded-full bg-[#1A73E8] hover:bg-[#1765CC] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed m3-press"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
