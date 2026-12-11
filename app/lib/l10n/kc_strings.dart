import 'dart:ui' show Locale;

enum KcLang {
  zh('zh', '中文', 'CN'),
  en('en', 'English', 'EN'),
  ja('ja', '日本語', 'JP'),
  ko('ko', '한국어', 'KR'),
  vi('vi', 'Tiếng Việt', 'VN'),
  th('th', 'ไทย', 'TH'),
  es('es', 'Español', 'ES');

  const KcLang(this.code, this.nativeName, this.shortTag);

  final String code;
  final String nativeName;
  final String shortTag;

  Locale get locale => Locale(code);

  static KcLang fromCode(String? code) {
    for (final item in KcLang.values) {
      if (item.code == code) return item;
    }
    return KcLang.zh;
  }

  static KcLang fromSystemLocale(Locale? locale) {
    final code = locale?.languageCode.toLowerCase();
    for (final item in KcLang.values) {
      if (item.code == code) return item;
    }
    return KcLang.en;
  }
}

class KcStrings {
  const KcStrings._(this.lang);

  final KcLang lang;

  static KcStrings of(KcLang lang) => KcStrings._(lang);

  String _pick({
    required String zh,
    required String en,
    String? ja,
    String? ko,
    String? vi,
    String? th,
    String? es,
  }) {
    switch (lang) {
      case KcLang.zh:
        return zh;
      case KcLang.en:
        return en;
      case KcLang.ja:
        return ja ?? en;
      case KcLang.ko:
        return ko ?? en;
      case KcLang.vi:
        return vi ?? en;
      case KcLang.th:
        return th ?? en;
      case KcLang.es:
        return es ?? en;
    }
  }

  String get appName => _pick(
        zh: 'MT5 助理',
        en: 'MT5 Assistant',
        ja: 'MT5 アシスタント',
        ko: 'MT5 어시스턴트',
        vi: 'Trợ lý MT5',
        th: 'ผู้ช่วย MT5',
        es: 'Asistente MT5',
      );

  String get appTitleFull => _pick(
        zh: 'KeepOne · MT5 只读助理',
        en: 'KeepOne · MT5 Read-Only Assistant',
        ja: 'KeepOne · MT5 閲覧専用アシスタント',
        ko: 'KeepOne · MT5 읽기 전용 어시스턴트',
        vi: 'KeepOne · Trợ lý MT5 Chỉ Đọc',
        th: 'KeepOne · ผู้ช่วย MT5 แบบอ่านอย่างเดียว',
        es: 'KeepOne · Asistente MT5 Solo Lectura',
      );

  String get positioningDesc => _pick(
        zh: '只提醒、不下单、不托管资金。请使用 KeepOne (kc_sso) 登录查看账户风险。',
        en: 'Alerts only, no order placement, non-custodial. Sign in via KeepOne (kc_sso) to inspect your account risk.',
        ja: '通知専用・発注不可・資金預託なし。KeepOne (kc_sso) でログインしてリスク状態を確認できます。',
        ko: '알림 전용 · 주문 불가 · 자금 비보관. KeepOne (kc_sso)으로 로그인하여 위험 상태를 확인하세요.',
        vi: 'Chỉ cảnh báo, không đặt lệnh, không giữ tiền. Đăng nhập KeepOne (kc_sso) để xem rủi ro tài khoản.',
        th: 'แจ้งเตือนเท่านั้น ไม่ส่งคำสั่ง ไม่ถือครองเงิน เข้าสู่ระบบ KeepOne (kc_sso) เพื่อดูความเสี่ยง',
        es: 'Solo alertas, sin órdenes ni custodia. Inicia sesión con KeepOne (kc_sso) para revisar tu riesgo.',
      );

  String get ssoSignIn => _pick(
        zh: '使用 KeepOne 账号登录 (kc_sso)',
        en: 'Sign in with KeepOne (kc_sso)',
        ja: 'KeepOne アカウントでログイン (kc_sso)',
        ko: 'KeepOne 계정으로 로그인 (kc_sso)',
        vi: 'Đăng nhập bằng KeepOne (kc_sso)',
        th: 'เข้าสู่ระบบด้วย KeepOne (kc_sso)',
        es: 'Iniciar sesión con KeepOne (kc_sso)',
      );

  String get sessionHandoffBtn => _pick(
        zh: '输入一次性 kc_sso / 测试环境地址',
        en: 'Enter One-Time kc_sso / Server Base',
        ja: 'ワンタイム kc_sso / 接続先を入力',
        ko: '일회용 kc_sso / 서버 주소 입력',
        vi: 'Nhập kc_sso dùng một lần / Địa chỉ máy chủ',
        th: 'กรอก kc_sso แบบใช้ครั้งเดียว / URL เซิร์ฟเวอร์',
        es: 'Ingresar kc_sso único / URL de servidor',
      );

  String get sessionCookieLabel => _pick(
        zh: 'kc_sso 会话值（仅存本机加密区，退出即删）',
        en: 'kc_sso Cookie Value (Encrypted on device, cleared on logout)',
        ja: 'kc_sso 値（端末内に暗号化保存、ログアウトで削除）',
        ko: 'kc_sso 값 (기기에 암호화 저장, 로그아웃 시 삭제)',
        vi: 'Giá trị kc_sso (Mã hóa trên máy, xóa khi đăng xuất)',
        th: 'ค่า kc_sso (เข้ารหัสในเครื่อง ลบทันทีเมื่อออก)',
        es: 'Cookie kc_sso (Cifrada localmente, se borra al salir)',
      );

  String get serverBaseLabel => _pick(
        zh: '服务端基址 (API_BASE)',
        en: 'Server Base URL (API_BASE)',
        ja: 'サーバーベース URL',
        ko: '서버 기본 URL',
        vi: 'Địa chỉ máy chủ (API_BASE)',
        th: 'URL เซิร์ฟเวอร์ (API_BASE)',
        es: 'URL base del servidor',
      );

  String get verifyAndSignIn => _pick(
        zh: '校验会话并进入',
        en: 'Verify Session & Continue',
        ja: 'セッションを確認して進む',
        ko: '세션 확인 후 계속',
        vi: 'Xác minh phiên & Tiếp tục',
        th: 'ตรวจสอบเซสชันและเข้าใช้งาน',
        es: 'Verificar sesión y continuar',
      );

  String get signOut => _pick(
        zh: '退出登录',
        en: 'Sign out',
        ja: 'ログアウト',
        ko: '로그아웃',
        vi: 'Đăng xuất',
        th: 'ออกจากระบบ',
        es: 'Cerrar sesión',
      );

  String get followSystemLang => _pick(
        zh: '跟随系统语言',
        en: 'Follow System',
        ja: 'システムに従う',
        ko: '시스템 언어 따르기',
        vi: 'Theo ngôn ngữ hệ thống',
        th: 'ตามภาษาของระบบ',
        es: 'Seguir idioma del sistema',
      );

  String get connected => _pick(
        zh: '已连接',
        en: 'Connected',
        ja: '接続済み',
        ko: '연결됨',
        vi: 'Đã kết nối',
        th: 'เชื่อมต่อแล้ว',
        es: 'Conectado',
      );

  String get unbound => _pick(
        zh: '未绑定',
        en: 'Unbound',
        ja: '未連携',
        ko: '미연동',
        vi: 'Chưa liên kết',
        th: 'ยังไม่ผูกบัญชี',
        es: 'Sin vincular',
      );

  String get cachedSnapshot => _pick(
        zh: '快照·非实时',
        en: 'Snapshot · Not Live',
        ja: 'スナップショット',
        ko: '스냅샷 · 비실시간',
        vi: 'Bản lưu · Không trực tiếp',
        th: 'แคช · ไม่ใช่เรียลไทม์',
        es: 'Instantánea · No en vivo',
      );

  String get staleBannerPrefix => _pick(
        zh: '数据为上次缓存快照（非实时）',
        en: 'Showing last cached snapshot (not live)',
        ja: '前回のキャッシュを表示中（リアルタイムではありません）',
        ko: '이전 캐시 스냅샷 표시 중 (실시간 아님)',
        vi: 'Đang hiển thị bản lưu gần nhất (không trực tiếp)',
        th: 'กำลังแสดงข้อมูลแคชล่าสุด (ไม่ใช่เรียลไทม์)',
        es: 'Mostrando instantánea en caché (no en vivo)',
      );

  String get offlineBanner => _pick(
        zh: '网络暂时不可用，请点击重试',
        en: 'Network unavailable, tap retry',
        ja: 'ネットワークに接続できません。再試行してください',
        ko: '네트워크에 연결할 수 없습니다. 다시 시도하세요',
        vi: 'Mất kết nối mạng, nhấn thử lại',
        th: 'เครือข่ายไม่พร้อมใช้งาน กรุณาลองใหม่',
        es: 'Sin conexión de red, pulsa reintentar',
      );

  String get bindAccount => _pick(
        zh: '去绑定账号',
        en: 'Bind Account',
        ja: '口座を連携',
        ko: '계좌 연동하기',
        vi: 'Liên kết tài khoản',
        th: 'ผูกบัญชี MT5',
        es: 'Vincular cuenta',
      );

  String get noAccountBound => _pick(
        zh: '尚未绑定 MT5 只读账号',
        en: 'No MT5 Read-Only Account Bound',
        ja: 'MT5 閲覧専用口座が未連携です',
        ko: '연동된 MT5 읽기 전용 계좌가 없습니다',
        vi: 'Chưa liên kết tài khoản MT5 chỉ đọc',
        th: 'ยังไม่ได้ผูกบัญชี MT5 แบบอ่านอย่างเดียว',
        es: 'Sin cuenta MT5 de solo lectura',
      );

  String get bindSubtitle => _pick(
        zh: '仅需投资者只读密码，60 秒安全连接',
        en: 'Investor read-only password only, connects in 60s',
        ja: '閲覧専用パスワードのみで 60 秒接続',
        ko: '투자자 읽기 전용 비밀번호만으로 60초 연결',
        vi: 'Chỉ cần mật khẩu chỉ đọc, kết nối trong 60 giây',
        th: 'ใช้เฉพาะรหัสผ่าน Investor เชื่อมต่อใน 60 วินาที',
        es: 'Solo contraseña de inversor, listo en 60 s',
      );

  String get equityLabel => _pick(
        zh: '权益',
        en: 'Equity',
        ja: '有効証拠金',
        ko: '평가예탁금',
        vi: 'Vốn ròng',
        th: 'อิควิตี้',
        es: 'Equidad',
      );

  String get manageBinding => _pick(
        zh: '管理绑定',
        en: 'Manage',
        ja: '管理',
        ko: '관리',
        vi: 'Quản lý',
        th: 'จัดการ',
        es: 'Gestionar',
      );

  String get riskSentinel => _pick(
        zh: '风险哨兵',
        en: 'Risk Sentinel',
        ja: 'リスク監視',
        ko: '리스크 센티넬',
        vi: 'Cảnh báo Rủi ro',
        th: 'เฝ้าระวังความเสี่ยง',
        es: 'Centinela de Riesgo',
      );

  String get dailyReview => _pick(
        zh: 'AI 日志复盘',
        en: 'AI Daily Review',
        ja: 'AI 日次レビュー',
        ko: 'AI 일일 복기',
        vi: 'Nhật ký AI',
        th: 'สรุปผล AI รายวัน',
        es: 'Revisión IA Diaria',
      );

  String get demoBadge => _pick(
        zh: '演示',
        en: 'Demo',
        ja: 'デモ',
        ko: '데모',
        vi: 'Minh họa',
        th: 'ตัวอย่าง',
        es: 'Demo',
      );

  String get demoDataBadge => _pick(
        zh: '演示数据',
        en: 'Demo Data',
        ja: 'デモデータ',
        ko: '데모 데이터',
        vi: 'Dữ liệu minh họa',
        th: 'ข้อมูลตัวอย่าง',
        es: 'Datos Demo',
      );

  String bufferLeftFmt(String buf) => _pick(
        zh: '还剩 $buf 缓冲',
        en: '$buf buffer left',
        ja: '残りバッファ $buf',
        ko: '남은 버퍼 $buf',
        vi: 'Còn đệm $buf',
        th: 'เหลือบัฟเฟอร์ $buf',
        es: 'Margen $buf restante',
      );

  String safeBufferFmt(String limit) => _pick(
        zh: '安全 · 止损线缓冲 $limit',
        en: 'Safe · $limit buffer',
        ja: '安全 · 上限 $limit',
        ko: '안전 · 한도 $limit',
        vi: 'An toàn · Đệm $limit',
        th: 'ปลอดภัย · บัฟเฟอร์ $limit',
        es: 'Seguro · Límite $limit',
      );

  String pointsToRedline(String pts, String pnl) => _pick(
        zh: '距红线还剩 $pts 个点 · 浮盈亏 $pnl',
        en: '$pts pts to redline · Floating $pnl',
        ja: 'レッドラインまで $pts pt · 評価損益 $pnl',
        ko: '레드라인까지 ${pts}p · 평가손익 $pnl',
        vi: 'Cách ngưỡng đỏ $pts điểm · Thả nổi $pnl',
        th: 'ห่างเส้นแดง $pts จุด · กำไรขาดทุนลอยตัว $pnl',
        es: '$pts pts al límite · Flotante $pnl',
      );

  String get digestTitle => _pick(
        zh: '离线摘要：',
        en: 'Offline Digest: ',
        ja: 'オフライン概要：',
        ko: '오프라인 요약: ',
        vi: 'Tóm tắt ngoại tuyến: ',
        th: 'สรุปช่วงออฟไลน์: ',
        es: 'Resumen sin conexión: ',
      );

  String get askPlaceholder => _pick(
        zh: '问 Hermes 一句 / 上传 MT5 截图',
        en: 'Ask Hermes / Upload MT5 screenshot',
        ja: 'Hermes に質問 / MT5 スクショ',
        ko: 'Hermes에게 질문 / MT5 스크린샷',
        vi: 'Hỏi Hermes / Tải ảnh MT5',
        th: 'ถาม Hermes / อัปโหลดภาพ MT5',
        es: 'Pregunta a Hermes / Captura MT5',
      );

  // Bind screen
  String get readonlyTitle => _pick(
        zh: '只需「只读密码」，不能下单也不能出金',
        en: 'Read-Only Password Only — Cannot Trade or Withdraw',
        ja: '閲覧専用パスワードのみ使用（取引・出金不可）',
        ko: '읽기 전용 비밀번호만 입력 (주문 및 출금 불가)',
        vi: 'Chỉ cần Mật khẩu Chỉ Đọc — Không đặt lệnh hoặc rút tiền',
        th: 'ใช้เฉพาะรหัสผ่านอ่านอย่างเดียว — เทรดหรือถอนเงินไม่ได้',
        es: 'Solo contraseña de lectura — No puede operar ni retirar',
      );

  String get readonlySub => _pick(
        zh: '准备三项：券商服务器 + MT5 账号 + 投资者只读密码（60 秒内完成）。',
        en: 'Prepare 3 items: Broker server, MT5 login, and investor read-only password.',
        ja: 'ブローカーサーバー、MT5 口座番号、閲覧専用パスワードの 3 点で連携できます。',
        ko: '브로커 서버, MT5 로그인, 투자자 비밀번호 3가지만 준비하세요.',
        vi: 'Chuẩn bị 3 mục: Máy chủ sàn, Số MT5 và Mật khẩu chỉ đọc.',
        th: 'เตรียม 3 อย่าง: เซิร์ฟเวอร์โบรกเกอร์ เลขบัญชี MT5 และรหัสผ่าน Investor',
        es: 'Prepara 3 datos: Servidor, Login MT5 y contraseña de inversor.',
      );

  String get whatIsReadonly => _pick(
        zh: '什么是只读密码？在哪里找？',
        en: 'What is Investor Password & where to find it?',
        ja: '閲覧専用パスワードとは？確認方法',
        ko: '읽기 전용 비밀번호란? 어디에 있나요?',
        vi: 'Mật khẩu chỉ đọc là gì? Tìm ở đâu?',
        th: 'รหัสผ่านอ่านอย่างเดียวคืออะไร? หาได้ที่ไหน?',
        es: '¿Qué es la contraseña de inversor y dónde está?',
      );

  String get whereGuide => _pick(
        zh: '打开券商开户邮件或 MT5 客户端「设置 → 账户信息」，找到 Investor / Read-Only 只读密码；切勿输入可交易的 Master 主密码。',
        en: 'Check your broker welcome email or MT5 Settings -> Account Info for the Investor / Read-Only password. Never enter your Master trading password.',
        ja: '口座開設メールまたは MT5 口座情報で Investor / Read-Only パスワードを確認してください。マスターパスワードは絶対に入力しないでください。',
        ko: '가입 이메일 또는 MT5 계정 정보에서 Investor/Read-Only 비밀번호를 확인하세요. 마스터 비밀번호를 입력하지 마세요.',
        vi: 'Tìm mật khẩu Investor / Read-Only trong email mở tài khoản hoặc ứng dụng MT5. Không bao giờ nhập mật khẩu giao dịch chính.',
        th: 'ดูรหัส Investor / Read-Only ได้ในอีเมลเปิดบัญชีหรือ MT5 ห้ามกรอกรหัส Master ที่ใช้ส่งคำสั่งซื้อขาย',
        es: 'Busca la contraseña Investor / Read-Only en el correo de tu bróker o en MT5. Nunca uses la contraseña Master.',
      );

  String get brokerPresetsLabel => _pick(
        zh: '常用券商快捷选择',
        en: 'Quick Broker Presets',
        ja: '主要ブローカー選択',
        ko: '주요 브로커 빠른 선택',
        vi: 'Chọn nhanh sàn',
        th: 'เลือกโบรกเกอร์ด่วน',
        es: 'Brókers frecuentes',
      );

  String get serverLabel => _pick(
        zh: '交易服务器 (Server)',
        en: 'Broker Server',
        ja: '取引サーバー (Server)',
        ko: '거래 서버 (Server)',
        vi: 'Máy chủ giao dịch (Server)',
        th: 'เซิร์ฟเวอร์เทรด (Server)',
        es: 'Servidor (Server)',
      );

  String get loginLabel => _pick(
        zh: 'MT5 账号 (Login)',
        en: 'MT5 Account Login',
        ja: 'MT5 口座番号 (Login)',
        ko: 'MT5 계좌 번호 (Login)',
        vi: 'Số tài khoản MT5 (Login)',
        th: 'เลขบัญชี MT5 (Login)',
        es: 'Cuenta MT5 (Login)',
      );

  String get pwdLabel => _pick(
        zh: '只读（投资者）密码',
        en: 'Read-Only (Investor) Password',
        ja: '閲覧専用パスワード',
        ko: '읽기 전용 비밀번호',
        vi: 'Mật khẩu chỉ đọc (Investor)',
        th: 'รหัสผ่านอ่านอย่างเดียว (Investor)',
        es: 'Contraseña solo lectura (Inversor)',
      );

  String get step1Label => _pick(
        zh: '1. 填只读凭据',
        en: '1. Credentials',
        ja: '1. 入力',
        ko: '1. 입력',
        vi: '1. Nhập',
        th: '1. กรอก',
        es: '1. Datos',
      );

  String get step2Label => _pick(
        zh: '2. 测试联通',
        en: '2. Test Link',
        ja: '2. テスト',
        ko: '2. 테스트',
        vi: '2. Kiểm tra',
        th: '2. ทดสอบ',
        es: '2. Probar',
      );

  String get step3Label => _pick(
        zh: '3. 确认绑定',
        en: '3. Confirm',
        ja: '3. 確定',
        ko: '3. 확정',
        vi: '3. Xác nhận',
        th: '3. ยืนยัน',
        es: '3. Confirmar',
      );

  String get connectingText => _pick(
        zh: '正在连接上游服务器，通常 4–10 秒...',
        en: 'Connecting to broker server, usually 4–10s...',
        ja: 'サーバーに接続中（通常 4–10 秒）...',
        ko: '서버 연결 중 (보통 4–10초)...',
        vi: 'Đang kết nối máy chủ, thường mất 4–10 giây...',
        th: 'กำลังเชื่อมต่อเซิร์ฟเวอร์ ปกติ 4–10 วินาที...',
        es: 'Conectando al servidor, suele tardar 4–10 s...',
      );

  String get testLink => _pick(
        zh: '测试联通',
        en: 'Test Connection',
        ja: '接続テスト',
        ko: '연결 테스트',
        vi: 'Kiểm tra kết nối',
        th: 'ทดสอบการเชื่อมต่อ',
        es: 'Probar conexión',
      );

  String get confirmBind => _pick(
        zh: '确认绑定',
        en: 'Confirm Bind',
        ja: '連携を確定',
        ko: '연동 확정',
        vi: 'Xác nhận liên kết',
        th: 'ยืนยันการผูก',
        es: 'Confirmar vínculo',
      );

  String get unbindBtn => _pick(
        zh: '解绑账号',
        en: 'Unbind',
        ja: '連携解除',
        ko: '연동 해제',
        vi: 'Hủy liên kết',
        th: 'ยกเลิกการผูก',
        es: 'Desvincular',
      );

  String get unbindModalTitle => _pick(
        zh: '确认解绑当前 MT5 账号？',
        en: 'Unbind MT5 Account?',
        ja: 'MT5 口座の連携を解除しますか？',
        ko: 'MT5 계좌 연동을 해제할까요?',
        vi: 'Hủy liên kết tài khoản MT5?',
        th: 'ยืนยันการยกเลิกผูก MT5?',
        es: '¿Desvincular cuenta MT5?',
      );

  String get unbindModalBody => _pick(
        zh: '确认后将删除服务端与本机缓存，解绑后无法继续监控风险。',
        en: 'Saved read-only credentials will be deleted and risk monitoring will stop.',
        ja: '保存された閲覧専用資格情報が削除され、監視が停止します。',
        ko: '저장된 읽기 전용 정보가 삭제되며 위험 모니터링이 중단됩니다.',
        vi: 'Thông tin chỉ đọc sẽ bị xóa và giám sát rủi ro sẽ tạm dừng.',
        th: 'ข้อมูลเชื่อมต่อแบบอ่านอย่างเดียวจะถูกลบและหยุดเฝ้าระวังความเสี่ยง',
        es: 'Se eliminarán las credenciales guardadas y se detendrá la vigilancia.',
      );

  String get cancel => _pick(
        zh: '取消',
        en: 'Cancel',
        ja: 'キャンセル',
        ko: '취소',
        vi: 'Hủy',
        th: 'ยกเลิก',
        es: 'Cancelar',
      );

  String get confirm => _pick(
        zh: '确认',
        en: 'Confirm',
        ja: '確定',
        ko: '확인',
        vi: 'Xác nhận',
        th: 'ยืนยัน',
        es: 'Confirmar',
      );

  String get ocrLockTitle => _pick(
        zh: '真实截图自动填表（待接入）',
        en: 'Screenshot Auto-Fill (Coming Soon)',
        ja: 'スクショ自動入力（準備中）',
        ko: '스크린샷 자동 입력 (준비 중)',
        vi: 'Tự động điền từ ảnh chụp (Sắp ra mắt)',
        th: 'กรอกอัตโนมัติจากภาพ (เร็วๆ นี้)',
        es: 'Autocompletado por captura (Próximamente)',
      );

  String get ocrLockDesc => _pick(
        zh: '视觉 OCR 凭据解析通道尚未上线，请通过上方三步手动输入只读信息。',
        en: 'Live visual OCR binding is not yet enabled; please use the 3-step form above.',
        ja: 'OCR 解析チャネルは未開放です。上のフォームからご入力ください。',
        ko: 'OCR 인식 채널이 아직 열리지 않았습니다. 위 양식으로 직접 입력하세요.',
        vi: 'Kênh nhận diện ảnh chưa mở; vui lòng nhập qua biểu mẫu 3 bước ở trên.',
        th: 'ระบบอ่านภาพยังไม่เปิดใช้งาน กรุณากรอกข้อมูลในแบบฟอร์มด้านบน',
        es: 'El OCR en vivo aún no está activo; utiliza el formulario de arriba.',
      );

  // Risk Sentinel
  String get riskScoreLabel => _pick(
        zh: '风险分（服务端计算）',
        en: 'Risk Score (Server)',
        ja: 'リスクスコア（サーバー計算）',
        ko: '위험 점수 (서버 계산)',
        vi: 'Điểm rủi ro (Máy chủ)',
        th: 'คะแนนความเสี่ยง (เซิร์ฟเวอร์)',
        es: 'Puntuación (Servidor)',
      );

  String get safeBadge => _pick(
        zh: '状态安全',
        en: 'SAFE',
        ja: '安全',
        ko: '안전',
        vi: 'AN TOÀN',
        th: 'ปลอดภัย',
        es: 'SEGURO',
      );

  String get cautionBadge => _pick(
        zh: '接近警戒',
        en: 'CAUTION',
        ja: '注意',
        ko: '주의',
        vi: 'CHÚ Ý',
        th: 'เฝ้าระวัง',
        es: 'PRECAUCIÓN',
      );

  String get highRiskAckedBadge => _pick(
        zh: '高危（已确认知晓）',
        en: 'HIGH RISK (Acked)',
        ja: '高リスク（確認済み）',
        ko: '고위험 (확인됨)',
        vi: 'NGUY CƠ CAO (Đã biết)',
        th: 'เสี่ยงสูง (รับทราบแล้ว)',
        es: 'RIESGO ALTO (Confirmado)',
      );

  String get highRiskAlertBadge => _pick(
        zh: '红色高危警报',
        en: 'HIGH RISK ALERT',
        ja: 'レッド警告',
        ko: '적색 고위험 경고',
        vi: 'CẢNH BÁO ĐỎ',
        th: 'แจ้งเตือนระดับสีแดง',
        es: 'ALERTA ROJA DE RIESGO',
      );

  String get deskMode => _pick(
        zh: '桌边哨兵',
        en: 'Desk Mode',
        ja: 'デスクモード',
        ko: '데스크 모드',
        vi: 'Chế độ bàn',
        th: 'โหมดตั้งโต๊ะ',
        es: 'Modo Escritorio',
      );

  String get exitDesk => _pick(
        zh: '退出桌边模式',
        en: 'Exit Desk Mode',
        ja: '終了',
        ko: '종료',
        vi: 'Thoát',
        th: 'ออก',
        es: 'Salir',
      );

  String get redStep1 => _pick(
        zh: '1. 你当前浮亏',
        en: '1. Your Floating Loss',
        ja: '1. 現在の含み損',
        ko: '1. 현재 평가손실',
        vi: '1. Lỗ thả nổi hiện tại',
        th: '1. ขาดทุนลอยตัวปัจจุบัน',
        es: '1. Tu pérdida flotante',
      );

  String get redStep2 => _pick(
        zh: '2. 红线位置',
        en: '2. Redline Threshold',
        ja: '2. レッドライン位置',
        ko: '2. 레드라인 기준',
        vi: '2. Ngưỡng đỏ',
        th: '2. ตำแหน่งเส้นแดง',
        es: '2. Línea roja',
      );

  String get redStep3 => _pick(
        zh: '3. 下一步建议',
        en: '3. Next Step',
        ja: '3. 次のアクション',
        ko: '3. 다음 행동',
        vi: '3. Bước tiếp theo',
        th: '3. ขั้นตอนถัดไป',
        es: '3. Siguiente paso',
      );

  String get redNextAdvice => _pick(
        zh: '请打开你的 MT5 客户端自主决定减仓或止损，不要继续逆势加仓。',
        en: 'Open your MT5 app to manually review, trim, or close positions. Do not add to losers.',
        ja: 'ご自身の MT5 アプリで決済や縮小をご判断ください。ナンピンは控えてください。',
        ko: 'MT5 앱에서 직접 청산 또는 비중 축소를 결정하세요. 물타기는 삼가세요.',
        vi: 'Mở ứng dụng MT5 để tự quyết định giảm khối lượng hoặc cắt lỗ.',
        th: 'เปิดแอป MT5 เพื่อตัดสินใจลดสถานะหรือปิดออเดอร์ด้วยตนเอง อย่าถัวเพิ่ม',
        es: 'Abre tu app MT5 para decidir manualmente si reducir o cerrar posiciones.',
      );

  String get redAckNote => _pick(
        zh: '说明：点击下方按钮只会停止本页面闪烁与提醒，不会平仓或修改你的 MT5 账户。',
        en: 'Note: Clicking below only silences this alert and never closes or alters your MT5 positions.',
        ja: '説明：下のボタンはこの画面の警告を止めるのみで、MT5 のポジションは変更されません。',
        ko: '안내: 아래 버튼을 눌러도 이 페이지 경고만 중지되며 MT5 포지션은 변경되지 않습니다.',
        vi: 'Lưu ý: Nút dưới đây chỉ tắt cảnh báo trên trang này, không bao giờ đóng lệnh MT5.',
        th: 'หมายเหตุ: ปุ่มด้านล่างจะปิดเฉพาะแจ้งเตือนหน้านี้ ไม่ปิดออเดอร์ใน MT5',
        es: 'Nota: El botón solo silencia esta alerta y nunca cierra ni modifica tus órdenes MT5.',
      );

  String get redAckBtn => _pick(
        zh: '我已知晓风险（仅停止警报）',
        en: 'I Acknowledge Risk (Stop Alert Only)',
        ja: '確認しました（警告のみ停止）',
        ko: '확인했습니다 (알림만 중지)',
        vi: 'Tôi đã hiểu rủi ro (Chỉ tắt cảnh báo)',
        th: 'รับทราบความเสี่ยง (หยุดแจ้งเตือนเท่านั้น)',
        es: 'Asumo el riesgo (Solo silenciar alerta)',
      );

  String get redBackTitle => _pick(
        zh: '红色高危提醒尚未确认',
        en: 'High-Risk Alert Still Active',
        ja: '高リスク警告が未確認です',
        ko: '고위험 경고를 아직 확인하지 않았습니다',
        vi: 'Chưa xác nhận cảnh báo đỏ',
        th: 'ยังไม่ได้รับทราบการแจ้งเตือนสีแดง',
        es: 'Alerta de riesgo aún activa',
      );

  String get redBackBody => _pick(
        zh: '确认后只会停止本屏警报，绝不会平仓或修改你的 MT5 账户。直接返回仍保持高危提示。',
        en: 'Acknowledging only silences this alert and never closes or alters your MT5 account.',
        ja: '確認しても警告が止まるだけで MT5 取引には影響しません。',
        ko: '확인 시 화면 경고만 꺼지며 MT5 계좌에는 주문이 실행되지 않습니다.',
        vi: 'Xác nhận chỉ tắt âm báo màn hình và không bao giờ chạm tới lệnh MT5.',
        th: 'การรับทราบจะหยุดเฉพาะแจ้งเตือนหน้าจอ ไม่แตะต้องออเดอร์ MT5',
        es: 'Confirmar solo detiene la alerta en pantalla y nunca toca tu cuenta MT5.',
      );

  String get redBackStay => _pick(
        zh: '留在警报页',
        en: 'Stay on Alert',
        ja: '警告画面に留まる',
        ko: '경고 화면 유지',
        vi: 'Ở lại cảnh báo',
        th: 'อยู่หน้าแจ้งเตือนต่อ',
        es: 'Seguir en alerta',
      );

  String get redBackLeave => _pick(
        zh: '确认知晓并返回',
        en: 'Acknowledge & Back',
        ja: '確認して戻る',
        ko: '확인 후 돌아가기',
        vi: 'Xác nhận & Quay lại',
        th: 'รับทราบและกลับ',
        es: 'Confirmar y volver',
      );

  String get singleBufferLabel => _pick(
        zh: '单笔止损缓冲',
        en: 'Single-Trade Buffer',
        ja: '1回あたり損切り余裕',
        ko: '단일 거래 손절 버퍼',
        vi: 'Đệm cắt lỗ từng lệnh',
        th: 'บัฟเฟอร์ต่อไม้',
        es: 'Margen por operación',
      );

  String get drawdownLabel => _pick(
        zh: '账户回撤进度',
        en: 'Account Drawdown',
        ja: '口座ドローダウン',
        ko: '계좌 드로우다운',
        vi: 'Mức sụt giảm TK',
        th: 'ความคืบหน้า Drawdown',
        es: 'Drawdown de cuenta',
      );

  String get tpTargetLabel => _pick(
        zh: '动态止盈目标',
        en: 'Dynamic TP Target',
        ja: '動的利確目標',
        ko: '동적 익절 목표',
        vi: 'Mục tiêu chốt lời',
        th: 'เป้า TP แบบไดนามิก',
        es: 'Objetivo TP dinámico',
      );

  String get positionsTitle => _pick(
        zh: '逐笔持仓明细',
        en: 'Per-Ticket Positions',
        ja: '保有ポジション一覧',
        ko: '개별 보유 포지션',
        vi: 'Chi tiết từng lệnh mở',
        th: 'รายการออเดอร์ที่เปิดอยู่',
        es: 'Posiciones por ticket',
      );

  String get positionsFetchDetail => _pick(
        zh: '拉取逐笔明细',
        en: 'Fetch Live Tickets',
        ja: '明細を取得',
        ko: '세부 내역 불러오기',
        vi: 'Tải danh sách lệnh',
        th: 'ดึงรายการออเดอร์',
        es: 'Consultar detalle',
      );

  String positionsCooldown(int sec) => _pick(
        zh: '${sec}s 后可刷新明细',
        en: 'Cooldown ${sec}s',
        ja: '再取得まで $sec秒',
        ko: '$sec초 후 재조회',
        vi: 'Chờ ${sec}s để tải lại',
        th: 'รอ $sec วิเพื่อรีเฟรช',
        es: 'Espera ${sec}s',
      );

  String get positionsNullHint => _pick(
        zh: '缓存窗口内暂未拉取逐笔明细（不代表没有持仓，可点击上方按钮按 20 秒间隔刷新）。',
        en: 'Per-ticket details omitted in cache window (does not mean zero positions; tap above every 20s).',
        ja: 'キャッシュ期間中のため明細は省略されています（保有ゼロを意味しません）。',
        ko: '캐시 기간 중 세부 목록이 생략됩니다 (보유 없음이 아님).',
        vi: 'Chi tiết tạm ẩn trong khung đệm (không có nghĩa là không có lệnh).',
        th: 'ซ่อนรายละเอียดในช่วงแคช (ไม่ได้แปลว่าไม่มีออเดอร์)',
        es: 'Detalle omitido en caché (no significa cero posiciones).',
      );

  String get positionsEmpty => _pick(
        zh: '当前账户无未平仓订单',
        en: 'No open positions on this account',
        ja: '保有中のポジションはありません',
        ko: '현재 보유 중인 포지션이 없습니다',
        vi: 'Không có lệnh đang mở',
        th: 'ไม่มีออเดอร์ที่เปิดอยู่ในขณะนี้',
        es: 'Sin posiciones abiertas en esta cuenta',
      );

  String get pushLockTitle => _pick(
        zh: '手机强提醒推送（待开放）',
        en: 'Mobile Push Alerts (Locked)',
        ja: 'モバイルプッシュ通知（準備中）',
        ko: '모바일 강제 알림 (준비 중)',
        vi: 'Thông báo đẩy (Đang khóa)',
        th: 'แจ้งเตือนมือถือ (รอเปิดใช้งาน)',
        es: 'Notificaciones push (Bloqueado)',
      );

  String get pushLockDesc => _pick(
        zh: '测试环境未挂载推送通道（PUSH_ENABLED=false），触发红线请保持桌边哨兵开启。',
        en: 'Push channel disabled on this build (PUSH_ENABLED=false). Keep Desk Mode open for visual alerts.',
        ja: 'プッシュ通知は未接続です。卓上アラートにはデスクモードをご利用ください。',
        ko: '푸시 채널이 비활성 상태입니다. 데스크 모드를 켜두세요.',
        vi: 'Kênh đẩy chưa bật; hãy dùng Chế độ bàn để theo dõi liên tục.',
        th: 'ช่องแจ้งเตือนยังไม่เปิดใช้งาน แนะนำให้เปิดโหมดตั้งโต๊ะ',
        es: 'Push desactivado; usa el Modo Escritorio para alertas continuas.',
      );

  // Review
  String get reviewTakeaway => _pick(
        zh: '今日人话结论（演示数据）',
        en: 'Today’s Takeaway (Demo)',
        ja: '本日の要点（デモデータ）',
        ko: '오늘의 핵심 결론 (데모)',
        vi: 'Kết luận hôm nay (Minh họa)',
        th: 'สรุปสำคัญวันนี้ (ตัวอย่าง)',
        es: 'Conclusión de hoy (Demo)',
      );

  String get reviewFlagsHint => _pick(
        zh: '点开问题标签查看证据',
        en: 'Tap flag to inspect evidence',
        ja: 'タグをタップして根拠を確認',
        ko: '태그를 눌러 근거 확인',
        vi: 'Nhấn nhãn để xem bằng chứng',
        th: 'แตะป้ายเพื่อดูหลักฐาน',
        es: 'Toca una etiqueta para ver detalle',
      );

  String get reviewTpTrail => _pick(
        zh: '动态止盈轨迹：',
        en: 'Dynamic TP Trail: ',
        ja: '利確推移：',
        ko: '익절 궤적: ',
        vi: 'Vệt chốt lời: ',
        th: 'เส้นทาง TP: ',
        es: 'Seguimiento TP: ',
      );

  String get reviewInsufficientSpark => _pick(
        zh: '采样点不足（< 3 点），暂不绘曲线',
        en: 'Insufficient points (< 3), sparkline hidden',
        ja: 'データ点不足（3点未満）',
        ko: '데이터 포인트 부족 (3개 미만)',
        vi: 'Không đủ điểm dữ liệu (< 3)',
        th: 'จุดข้อมูลไม่เพียงพอ (< 3)',
        es: 'Puntos insuficientes (< 3)',
      );

  String get reviewTrades => _pick(
        zh: '笔数',
        en: 'Trades',
        ja: '取引数',
        ko: '거래 수',
        vi: 'Số lệnh',
        th: 'จำนวนไม้',
        es: 'Operaciones',
      );

  String get reviewNetPnl => _pick(
        zh: '净盈亏',
        en: 'Net PnL',
        ja: '純損益',
        ko: '순손익',
        vi: 'Lãi/Lỗ ròng',
        th: 'กำไรสุทธิ',
        es: 'PnL neto',
      );

  String get reviewMaxLoss => _pick(
        zh: '最大单笔',
        en: 'Max Single',
        ja: '最大損失',
        ko: '최대 단일 손실',
        vi: 'Lỗ đơn lớn nhất',
        th: 'ขาดทุนสูงสุด',
        es: 'Pérdida máx.',
      );

  String get reviewAvgHold => _pick(
        zh: '平均持仓',
        en: 'Avg Hold',
        ja: '平均保有',
        ko: '평균 보유',
        vi: 'Giữ TB',
        th: 'ถือเฉลี่ย',
        es: 'Duración prom.',
      );

  String get reviewTimelineLockTitle => _pick(
        zh: '逐笔成交复盘时间线（待开放）',
        en: 'Per-Trade Review Timeline (Locked)',
        ja: '取引別タイムライン（準備中）',
        ko: '개별 체결 복기 타임라인 (준비 중)',
        vi: 'Dòng thời gian từng lệnh (Khóa)',
        th: 'ไทม์ไลน์รายออเดอร์ (รอเปิดใช้งาน)',
        es: 'Línea temporal por operación (Bloqueado)',
      );

  String get reviewTimelineLockDesc => _pick(
        zh: '真实历史逐笔归因待后端历史库接入；上方指标明确标注演示。',
        en: 'Per-trade historical timeline awaits backend archive; summary above is labeled Demo.',
        ja: '履歴アーカイブ接続後に開放予定です。上のサマリーはデモ表示です。',
        ko: '실제 체결 아카이브 연동 대기 중입니다. 상단 요약은 데모입니다.',
        vi: 'Đang chờ kho lịch sử backend; tóm tắt phía trên là dữ liệu minh họa.',
        th: 'รอเชื่อมฐานข้อมูลประวัติ ข้อมูลด้านบนเป็นตัวอย่าง',
        es: 'A la espera del archivo histórico; el resumen superior es Demo.',
      );

  String get reviewEmpty => _pick(
        zh: '今日暂无已平仓交易记录，去看看风险哨兵吧。',
        en: 'No closed trades recorded today. Check Risk Sentinel.',
        ja: '本日の決済済み取引はありません。',
        ko: '오늘 청산된 거래 기록이 없습니다.',
        vi: 'Hôm nay chưa có lệnh đóng để tổng kết.',
        th: 'ยังไม่มีประวัติปิดออเดอร์วันนี้',
        es: 'No hay operaciones cerradas hoy.',
      );

  String get retry => _pick(
        zh: '重试',
        en: 'Retry',
        ja: '再試行',
        ko: '재시도',
        vi: 'Thử lại',
        th: 'ลองใหม่',
        es: 'Reintentar',
      );

  String errorFor(String? code) {
    switch (code) {
      case 'bad_credentials':
        return _pick(
          zh: '账号、服务器或只读密码不正确',
          en: 'Account, server, or read-only password is incorrect',
          ja: '口座番号・サーバーまたはパスワードが正しくありません',
          ko: '계좌 번호, 서버 또는 비밀번호가 올바르지 않습니다',
          vi: 'Tài khoản, máy chủ hoặc mật khẩu không đúng',
          th: 'เลขบัญชี เซิร์ฟเวอร์ หรือรหัสผ่านไม่ถูกต้อง',
          es: 'Cuenta, servidor o contraseña incorrectos',
        );
      case 'readonly_required':
        return _pick(
          zh: '请填「只读（投资者）密码」，不是交易密码',
          en: 'Please use the Read-Only (Investor) password, not the Master password',
          ja: '取引パスワードではなく「閲覧専用パスワード」を入力してください',
          ko: '마스터 비밀번호가 아닌 읽기 전용(투자자) 비밀번호를 입력하세요',
          vi: 'Vui lòng nhập Mật khẩu chỉ đọc (Investor), không phải mật khẩu chính',
          th: 'กรุณาใช้รหัสผ่าน Investor (อ่านอย่างเดียว) ไม่ใช่รหัส Master',
          es: 'Usa la contraseña de solo lectura (Inversor), no la Master',
        );
      case 'server_unreachable':
        return _pick(
          zh: '连不到这个服务器，检查服务器名',
          en: 'Cannot reach this server, please verify the server name',
          ja: 'サーバーに接続できません。サーバー名をご確認ください',
          ko: '서버에 연결할 수 없습니다. 서버 이름을 확인하세요',
          vi: 'Không thể kết nối máy chủ, kiểm tra lại tên máy chủ',
          th: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์นี้ได้ กรุณาตรวจสอบชื่อ',
          es: 'No se alcanza el servidor; verifica el nombre exacto',
        );
      case 'timeout':
        return _pick(
          zh: '连接超时，稍后再试',
          en: 'Connection timed out, please try again shortly',
          ja: '接続がタイムアウトしました。再度お試しください',
          ko: '연결 시간이 초과되었습니다. 다시 시도하세요',
          vi: 'Hết thời gian kết nối, vui lòng thử lại',
          th: 'การเชื่อมต่อหมดเวลา กรุณาลองใหม่',
          es: 'Tiempo de espera agotado; inténtalo de nuevo',
        );
      case 'rate_limited':
        return _pick(
          zh: '尝试太频繁，请 10 分钟后再试',
          en: 'Too many attempts, please retry in 10 minutes',
          ja: '試行回数が上限に達しました。10 分後にお試しください',
          ko: '시도가 너무 많습니다. 10분 후 다시 시도하세요',
          vi: 'Thử quá nhiều lần, vui lòng đợi 10 phút',
          th: 'ลองบ่อยเกินไป กรุณารอ 10 นาที',
          es: 'Demasiados intentos; reintenta en 10 minutos',
        );
      case 'account_disabled':
        return _pick(
          zh: '该账户已被停用，请联系经纪商',
          en: 'This account has been disabled; contact your broker',
          ja: 'この口座は無効化されています',
          ko: '이 계좌는 비활성화되었습니다',
          vi: 'Tài khoản này đã bị vô hiệu hóa',
          th: 'บัญชีนี้ถูกปิดใช้งานแล้ว',
          es: 'Esta cuenta ha sido deshabilitada',
        );
      case 'not_bound':
        return _pick(
          zh: '尚未绑定 MT5 账号',
          en: 'No MT5 account bound yet',
          ja: 'MT5 口座が連携されていません',
          ko: '연동된 MT5 계좌가 없습니다',
          vi: 'Chưa liên kết tài khoản MT5',
          th: 'ยังไม่ได้ผูกบัญชี MT5',
          es: 'Cuenta MT5 no vinculada',
        );
      case 'no_credentials':
        return _pick(
          zh: '凭据缺失，请重新绑定',
          en: 'Missing credentials, please rebind',
          ja: '資格情報が不足しています。再連携してください',
          ko: '자격 증명이 누락되었습니다. 다시 연동하세요',
          vi: 'Thiếu thông tin xác thực, vui lòng liên kết lại',
          th: 'ข้อมูลรับรองหาย กรุณาผูกบัญชีใหม่',
          es: 'Faltan credenciales; vuelve a vincular',
        );
      case 'unauthorized':
        return _pick(
          zh: '请先登录 KeepOne 会话',
          en: 'Please sign in first',
          ja: '先に KeepOne へログインしてください',
          ko: '먼저 로그인해 주세요',
          vi: 'Vui lòng đăng nhập trước',
          th: 'กรุณาเข้าสู่ระบบก่อน',
          es: 'Inicia sesión primero',
        );
      case 'bad_request':
        return _pick(
          zh: '请完整填写服务器、账号与只读密码',
          en: 'Please fill in server, login, and investor password',
          ja: 'サーバー、口座番号、パスワードをすべて入力してください',
          ko: '서버, 계좌 번호, 비밀번호를 모두 입력해 주세요',
          vi: 'Vui lòng điền đủ máy chủ, tài khoản và mật khẩu',
          th: 'กรุณากรอกเซิร์ฟเวอร์ เลขบัญชี และรหัสผ่านให้ครบ',
          es: 'Completa servidor, cuenta y contraseña de inversor',
        );
      case 'network_error':
      default:
        return offlineBanner;
    }
  }
}

String _currencySymbol(String currency) {
  switch (currency.toUpperCase()) {
    case 'EUR':
      return '€';
    case 'GBP':
      return '£';
    case 'JPY':
      return '¥';
    case 'USD':
      return r'$';
    default:
      return '${currency.toUpperCase()} ';
  }
}

String _formatThousands(double absValue, int decimals) {
  final fixed = absValue.toStringAsFixed(decimals);
  final dotIdx = fixed.indexOf('.');
  final intPart = dotIdx >= 0 ? fixed.substring(0, dotIdx) : fixed;
  final fracPart = dotIdx >= 0 ? fixed.substring(dotIdx) : '';
  final buf = StringBuffer();
  for (var i = 0; i < intPart.length; i++) {
    if (i > 0 && (intPart.length - i) % 3 == 0) {
      buf.write(',');
    }
    buf.write(intPart[i]);
  }
  buf.write(fracPart);
  return buf.toString();
}

/// Strictly uses Unicode U+2212 (−) for negative numbers and tabular comma grouping.
String formatCurrency(double value, {String currency = 'USD', int decimals = 2}) {
  final sym = _currencySymbol(currency);
  final formatted = _formatThousands(value.abs(), decimals);
  return value < 0 ? '\u2212$sym$formatted' : '$sym$formatted';
}

String formatSignedCurrency(double value, {String currency = 'USD', int decimals = 2}) {
  final sym = _currencySymbol(currency);
  final formatted = _formatThousands(value.abs(), decimals);
  return value < 0 ? '\u2212$sym$formatted' : '+$sym$formatted';
}
