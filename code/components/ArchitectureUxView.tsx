import {useState} from 'react';
import {AlertCircle, ArrowRight, CheckCircle2, FileText, GitBranch, Languages, Layers, ShieldCheck} from 'lucide-react';
import {getCopy, SUPPORTED_LANGS, type Lang} from '../i18n';

interface ArchitectureUxViewProps {
  lang: Lang;
}

type DocSection = 'ia' | 'scenarios' | 'matrix' | 'rationale' | 'copy';

const SCENARIOS = [
  {
    id: 'S1',
    titleZh: 'S1 · 第一次打开（未绑定）',
    titleEn: 'S1 · First Launch (Unbound)',
    thoughtZh: '“又要输密码？会不会偷偷动我账户？Server 填什么？”',
    thoughtEn: '“Is this asking for my trading password? Which server name do I use?”',
    answersZh: ['只收只读密码，绝不能下单出金', '只需券商+账号+只读密码 3 项', '填错具体红框锚定对应格'],
    answersEn: ['Read-only cannot trade/withdraw', 'Only 3 fields needed', 'Field-level error anchoring'],
    fixZh: '先放安全定心卡（折叠《在哪里找？》），再用「常用券商快捷标签」自动带出 Server，60 秒完成。',
    fixEn: 'Lead with read-only reassurance card + collapsible guide, then quick broker chips to auto-fill server.',
    rejectedZh: '放弃：一步抛 3 格空白表单（Server 拼写放弃率高）；真实 OCR 识图未接通仅保留演示与锁态。',
    rejectedEn: 'Rejected: 3 blank inputs upfront; live OCR-only path kept in demo/locked state.',
  },
  {
    id: 'S2',
    titleZh: 'S2 · 有持仓，浮亏扩大（−$62 / 线 −$80）',
    titleEn: 'S2 · Floating Loss Expanding (−$62 / −$80)',
    thoughtZh: '“我还剩多少缓冲？现在要打开 MT5 处理吗？”',
    thoughtEn: '“How much buffer is left? Do I need to act in MT5 right now?”',
    answersZh: ['还剩 $18 缓冲 / 距红线还剩 1.2 个点', '当前三色状态', '是否需要立刻动作'],
    answersEn: ['$18 buffer / 1.2 pts left', 'Current tri-color state', 'Whether action is needed'],
    fixZh: '首页风险哨兵卡用 26px 主显「还剩 $X 缓冲」而非 0–100 抽象分，分数下沉到详情仪表盘。',
    fixEn: 'Surface remaining buffer ($X) as the Home hero instead of abstract 0–100 score.',
    rejectedZh: '放弃：极简纯文字版（看不到几美金缓冲）；首页堆 3 条进度条版（首屏信息过载）。',
    rejectedEn: 'Rejected: ultra-minimal text-only card and 3-bar full density card on home.',
  },
  {
    id: 'S3',
    titleZh: 'S3 · 触发红色高危警报',
    titleEn: 'S3 · Red Alert Triggered',
    thoughtZh: '“多严重？红线在哪？点确认会不会帮我直接平仓？”',
    thoughtEn: '“How bad is it? Where is the redline? Will acknowledging close my trades?”',
    answersZh: ['1. 当前浮亏多少', '2. 红线具体在哪', '3. 下一步去 MT5 做什么 + 按钮不平仓声明'],
    answersEn: ['1. Floating loss', '2. Redline location', '3. Next step + non-trading confirmation note'],
    fixZh: '采用「克制三要素深红黑全屏」，按钮前写明仅停警报不改账户；点击左上返回强制弹窗拦截。',
    fixEn: 'Use restrained 3-item dark alert screen with explicit alert-only note and back-button intercept.',
    rejectedZh: '放弃：高频全屏红闪+多弹窗轰炸（会让爆仓敏感用户直接划走逃避）。',
    rejectedEn: 'Rejected: aggressive high-frequency flashing screen that causes panic avoidance.',
  },
  {
    id: 'S4',
    titleZh: 'S4 · 收盘后复盘',
    titleEn: 'S4 · Post-Market Daily Review',
    thoughtZh: '“今天到底错在哪一笔？结论从哪来的？”',
    thoughtEn: '“Which exact trade went wrong today and why?”',
    answersZh: ['一句话人话错因结论', '点开标签看具体几点的那笔证据', '明确区分演示与未开放明细'],
    answersEn: ['Plain-language takeaway first', 'Clickable flags with trade timestamp', 'Clear Demo vs Locked distinction'],
    fixZh: '重构为「人话结论 → 可展开情绪标签证据 → 止盈轨迹 → 4 KPI → 下半屏磨砂锁态时间线」。',
    fixEn: 'Order: Takeaway -> Clickable flag evidence -> TP trail -> 4 KPIs -> Locked timeline.',
    rejectedZh: '放弃：KPI 表格先行（先见亏损数字抓不到动作）；时间线先行（当前后端尚锁会首屏大面积锁定）。',
    rejectedEn: 'Rejected: KPI-first and timeline-first orderings.',
  },
  {
    id: 'S5',
    titleZh: 'S5 · 一周没打开',
    titleEn: 'S5 · Returning After 7 Days',
    thoughtZh: '“我没看盘这几天出大事了吗？现在账户还好吗？”',
    thoughtEn: '“Did I miss any redline alert this week? Is my account okay now?”',
    answersZh: ['7 天触发过几次红线', '期间最大浮亏时点', '此刻是否需要处理'],
    answersEn: ['Redline trigger count', 'Peak floating drawdown time', 'Whether action is needed now'],
    fixZh: '首页增加可收起的「离线期间摘要」横幅，一眼确认无需处理即可关闭，不用翻历史。',
    fixEn: 'Add dismissible Offline Digest banner at top of Home summarizing missed days in one line.',
    rejectedZh: '放弃：让用户自己翻 7 天日志列表（违背「只在有事时打开」的共同特征）。',
    rejectedEn: 'Rejected: forcing user to browse raw 7-day history logs.',
  },
];

const STATE_MATRIX = [
  {
    pageZh: '首页 Home',
    pageEn: 'Home',
    empty: '未绑定引导卡（一键去 3 步绑定）',
    loading: '1.2s 三块骨架微光（仅首屏）',
    data: '感官 Logo + 离线摘要 + 账户条 + 2 张核心卡（缓冲主显）',
    stale: '顶栏改「快照·非实时」；附琥珀提醒条',
    error: '页内重试卡（不白屏）',
    loggedOut: '真 kc_sso 登录入口（预览保留模拟入口）',
    locked: '复盘角标隔离，不阻塞首页',
    demo: '复盘卡角标「演示」+ 切换号标注演示',
  },
  {
    pageZh: '绑定页 Bind',
    pageEn: 'Bind',
    empty: '置顶只读定心卡 + 券商标签 + 空表',
    loading: '按钮禁用 + 「通常 4–10 秒…」',
    data: '已绑定信息卡 + RTT 与净值回显',
    stale: '提示重新测试联通确认凭证',
    error: '6 错误码 aria-describedby 锚定对应框',
    loggedOut: '回退 kc_sso 登录引导屏',
    locked: '底部「真实 OCR 自动填表」blur 6px 锁',
    demo: '「上传截图（演示）」与回显标演示',
  },
  {
    pageZh: '哨兵页 Sentinel',
    pageEn: 'Sentinel',
    empty: '未绑定引导卡 + 去绑定按钮',
    loading: '刷新旋转 + 仪表占位稳态',
    data: '320ms 三色仪表 + 3 刻度 + 真实逐笔持仓表 (?detail=1)',
    stale: '「非实时快照」横幅；positions:null 单列说明',
    error: '保留旧值 + 页内重试提示',
    loggedOut: '回退 kc_sso 登录引导屏',
    locked: '底部单卡锁：手机强提醒推送（逐笔已解锁）',
    demo: 'Mock 三色切换条标注「演示状态验证」',
  },
  {
    pageZh: '复盘页 Review',
    pageEn: 'Review',
    empty: '「今日暂无平仓记录，去看看哨兵」',
    loading: '内容区骨架微光条',
    data: '结论先行 + 可点标签证据 + 4 KPI',
    stale: '标注「最近一次复盘缓存」',
    error: '页内错误卡 + 一键重试',
    loggedOut: '回退 kc_sso 登录引导屏',
    locked: '下半屏「逐笔时间线」磨砂锁 + 置灰胶囊',
    demo: '标题、结论、证据全显「演示 / 演示数据」',
  },
];

const GLOSSARY = [
  {zh: '止损线', en: 'Single-Trade SL Limit', descZh: '单笔最大可承受亏损额度', descEn: 'Max loss threshold per trade'},
  {zh: '红线', en: 'Account Redline', descZh: '账户总回撤警戒线，触发进入高危提醒', descEn: 'Account drawdown alert boundary'},
  {zh: '缓冲', en: 'Remaining Buffer', descZh: '距止损线或红线还剩多少美元 / 几个点', descEn: 'Dollar or % headroom left before limits'},
  {zh: '情绪单', en: 'Emotional Trade', descZh: '浮亏扩大时加仓、扛单或撤止损的单子', descEn: 'Adding to losers or removing stop-loss'},
  {zh: '只读密码', en: 'Investor Password', descZh: '只能查看不能下单或出金的 MT5 密码', descEn: 'View-only password; cannot trade/withdraw'},
];

export function ArchitectureUxView({lang}: ArchitectureUxViewProps) {
  const [section, setSection] = useState<DocSection>('copy');

  return (
    <div className="space-y-5 animate-page-enter pb-8">
      <div>
        <h1 className="typo-page-title text-[var(--kc-ink)]">
          {lang === 'zh' ? 'Round 2 架构推演与 7 语文案体系' : 'Round 2 UX Architecture & 7-Language Copy'}
        </h1>
        <p className="typo-caption mt-1">
          {lang === 'zh'
            ? '覆盖 zh / en / ja / ko / vi / th / es 七语言（完整文档见 UX_ARCHITECTURE_AND_COPY.md）。'
            : 'Full 7-language copy coverage (zh/en/ja/ko/vi/th/es) and UX architecture.'}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          {id: 'ia' as DocSection, icon: GitBranch, zh: '1. IA 与跳转路径', en: '1. IA & Navigation'},
          {id: 'scenarios' as DocSection, icon: FileText, zh: '2. 五场景推演 (S1–S5)', en: '2. 5 Scenarios'},
          {id: 'matrix' as DocSection, icon: Layers, zh: '3. 四页八状态矩阵', en: '3. 8-State Matrix'},
          {id: 'rationale' as DocSection, icon: ShieldCheck, zh: '4. 逐屏改版理由', en: '4. Rationale'},
          {id: 'copy' as DocSection, icon: Languages, zh: '5. 术语与 7 语文案表', en: '5. 7-Lang Copy Table'},
        ].map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              aria-label={lang === 'zh' ? tab.zh : tab.en}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-full text-[13px] font-medium border transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--kc-primary)] border-[var(--kc-primary)] text-[var(--kc-ink-inverse)]'
                  : 'bg-[var(--kc-surface)] border-[var(--kc-line)] text-[var(--kc-ink-2)] hover:bg-[var(--kc-surface-2)]'
              }`}
            >
              <Icon className="w-4 h-4" strokeWidth={1.75} />
              <span>{lang === 'zh' ? tab.zh : tab.en}</span>
            </button>
          );
        })}
      </div>

      {section === 'ia' && (
        <div className="space-y-4">
          <div className="m3-card rounded-[var(--kc-r-xl)] p-5 space-y-3">
            <h2 className="typo-card-title text-[var(--kc-ink)]">
              {lang === 'zh' ? '信息架构（IA）树 · Hub-and-Spoke' : 'Information Architecture Tree'}
            </h2>
            <p className="typo-body text-[var(--kc-ink-2)]">
              {lang === 'zh'
                ? '1 首页 + 3 二级页，底部留给 Hermes 胶囊提问栏；画像 D 多账户切换置于首页账户条弹窗内。'
                : '1 Home + 3 secondary pages with Hermes capsule at bottom; Persona D switcher in account strip modal.'}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[13px] pt-1">
              <div className="rounded-[var(--kc-r-md)] border border-[var(--kc-line)] p-3.5 space-y-1">
                <div className="font-bold text-[var(--kc-ink)] flex items-center gap-1.5">
                  <ArrowRight className="w-4 h-4 text-[var(--kc-primary)]" strokeWidth={1.75} />
                  <span>{lang === 'zh' ? '推送直达' : 'Push Landing'}</span>
                </div>
                <p className="text-[var(--kc-ink-2)]">直达 Sentinel（含 ?detail=1 逐笔持仓）。</p>
              </div>
              <div className="rounded-[var(--kc-r-md)] border border-[var(--kc-line)] p-3.5 space-y-1">
                <div className="font-bold text-[var(--kc-ink)] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[var(--kc-ok)]" strokeWidth={1.75} />
                  <span>{lang === 'zh' ? '正常返回' : 'Normal Back'}</span>
                </div>
                <p className="text-[var(--kc-ink-2)]">左上角返回键直接回到 Home。</p>
              </div>
              <div className="rounded-[var(--kc-r-md)] border border-[var(--kc-crit)]/40 bg-[var(--kc-crit-bg)]/40 p-3.5 space-y-1">
                <div className="font-bold text-[var(--kc-crit)] flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" strokeWidth={1.75} />
                  <span>{lang === 'zh' ? '红色返回拦截' : 'Red Back-Guard'}</span>
                </div>
                <p className="text-[var(--kc-ink-2)]">未点「我已知晓」前按返回弹出防误退确认。</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {section === 'scenarios' && (
        <div className="space-y-3">
          {SCENARIOS.map((s) => (
            <div key={s.id} className="m3-card rounded-[var(--kc-r-xl)] p-5 space-y-2.5">
              <div className="typo-card-title text-[var(--kc-ink)]">{lang === 'zh' ? s.titleZh : s.titleEn}</div>
              <div className="text-[13px] text-[var(--kc-ink-3)]">{lang === 'zh' ? s.thoughtZh : s.thoughtEn}</div>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {(lang === 'zh' ? s.answersZh : s.answersEn).map((ans) => (
                  <span
                    key={ans}
                    className="px-2.5 py-1 rounded-full bg-[var(--kc-primary-soft)] text-[var(--kc-primary-ink)] text-[12px] font-medium"
                  >
                    {ans}
                  </span>
                ))}
              </div>
              <div className="text-[13px] text-[var(--kc-ink)] pt-1">
                <span className="font-bold text-[var(--kc-ok)]">{lang === 'zh' ? '采用改法：' : 'Solution: '}</span>
                {lang === 'zh' ? s.fixZh : s.fixEn}
              </div>
              <div className="text-[12.5px] text-[var(--kc-ink-3)]">
                <span className="font-semibold">{lang === 'zh' ? '放弃方案：' : 'Rejected: '}</span>
                {lang === 'zh' ? s.rejectedZh : s.rejectedEn}
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'matrix' && (
        <div className="m3-card rounded-[var(--kc-r-xl)] p-4 overflow-x-auto">
          <table className="w-full min-w-[820px] text-left border-collapse text-[12px]">
            <thead>
              <tr className="border-b border-[var(--kc-line)] text-[var(--kc-ink-3)]">
                <th className="py-2.5 pr-3 font-semibold">页面</th>
                <th className="py-2.5 pr-3 font-semibold">空 Empty</th>
                <th className="py-2.5 pr-3 font-semibold">加载 Loading</th>
                <th className="py-2.5 pr-3 font-semibold">有数 Data</th>
                <th className="py-2.5 pr-3 font-semibold">陈旧 Stale</th>
                <th className="py-2.5 pr-3 font-semibold">错误 Error</th>
                <th className="py-2.5 pr-3 font-semibold">未登录</th>
                <th className="py-2.5 pr-3 font-semibold">锁定 Locked</th>
                <th className="py-2.5 font-semibold">演示 Demo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--kc-line-soft)] text-[var(--kc-ink-2)]">
              {STATE_MATRIX.map((row) => (
                <tr key={row.pageEn} className="align-top">
                  <td className="py-3 pr-3 font-bold text-[var(--kc-ink)] whitespace-nowrap">
                    {lang === 'zh' ? row.pageZh : row.pageEn}
                  </td>
                  <td className="py-3 pr-3">{row.empty}</td>
                  <td className="py-3 pr-3">{row.loading}</td>
                  <td className="py-3 pr-3">{row.data}</td>
                  <td className="py-3 pr-3 text-[var(--kc-notice-ink)] font-medium">{row.stale}</td>
                  <td className="py-3 pr-3 text-[var(--kc-crit)]">{row.error}</td>
                  <td className="py-3 pr-3">{row.loggedOut}</td>
                  <td className="py-3 pr-3">{row.locked}</td>
                  <td className="py-3">{row.demo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'rationale' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {title: '1. 首页 Home', desc: '3 秒主显「还剩 $X 缓冲」、S5 离线摘要、多账户隔离弹窗与真 kc_sso 登录。'},
            {title: '2. 绑定页 Bind', desc: '定心卡前置、券商快捷带出 Server、6 错误码 aria-describedby 锚定输入框。'},
            {title: '3. 哨兵页 Sentinel', desc: '接入 GET /api/mt5/state?detail=1（20s 间隔）真实逐笔持仓列表，解除持仓锁态。'},
            {title: '4. 复盘页 Review', desc: '人话结论先行 → 可点标签证据 → 4 指标 → 磨砂锁态逐笔时间线。'},
          ].map((item) => (
            <div key={item.title} className="m3-card rounded-[var(--kc-r-xl)] p-5 space-y-2">
              <div className="typo-card-title text-[var(--kc-ink)]">{item.title}</div>
              <p className="typo-body text-[var(--kc-ink-2)]">{item.desc}</p>
            </div>
          ))}
        </div>
      )}

      {section === 'copy' && (
        <div className="space-y-4">
          <div className="m3-card rounded-[var(--kc-r-xl)] p-5 space-y-3">
            <h2 className="typo-card-title text-[var(--kc-ink)]">核心术语表（Glossary）</h2>
            <div className="divide-y divide-[var(--kc-line-soft)]">
              {GLOSSARY.map((g) => (
                <div key={g.en} className="py-2.5 flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
                  <div>
                    <span className="font-bold text-[var(--kc-ink)]">{g.zh}</span>
                    <span className="text-[var(--kc-ink-3)] ml-2">({g.en})</span>
                  </div>
                  <span className="text-[var(--kc-ink-2)]">{lang === 'zh' ? g.descZh : g.descEn}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="m3-card rounded-[var(--kc-r-xl)] p-5 space-y-3 overflow-x-auto">
            <h2 className="typo-card-title text-[var(--kc-ink)]">7 语对照文案实时矩阵 (zh / en / ja / ko / vi / th / es)</h2>
            <table className="w-full min-w-[920px] text-left border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-[var(--kc-line)] text-[var(--kc-ink-3)]">
                  <th className="py-2 pr-3 font-semibold">语言</th>
                  <th className="py-2 pr-3 font-semibold">只读定位</th>
                  <th className="py-2 pr-3 font-semibold">哨兵标题</th>
                  <th className="py-2 pr-3 font-semibold">红色停止按钮</th>
                  <th className="py-2 font-semibold">逐笔持仓标题</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--kc-line-soft)] text-[var(--kc-ink-2)]">
                {SUPPORTED_LANGS.map((l) => {
                  const c = getCopy(l.code);
                  return (
                    <tr key={l.code}>
                      <td className="py-2.5 pr-3 font-bold text-[var(--kc-ink)] whitespace-nowrap">
                        {l.code} · {l.label}
                      </td>
                      <td className="py-2.5 pr-3">{c.readonlyTitle}</td>
                      <td className="py-2.5 pr-3">{c.riskSentinel}</td>
                      <td className="py-2.5 pr-3">{c.redAckBtn}</td>
                      <td className="py-2.5">{c.positionsTitle}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
