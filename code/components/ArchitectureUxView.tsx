import {useState} from 'react';
import {AlertCircle, ArrowRight, CheckCircle2, FileText, GitBranch, Layers, Languages, ShieldCheck} from 'lucide-react';
import type {Lang} from '../mt5AndHermesClient';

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
    titleEn: 'S2 · Floating Loss Expanding (-$62 / -$80)',
    thoughtZh: '“我还剩多少缓冲？现在要打开 MT5 处理吗？”',
    thoughtEn: '“How much buffer is left? Do I need to act in MT5 right now?”',
    answersZh: ['还剩 $18 缓冲 / 距红线还剩 1.2 个点', '当前三色状态', '是否需要立刻动作'],
    answersEn: ['$18 buffer / 1.2 pts left', 'Current tri-color state', 'Whether action is needed'],
    fixZh: '首页风险哨兵卡用 28px 主显「还剩 $X 缓冲」而非 0–100 抽象分，分数下沉到详情仪表盘。',
    fixEn: 'Surface remaining buffer ($X) as the 28px home hero instead of abstract 0–100 score.',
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
    loggedOut: '感官 Logo + 只读声明 + 模拟登录',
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
    error: '6 错误码锚定对应框；429 倒计时',
    loggedOut: '回退登录引导屏',
    locked: '底部「真实 OCR 自动填表」blur 6px 锁',
    demo: '「上传截图（演示）」与回显标演示',
  },
  {
    pageZh: '哨兵页 Sentinel',
    pageEn: 'Sentinel',
    empty: '未绑定引导卡 + 去绑定按钮',
    loading: '刷新旋转 + 仪表占位稳态',
    data: '320ms 三色仪表 + 3 刻度 + 桌边模式',
    stale: '「非实时快照」横幅；positions:null 单列说明',
    error: '保留旧值 + 页内重试提示',
    loggedOut: '回退登录引导屏',
    locked: '底部双卡锁：逐笔持仓 / 手机强推',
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
    loggedOut: '回退登录引导屏',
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

const COPY_TABLE = [
  {loc: '核心边界', zh: '只提醒、不下单、不托管资金。', en: 'Alerts only, no order placement, non-custodial.'},
  {loc: '绑定定心卡', zh: '只需「只读密码」，不能下单也不能出金', en: 'Read-Only Password Only — Cannot Trade or Withdraw'},
  {loc: '首页哨兵主显', zh: '还剩 $X 缓冲 · 距红线还剩 Y 个点', en: '$X buffer left · Y pts to redline'},
  {loc: '红色按钮声明', zh: '点击后只会停止本页闪烁与声音提醒，不会平仓或修改你的 MT5 账户。', en: 'Silences this alert only; never closes or modifies MT5 positions.'},
  {loc: '陈旧状态提示', zh: '数据为上次缓存快照，非实时数值', en: 'Showing cached snapshot, not real-time'},
  {loc: 'positions:null', zh: '缓存窗口内暂未拉取逐笔明细，这不代表当前没有持仓。', en: 'Per-ticket positions omitted in cache (does not mean zero positions).'},
];

export function ArchitectureUxView({lang}: ArchitectureUxViewProps) {
  const [section, setSection] = useState<DocSection>('ia');

  return (
    <div className="space-y-5 animate-page-enter pb-8">
      <div>
        <h1 className="typo-page-title text-[#0F1319]">
          {lang === 'zh' ? 'Round 2 架构推演与文案体系' : 'Round 2 UX Architecture & Bilingual Copy'}
        </h1>
        <p className="typo-caption mt-1">
          {lang === 'zh'
            ? '依据 docs/architecture-ux-brief.md：3 秒读懂安不安全、还剩多少缓冲、下一步做什么（完整文档见 UX_ARCHITECTURE_AND_COPY.md）。'
            : 'Per docs/architecture-ux-brief.md: 3-second safety clarity, remaining buffer first, next action.'}
        </p>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          {id: 'ia' as DocSection, icon: GitBranch, zh: '1. IA 与跳转路径', en: '1. IA & Navigation'},
          {id: 'scenarios' as DocSection, icon: FileText, zh: '2. 五场景推演 (S1–S5)', en: '2. 5 Scenarios'},
          {id: 'matrix' as DocSection, icon: Layers, zh: '3. 四页八状态矩阵', en: '3. 8-State Matrix'},
          {id: 'rationale' as DocSection, icon: ShieldCheck, zh: '4. 逐屏改版理由', en: '4. Rationale'},
          {id: 'copy' as DocSection, icon: Languages, zh: '5. 术语与中英文案', en: '5. Glossary & Copy'},
        ].map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-full text-[13px] font-medium border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1A73E8] border-[#1A73E8] text-white'
                  : 'bg-white border-[#DADCE0] text-[#3B4452] hover:bg-[#F8F9FA]'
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
          <div className="m3-card rounded-[20px] p-5 space-y-3">
            <h2 className="typo-card-title text-[#0F1319]">
              {lang === 'zh' ? '信息架构（IA）树 · 无底部多 Tab 栏' : 'Information Architecture Tree (No Bottom Tabs)'}
            </h2>
            <p className="typo-body text-[#3B4452]">
              {lang === 'zh'
                ? '产品核心是一次专注 1 个账户，因此采用 Hub-and-Spoke（1 首页 + 3 二级页），底部仅留 Hermes 胶囊提问栏避免双底栏冲突；画像 D 的多账户放在首页账户条的「切换 / 管理」抽屉弹窗，确保主界面永远不混淆账号。'
                : 'Single-account focus uses Hub-and-Spoke (1 Home + 3 L2 screens) with Hermes capsule at bottom. Persona D multi-account switcher lives inside the Home account strip modal.'}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="rounded-[16px] bg-[#F8F9FA] border border-[#E9ECF0] p-4 space-y-2">
                <div className="text-[13px] font-bold text-[#1967D2]">L1 · Home（3 秒确认屏）</div>
                <ul className="text-[12.5px] text-[#3B4452] space-y-1">
                  <li>• 56px 顶栏（stale 时显示「快照·非实时」）</li>
                  <li>• 感官助理（仅解释性微动效，无粒子）</li>
                  <li>• S5 离线期间摘要条（可收起）</li>
                  <li>• 单行账户条 + Persona D 账号切换入口</li>
                  <li>• 仅 2 张卡：风险哨兵（缓冲主显）+ AI 复盘（演示标）</li>
                </ul>
              </div>
              <div className="rounded-[16px] bg-[#F8F9FA] border border-[#E9ECF0] p-4 space-y-2">
                <div className="text-[13px] font-bold text-[#0F1319]">L2 · 三个专项二级页</div>
                <ul className="text-[12.5px] text-[#3B4452] space-y-1">
                  <li>• 绑定页：定心卡前置 → 券商标签 → 3 步绑定 + 锁态 OCR</li>
                  <li>• 哨兵页：推送直达落点；未确认红警强制三要素全屏</li>
                  <li>• 复盘页：结论先行 → 可点标签证据 → 4 指标 → 锁态时间线</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="m3-card rounded-[20px] p-5 space-y-3">
            <h2 className="typo-card-title text-[#0F1319]">
              {lang === 'zh' ? '导航路径、推送落点与红色返回拦截' : 'Navigation Paths, Push Landing & Red Back-Guard'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[13px]">
              <div className="rounded-[14px] border border-[#DADCE0] p-3.5 space-y-1">
                <div className="font-bold text-[#0F1319] flex items-center gap-1.5">
                  <ArrowRight className="w-4 h-4 text-[#1A73E8]" strokeWidth={1.75} />
                  <span>{lang === 'zh' ? '推送点击落点' : 'Push Landing'}</span>
                </div>
                <p className="text-[#3B4452]">
                  {lang === 'zh' ? '直达 Sentinel 风险哨兵详情页，跳过首页减少 1 次点击。' : 'Lands directly on Risk Sentinel.'}
                </p>
              </div>
              <div className="rounded-[14px] border border-[#DADCE0] p-3.5 space-y-1">
                <div className="font-bold text-[#0F1319] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#188038]" strokeWidth={1.75} />
                  <span>{lang === 'zh' ? '绿/紫正常返回' : 'Normal Back'}</span>
                </div>
                <p className="text-[#3B4452]">
                  {lang === 'zh' ? '左上角返回键直接回到 Home 首页。' : 'Top-left back button returns cleanly to Home.'}
                </p>
              </div>
              <div className="rounded-[14px] border border-[#D93025]/40 bg-[#FCE8E6]/40 p-3.5 space-y-1">
                <div className="font-bold text-[#D93025] flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" strokeWidth={1.75} />
                  <span>{lang === 'zh' ? '红色未确认返回拦截' : 'Red Back-Intercept'}</span>
                </div>
                <p className="text-[#3B4452]">
                  {lang === 'zh'
                    ? '未点「我已知晓」前按返回不会悄悄退出，弹窗确认仅停止提醒不改账户。'
                    : 'Blocks silent exit until acknowledged; confirms alert-only effect.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {section === 'scenarios' && (
        <div className="space-y-3">
          {SCENARIOS.map((s) => (
            <div key={s.id} className="m3-card rounded-[20px] p-5 space-y-2.5">
              <div className="typo-card-title text-[#0F1319]">{lang === 'zh' ? s.titleZh : s.titleEn}</div>
              <div className="text-[13px] text-[#6B7684]">{lang === 'zh' ? s.thoughtZh : s.thoughtEn}</div>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {(lang === 'zh' ? s.answersZh : s.answersEn).map((ans) => (
                  <span key={ans} className="px-2.5 py-1 rounded-full bg-[#E8F0FE] text-[#1967D2] text-[12px] font-medium">
                    {ans}
                  </span>
                ))}
              </div>
              <div className="text-[13px] text-[#0F1319] pt-1">
                <span className="font-bold text-[#188038]">{lang === 'zh' ? '采用改法：' : 'Solution: '}</span>
                {lang === 'zh' ? s.fixZh : s.fixEn}
              </div>
              <div className="text-[12.5px] text-[#6B7684]">
                <span className="font-semibold">{lang === 'zh' ? '放弃的方案：' : 'Rejected: '}</span>
                {lang === 'zh' ? s.rejectedZh : s.rejectedEn}
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'matrix' && (
        <div className="m3-card rounded-[20px] p-4 overflow-x-auto">
          <table className="w-full min-w-[820px] text-left border-collapse text-[12px]">
            <thead>
              <tr className="border-b border-[#DADCE0] text-[#6B7684]">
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
            <tbody className="divide-y divide-[#E9ECF0] text-[#3B4452]">
              {STATE_MATRIX.map((row) => (
                <tr key={row.pageEn} className="align-top">
                  <td className="py-3 pr-3 font-bold text-[#0F1319] whitespace-nowrap">
                    {lang === 'zh' ? row.pageZh : row.pageEn}
                  </td>
                  <td className="py-3 pr-3">{row.empty}</td>
                  <td className="py-3 pr-3">{row.loading}</td>
                  <td className="py-3 pr-3">{row.data}</td>
                  <td className="py-3 pr-3 text-[#7A5B00] font-medium">{row.stale}</td>
                  <td className="py-3 pr-3 text-[#D93025]">{row.error}</td>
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
            {
              title: lang === 'zh' ? '1. 首页（Home）' : '1. Home',
              what: lang === 'zh' ? '哨兵卡把「剩余缓冲」放到 28px 主标题，加入 S5 离线摘要条与多账户切换入口。' : 'Made buffer left the 28px hero; added S5 digest & multi-account modal.',
              stuck: lang === 'zh' ? '原卡点：看到 0–100 分数与盈亏仍要心算离止损差多少；家人多账户容易混淆。' : 'Blocker: Users had to mentally calculate distance from floating PnL.',
            },
            {
              title: lang === 'zh' ? '2. 绑定页（Bind）' : '2. Binding Wizard',
              what: lang === 'zh' ? '只读定心卡置顶 + 折叠《在哪里找？》+ 4 个常用券商快捷标签自动带出 Server。' : 'Reassurance card first + collapsible guide + broker presets auto-filling server.',
              stuck: lang === 'zh' ? '原卡点：害怕交交易密码，且不懂填写 Broker Server 名称。' : 'Blocker: Fear of sharing trading password and mistyping server strings.',
            },
            {
              title: lang === 'zh' ? '3. 风险哨兵（Sentinel）' : '3. Risk Sentinel',
              what: lang === 'zh' ? '未确认红色进克制三要素全屏并拦截返回；stale 禁显「实时」；positions:null 给出明确释义。' : '3-item alert view with back-guard, stale label rules, and null positions explanation.',
              stuck: lang === 'zh' ? '原卡点：高危时页面信息太杂，且担心点确认按钮会自动平仓。' : 'Blocker: Panic over whether acknowledging would close live trades.',
            },
            {
              title: lang === 'zh' ? '4. AI 复盘（Review）' : '4. Daily Review',
              what: lang === 'zh' ? '人话结论置顶，情绪单标签可点开具体笔数/时间证据，4 项 KPI 移至下文，逐笔时间线锁态。' : 'Takeaway first, clickable flag evidence, 4 KPIs below, locked timeline.',
              stuck: lang === 'zh' ? '原卡点：先看 4 个数字只感沮丧，不知具体改哪一步。' : 'Blocker: Raw KPIs without causal explanation gave no actionable insight.',
            },
          ].map((item) => (
            <div key={item.title} className="m3-card rounded-[20px] p-5 space-y-2">
              <div className="typo-card-title text-[#0F1319]">{item.title}</div>
              <p className="typo-body text-[#0F1319]">{item.what}</p>
              <p className="typo-caption">{item.stuck}</p>
            </div>
          ))}
        </div>
      )}

      {section === 'copy' && (
        <div className="space-y-4">
          <div className="m3-card rounded-[20px] p-5 space-y-3">
            <h2 className="typo-card-title text-[#0F1319]">{lang === 'zh' ? '核心术语表（Glossary）' : 'Glossary'}</h2>
            <div className="divide-y divide-[#E9ECF0]">
              {GLOSSARY.map((g) => (
                <div key={g.en} className="py-2.5 flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
                  <div>
                    <span className="font-bold text-[#0F1319]">{g.zh}</span>
                    <span className="text-[#6B7684] ml-2">({g.en})</span>
                  </div>
                  <span className="text-[#3B4452]">{lang === 'zh' ? g.descZh : g.descEn}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="m3-card rounded-[20px] p-5 space-y-3 overflow-x-auto">
            <h2 className="typo-card-title text-[#0F1319]">
              {lang === 'zh' ? '中英双语文案表（第二人称 · 说人话）' : 'Bilingual Copy Table'}
            </h2>
            <table className="w-full min-w-[600px] text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#DADCE0] text-[#6B7684]">
                  <th className="py-2 pr-3 font-semibold">位置</th>
                  <th className="py-2 pr-3 font-semibold">中文（ZH）</th>
                  <th className="py-2 font-semibold">英文（EN）</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9ECF0] text-[#3B4452]">
                {COPY_TABLE.map((c) => (
                  <tr key={c.loc}>
                    <td className="py-2.5 pr-3 font-semibold text-[#0F1319] whitespace-nowrap">{c.loc}</td>
                    <td className="py-2.5 pr-3">{c.zh}</td>
                    <td className="py-2.5">{c.en}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
