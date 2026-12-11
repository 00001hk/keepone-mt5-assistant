import type {AssistantVisualState, RiskLevel} from '../types';
import {getCopy, type Lang} from '../i18n';

interface SensoryAssistantLogoProps {
  visualState: AssistantVisualState;
  riskLevel?: RiskLevel;
  size?: number;
  compact?: boolean;
  onToggleCompact?: () => void;
  lang: Lang;
  statusMessage?: string;
}

const EXPAND_COPY: Record<Lang, {expand: string; collapse: string; scanning: string; idle: string; connected: string; alert: string}> = {
  zh: {
    expand: '展开',
    collapse: '收起',
    scanning: '正在校验只读连接...',
    idle: '状态指示器 · 只提醒不下单',
    connected: '只读哨兵监测中 · 不下单不托管',
    alert: '高危状态指示 · 需手动确认提醒',
  },
  en: {
    expand: 'Expand',
    collapse: 'Collapse',
    scanning: 'Checking read-only connection...',
    idle: 'Status Indicator · Alerts Only',
    connected: 'Read-Only Monitoring · No Orders',
    alert: 'High Risk Status · Manual Ack Needed',
  },
  ja: {
    expand: '展開',
    collapse: '折りたたむ',
    scanning: '閲覧専用接続を確認中...',
    idle: 'ステータス表示 · 通知専用',
    connected: '閲覧専用監視中 · 発注不可',
    alert: '高リスク状態 · 手動確認が必要',
  },
  ko: {
    expand: '펼치기',
    collapse: '접기',
    scanning: '읽기 전용 연결 확인 중...',
    idle: '상태 표시기 · 알림 전용',
    connected: '읽기 전용 모니터링 · 주문 불가',
    alert: '고위험 상태 · 수동 확인 필요',
  },
  vi: {
    expand: 'Mở rộng',
    collapse: 'Thu gọn',
    scanning: 'Đang kiểm tra kết nối chỉ đọc...',
    idle: 'Chỉ báo trạng thái · Chỉ cảnh báo',
    connected: 'Đang giám sát chỉ đọc · Không đặt lệnh',
    alert: 'Cảnh báo rủi ro cao · Cần xác nhận',
  },
  th: {
    expand: 'ขยาย',
    collapse: 'ย่อ',
    scanning: 'กำลังตรวจสอบการเชื่อมต่อ...',
    idle: 'ตัวแสดงสถานะ · แจ้งเตือนเท่านั้น',
    connected: 'เฝ้าระวังแบบอ่านอย่างเดียว',
    alert: 'ความเสี่ยงสูง · ต้องกดรับทราบ',
  },
  es: {
    expand: 'Expandir',
    collapse: 'Contraer',
    scanning: 'Comprobando conexión de solo lectura...',
    idle: 'Indicador de estado · Solo alertas',
    connected: 'Monitoreo solo lectura · Sin órdenes',
    alert: 'Riesgo alto · Confirmación manual',
  },
};

export function SensoryAssistantLogo({
  visualState,
  riskLevel = 'GREEN',
  size = 96,
  compact = false,
  onToggleCompact,
  lang,
  statusMessage,
}: SensoryAssistantLogoProps) {
  const isAlert = visualState === 'ALERT_HIGH_RISK' || riskLevel === 'RED';
  const isScanning = visualState === 'SCANNING' || visualState === 'TESTING_CONNECTION';
  const t = EXPAND_COPY[lang] || EXPAND_COPY.en;
  const copy = getCopy(lang);

  const stateCaption = isAlert
    ? t.alert
    : isScanning
      ? t.scanning
      : visualState === 'CONNECTED'
        ? t.connected
        : t.idle;

  if (compact) {
    return (
      <div className="m3-card rounded-[var(--kc-r-lg)] px-4 py-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <IsometricVoxelHexOne size={28} alert={isAlert} />
          <span className="typo-body font-medium text-[var(--kc-ink)] truncate">{statusMessage || stateCaption}</span>
        </div>
        {onToggleCompact && (
          <button
            type="button"
            onClick={onToggleCompact}
            aria-label={`${copy.appName} — ${t.expand}`}
            className="min-h-[44px] px-3 text-[12.5px] font-medium text-[var(--kc-primary)] hover:bg-[var(--kc-primary-soft)] rounded-full transition-colors cursor-pointer shrink-0"
          >
            {t.expand}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="m3-card rounded-[var(--kc-r-xl)] px-5 py-5 flex flex-col items-center text-center relative">
      {onToggleCompact && (
        <button
          type="button"
          onClick={onToggleCompact}
          aria-label={`${copy.appName} — ${t.collapse}`}
          className="absolute top-2 right-2 min-h-[44px] min-w-[44px] px-3 rounded-full text-[12.5px] text-[var(--kc-ink-3)] hover:text-[var(--kc-ink)] hover:bg-[var(--kc-surface-2)] transition-colors cursor-pointer"
        >
          {t.collapse}
        </button>
      )}

      {/* Strictly explanatory status indicator — zero decorative particles, zero facial features */}
      <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
        {isScanning && (
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none animate-sensory-scan"
            viewBox="0 0 128 112"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="64"
              cy="56"
              r="52"
              stroke="var(--kc-primary)"
              strokeWidth="1.75"
              strokeDasharray="42 150"
              strokeLinecap="round"
            />
          </svg>
        )}

        <div className={isAlert ? 'animate-sensory-alert' : isScanning ? '' : 'animate-sensory-idle'}>
          <IsometricVoxelHexOne size={size} alert={isAlert} />
        </div>
      </div>

      <p className="typo-caption mt-1">{statusMessage || stateCaption}</p>
    </div>
  );
}

export function IsometricVoxelHexOne({size = 96, alert = false}: {size?: number; alert?: boolean}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 block max-w-full"
      aria-label="KeepOne Status Indicator"
    >
      <polygon
        points="60,8 82,21 60,34 38,21"
        fill={alert ? 'var(--kc-alert-tint-1)' : 'var(--kc-g-green)'}
        stroke="var(--kc-surface)"
        strokeWidth="1"
      />
      <polygon
        points="38,21 60,34 38,47 16,34"
        fill={alert ? 'var(--kc-g-red)' : 'var(--kc-g-yellow)'}
        stroke="var(--kc-surface)"
        strokeWidth="1"
      />
      <polygon
        points="82,21 104,34 82,47 60,34"
        fill={alert ? 'var(--kc-crit)' : 'var(--kc-g-blue)'}
        stroke="var(--kc-surface)"
        strokeWidth="1"
      />

      <polygon
        points="16,34 38,47 38,73 16,60"
        fill={alert ? 'var(--kc-crit)' : 'var(--kc-g-blue)'}
        stroke="var(--kc-surface)"
        strokeWidth="1"
      />
      <polygon
        points="16,60 38,73 38,93 16,80"
        fill={alert ? 'var(--kc-crit-press)' : 'var(--kc-g-green)'}
        stroke="var(--kc-surface)"
        strokeWidth="1"
      />

      <polygon
        points="104,34 104,60 82,73 82,47"
        fill={alert ? 'var(--kc-alert-tint-2)' : 'var(--kc-g-red)'}
        stroke="var(--kc-surface)"
        strokeWidth="1"
      />
      <polygon
        points="104,60 104,80 82,93 82,73"
        fill={alert ? 'var(--kc-alert-tint-3)' : 'var(--kc-g-yellow)'}
        stroke="var(--kc-surface)"
        strokeWidth="1"
      />

      <polygon
        points="38,73 60,86 60,112 38,99"
        fill={alert ? 'var(--kc-alert-tint-3)' : 'var(--kc-g-red)'}
        stroke="var(--kc-surface)"
        strokeWidth="1"
      />
      <polygon
        points="82,73 82,99 60,112 60,86"
        fill={alert ? 'var(--kc-alert-tint-4)' : 'var(--kc-g-green)'}
        stroke="var(--kc-surface)"
        strokeWidth="1"
      />

      <polygon
        points="60,28 84,42 84,78 60,92 36,78 36,42"
        fill="var(--kc-surface)"
        stroke={alert ? 'var(--kc-crit)' : 'var(--kc-line)'}
        strokeWidth="1.6"
      />

      <path d="M52 44L63 37V81H55V48L49 52L46 47L52 44Z" fill={alert ? 'var(--kc-crit)' : 'var(--kc-g-green)'} />
      <path d="M63 37L68 40V84L63 81V37Z" fill={alert ? 'var(--kc-alert-tint-3)' : 'var(--kc-g-blue)'} />
    </svg>
  );
}
