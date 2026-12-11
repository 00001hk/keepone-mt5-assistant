import type {AssistantVisualState, RiskLevel} from '../types';
import type {Lang} from '../mt5AndHermesClient';

interface SensoryAssistantLogoProps {
  visualState: AssistantVisualState;
  riskLevel?: RiskLevel;
  size?: number;
  compact?: boolean;
  onToggleCompact?: () => void;
  lang: Lang;
  statusMessage?: string;
}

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

  const stateCaption = isAlert
    ? lang === 'zh'
      ? '高危状态指示 · 需手动确认提醒'
      : 'High Risk Status · Manual Ack Needed'
    : isScanning
      ? lang === 'zh'
        ? '正在校验只读连接...'
        : 'Checking read-only connection...'
      : visualState === 'CONNECTED'
        ? lang === 'zh'
          ? '只读哨兵监测中 · 不下单不托管'
          : 'Read-Only Monitoring · No Orders'
        : lang === 'zh'
          ? '状态指示器 · 只提醒不下单'
          : 'Status Indicator · Alerts Only';

  if (compact) {
    return (
      <div className="m3-card rounded-[16px] px-4 py-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <IsometricVoxelHexOne size={28} alert={isAlert} />
          <span className="typo-body font-medium text-[#0F1319] truncate">{statusMessage || stateCaption}</span>
        </div>
        {onToggleCompact && (
          <button
            type="button"
            onClick={onToggleCompact}
            className="min-h-[44px] px-3 text-[12.5px] font-medium text-[#1A73E8] hover:bg-[#E8F0FE] rounded-full transition-colors cursor-pointer shrink-0"
          >
            {lang === 'zh' ? '展开' : 'Expand'}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="m3-card rounded-[20px] px-5 py-5 flex flex-col items-center text-center relative">
      {onToggleCompact && (
        <button
          type="button"
          onClick={onToggleCompact}
          className="absolute top-2 right-2 min-h-[44px] min-w-[44px] px-3 rounded-full text-[12.5px] text-[#6B7684] hover:text-[#0F1319] hover:bg-[#F8F9FA] transition-colors cursor-pointer"
        >
          {lang === 'zh' ? '收起' : 'Collapse'}
        </button>
      )}

      {/* Strictly explanatory status indicator — zero decorative particles, zero facial features */}
      <div className="relative w-32 h-28 flex items-center justify-center">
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
              stroke="#1A73E8"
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
      aria-label="KeepOne Status Indicator"
    >
      <polygon points="60,8 82,21 60,34 38,21" fill={alert ? '#F28B82' : '#34A853'} stroke="#FFFFFF" strokeWidth="1" />
      <polygon points="38,21 60,34 38,47 16,34" fill={alert ? '#EA4335' : '#FBBC05'} stroke="#FFFFFF" strokeWidth="1" />
      <polygon points="82,21 104,34 82,47 60,34" fill={alert ? '#D93025' : '#4285F4'} stroke="#FFFFFF" strokeWidth="1" />

      <polygon points="16,34 38,47 38,73 16,60" fill={alert ? '#D93025' : '#4285F4'} stroke="#FFFFFF" strokeWidth="1" />
      <polygon points="16,60 38,73 38,93 16,80" fill={alert ? '#B31412' : '#34A853'} stroke="#FFFFFF" strokeWidth="1" />

      <polygon points="104,34 104,60 82,73 82,47" fill={alert ? '#C5221F' : '#EA4335'} stroke="#FFFFFF" strokeWidth="1" />
      <polygon points="104,60 104,80 82,93 82,73" fill={alert ? '#A50E0E' : '#FBBC05'} stroke="#FFFFFF" strokeWidth="1" />

      <polygon points="38,73 60,86 60,112 38,99" fill={alert ? '#A50E0E' : '#EA4335'} stroke="#FFFFFF" strokeWidth="1" />
      <polygon points="82,73 82,99 60,112 60,86" fill={alert ? '#8C1D18' : '#34A853'} stroke="#FFFFFF" strokeWidth="1" />

      <polygon
        points="60,28 84,42 84,78 60,92 36,78 36,42"
        fill="#FFFFFF"
        stroke={alert ? '#D93025' : '#DADCE0'}
        strokeWidth="1.6"
      />

      <path d="M52 44L63 37V81H55V48L49 52L46 47L52 44Z" fill={alert ? '#D93025' : '#34A853'} />
      <path d="M63 37L68 40V84L63 81V37Z" fill={alert ? '#A50E0E' : '#4285F4'} />
    </svg>
  );
}
