import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../models/mt5_models.dart';
import '../state/app_controller.dart';
import '../theme/kc_tokens.dart';
import '../widgets/locked_module_card.dart';

class BindScreen extends StatefulWidget {
  const BindScreen({super.key});

  @override
  State<BindScreen> createState() => _BindScreenState();
}

class _BindScreenState extends State<BindScreen> {
  static const List<String> _presets = [
    'FTMO-Demo',
    'ICMarketsSC-Demo',
    'Exness-MT5Trial',
    'Pepperstone-Demo',
  ];

  final TextEditingController _serverCtrl = TextEditingController();
  final TextEditingController _loginCtrl = TextEditingController();
  final TextEditingController _pwdCtrl = TextEditingController();

  final FocusNode _serverFocus = FocusNode();
  final FocusNode _loginFocus = FocusNode();
  final FocusNode _pwdFocus = FocusNode();

  bool _obscurePwd = true;
  bool _guideExpanded = false;
  bool _testing = false;
  bool _binding = false;
  bool _unbinding = false;

  Mt5TestResponse? _testResult;
  String? _errorCode;
  int _rateLimitSec = 0;
  Timer? _rateLimitTimer;

  @override
  void dispose() {
    _rateLimitTimer?.cancel();
    _serverCtrl.dispose();
    _loginCtrl.dispose();
    _pwdCtrl.dispose();
    _serverFocus.dispose();
    _loginFocus.dispose();
    _pwdFocus.dispose();
    super.dispose();
  }

  void _startRateLimitCountdown(int seconds) {
    _rateLimitTimer?.cancel();
    _rateLimitSec = seconds;
    _rateLimitTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      if (_rateLimitSec <= 1) {
        setState(() {
          _rateLimitSec = 0;
        });
        timer.cancel();
      } else {
        setState(() {
          _rateLimitSec -= 1;
        });
      }
    });
  }

  void _applyErrorSideEffects(String code) {
    if (code == 'server_unreachable') {
      _serverFocus.requestFocus();
    } else if (code == 'readonly_required') {
      _guideExpanded = true;
      _pwdFocus.requestFocus();
    } else if (code == 'bad_credentials') {
      _loginFocus.requestFocus();
    }
  }

  Future<void> _runTestLink() async {
    if (_testing || _binding || _rateLimitSec > 0) return;
    final ctrl = AppScope.of(context);
    final server = _serverCtrl.text.trim();
    final login = _loginCtrl.text.trim();
    final pwd = _pwdCtrl.text.trim();

    if (server.isEmpty || login.isEmpty || pwd.isEmpty) {
      setState(() {
        _errorCode = 'bad_request';
      });
      if (server.isEmpty) {
        _serverFocus.requestFocus();
      } else if (login.isEmpty) {
        _loginFocus.requestFocus();
      } else {
        _pwdFocus.requestFocus();
      }
      return;
    }

    setState(() {
      _testing = true;
      _errorCode = null;
      _testResult = null;
    });

    final res = await ctrl.apiClient.testConnection(
      login: login,
      server: server,
      investorPassword: pwd,
    );
    if (!mounted) return;

    setState(() {
      _testing = false;
      if (res.isSuccess && res.data != null) {
        _testResult = res.data;
        HapticFeedback.lightImpact();
      } else {
        _errorCode = res.errorCode ?? 'server_unreachable';
        if (_errorCode == 'rate_limited') {
          _startRateLimitCountdown(res.retryAfterSec ?? 600);
        }
        _applyErrorSideEffects(_errorCode!);
      }
    });
  }

  Future<void> _runConfirmBind() async {
    if (_testing || _binding || _rateLimitSec > 0) return;
    final ctrl = AppScope.of(context);
    final server = _serverCtrl.text.trim();
    final login = _loginCtrl.text.trim();
    final pwd = _pwdCtrl.text.trim();

    if (server.isEmpty || login.isEmpty || pwd.isEmpty) {
      setState(() {
        _errorCode = 'bad_request';
      });
      return;
    }

    setState(() {
      _binding = true;
      _errorCode = null;
    });

    final res = await ctrl.apiClient.bindAccount(
      login: login,
      server: server,
      investorPassword: pwd,
    );
    if (!mounted) return;

    setState(() {
      _binding = false;
    });

    if (res.isSuccess && res.data?.binding != null) {
      HapticFeedback.mediumImpact();
      _pwdCtrl.clear();
      ctrl.onBoundSuccess(res.data!.binding!);
    } else {
      setState(() {
        _errorCode = res.errorCode ?? 'server_unreachable';
        if (_errorCode == 'rate_limited') {
          _startRateLimitCountdown(res.retryAfterSec ?? 600);
        }
        _applyErrorSideEffects(_errorCode!);
      });
    }
  }

  Future<void> _confirmUnbind(AppController ctrl) async {
    final s = ctrl.strings;
    final t = context.kc;
    final accepted = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(s.unbindModalTitle),
        content: Text(s.unbindModalBody),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: Text(s.cancel),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: t.crit),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: Text(s.confirm),
          ),
        ],
      ),
    );
    if (accepted != true || !mounted) return;
    setState(() {
      _unbinding = true;
    });
    await ctrl.unbindCurrentAccount();
    if (!mounted) return;
    setState(() {
      _unbinding = false;
      _testResult = null;
      _errorCode = null;
    });
  }

  int _currentStep(Mt5Binding? existing) {
    if (existing != null) return 3;
    if (_testResult?.ok == true) return 2;
    return 1;
  }

  @override
  Widget build(BuildContext context) {
    final ctrl = AppScope.of(context);
    final t = context.kc;
    final s = ctrl.strings;
    final existing = ctrl.effectiveBinding;

    if (ctrl.qaState == QaPageState.locked) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: [
          LockedModuleCard(
            title: s.ocrLockTitle,
            description: s.ocrLockDesc,
            badgeText: 'vision',
          ),
        ],
      );
    }

    final step = _currentStep(existing);
    final highlightServer =
        _errorCode == 'server_unreachable' || _errorCode == 'bad_credentials';
    final highlightLogin = _errorCode == 'bad_credentials';
    final highlightPwd =
        _errorCode == 'readonly_required' || _errorCode == 'bad_credentials';

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        if (existing != null) ...[
          Card(
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(Icons.verified_user_outlined, color: t.ok),
                      const SizedBox(width: 8),
                      Expanded(child: Text(s.connected, style: t.cardTitle)),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: t.okBg,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          existing.permission.toUpperCase(),
                          style: t.caption.copyWith(
                            color: t.ok,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(
                    '${s.loginLabel}: ${existing.login}',
                    style: t.tabularBody.copyWith(color: t.ink),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    '${s.serverLabel}: ${existing.server}',
                    style: t.body,
                  ),
                  if (existing.boundAt.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(existing.boundAt, style: t.caption),
                  ],
                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton(
                      onPressed: _unbinding ? null : () => _confirmUnbind(ctrl),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: t.crit,
                        side: BorderSide(color: t.crit),
                      ),
                      child: _unbinding
                          ? SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: t.crit,
                              ),
                            )
                          : Text(s.unbindBtn),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
        ],
        Card(
          color: t.primarySoft,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(KcRadii.lg),
            side: BorderSide(color: t.lineSoft),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Icon(Icons.shield_outlined, color: t.primaryInk, size: 20),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        s.readonlyTitle,
                        style: t.cardTitle.copyWith(color: t.primaryInk),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(s.readonlySub, style: t.body.copyWith(color: t.ink)),
                const SizedBox(height: 8),
                InkWell(
                  onTap: () {
                    setState(() {
                      _guideExpanded = !_guideExpanded;
                    });
                  },
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Flexible(
                        child: Text(
                          s.whatIsReadonly,
                          style: t.caption.copyWith(
                            color: t.primaryInk,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      const SizedBox(width: 4),
                      Icon(
                        _guideExpanded ? Icons.expand_less : Icons.expand_more,
                        size: 18,
                        color: t.primaryInk,
                      ),
                    ],
                  ),
                ),
                if (_guideExpanded) ...[
                  const SizedBox(height: 8),
                  Text(s.whereGuide, style: t.caption.copyWith(color: t.ink2)),
                ],
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        Row(
          children: [
            _StepChip(label: s.step1Label, active: step >= 1),
            const SizedBox(width: 6),
            _StepChip(label: s.step2Label, active: step >= 2),
            const SizedBox(width: 6),
            _StepChip(label: s.step3Label, active: step >= 3),
          ],
        ),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(s.brokerPresetsLabel, style: t.caption),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final preset in _presets)
                      ActionChip(
                        label: Text(preset),
                        onPressed: () {
                          HapticFeedback.selectionClick();
                          setState(() {
                            _serverCtrl.text = preset;
                            if (_errorCode == 'server_unreachable') {
                              _errorCode = null;
                            }
                          });
                        },
                      ),
                  ],
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: _serverCtrl,
                  focusNode: _serverFocus,
                  textInputAction: TextInputAction.next,
                  decoration: InputDecoration(
                    labelText: s.serverLabel,
                    errorText: highlightServer ? s.errorFor(_errorCode) : null,
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _loginCtrl,
                  focusNode: _loginFocus,
                  keyboardType: TextInputType.number,
                  textInputAction: TextInputAction.next,
                  decoration: InputDecoration(
                    labelText: s.loginLabel,
                    errorText: highlightLogin && !highlightServer
                        ? s.errorFor(_errorCode)
                        : null,
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _pwdCtrl,
                  focusNode: _pwdFocus,
                  obscureText: _obscurePwd,
                  textInputAction: TextInputAction.done,
                  decoration: InputDecoration(
                    labelText: s.pwdLabel,
                    errorText: highlightPwd ? s.errorFor(_errorCode) : null,
                    suffixIcon: IconButton(
                      onPressed: () {
                        setState(() {
                          _obscurePwd = !_obscurePwd;
                        });
                      },
                      icon: Icon(
                        _obscurePwd
                            ? Icons.visibility_outlined
                            : Icons.visibility_off_outlined,
                      ),
                    ),
                  ),
                ),
                if (_errorCode != null &&
                    !highlightServer &&
                    !highlightLogin &&
                    !highlightPwd) ...[
                  const SizedBox(height: 12),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: t.critBg,
                      borderRadius: BorderRadius.circular(KcRadii.md),
                    ),
                    child: Text(
                      _rateLimitSec > 0
                          ? '${s.errorFor(_errorCode)} (${_rateLimitSec}s)'
                          : s.errorFor(_errorCode),
                      style: t.body.copyWith(color: t.critPress),
                    ),
                  ),
                ],
                if (_testing) ...[
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      const SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                      const SizedBox(width: 10),
                      Expanded(child: Text(s.connectingText, style: t.caption)),
                    ],
                  ),
                ],
                if (_testResult?.ok == true) ...[
                  const SizedBox(height: 12),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: t.okBg,
                      borderRadius: BorderRadius.circular(KcRadii.md),
                    ),
                    child: Text(
                      '${s.connected} · RTT ${_testResult!.rttMs ?? 0}ms · ${_testResult!.account?.currency ?? 'USD'} ${_testResult!.account?.equity.toStringAsFixed(2) ?? '0.00'}',
                      style: t.tabularBody.copyWith(
                        color: t.ok,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ],
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed:
                            (_testing || _binding || _rateLimitSec > 0)
                                ? null
                                : _runTestLink,
                        child: Text(s.testLink),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: FilledButton(
                        onPressed:
                            (_testing || _binding || _rateLimitSec > 0)
                                ? null
                                : _runConfirmBind,
                        child: _binding
                            ? SizedBox(
                                width: 18,
                                height: 18,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: t.inkInverse,
                                ),
                              )
                            : Text(s.confirmBind),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        LockedModuleCard(
          title: s.ocrLockTitle,
          description: s.ocrLockDesc,
          badgeText: 'vision',
        ),
      ],
    );
  }
}

class _StepChip extends StatelessWidget {
  const _StepChip({required this.label, required this.active});

  final String label;
  final bool active;

  @override
  Widget build(BuildContext context) {
    final t = context.kc;
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
        decoration: BoxDecoration(
          color: active ? t.primarySoft : t.surface2,
          borderRadius: BorderRadius.circular(KcRadii.sm),
          border: Border.all(color: active ? t.primary : t.line),
        ),
        child: Text(
          label,
          textAlign: TextAlign.center,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: t.caption.copyWith(
            color: active ? t.primaryInk : t.ink3,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
    );
  }
}
