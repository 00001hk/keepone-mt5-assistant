import 'package:flutter/material.dart';
import '../l10n/kc_strings.dart';
import '../models/mt5_models.dart';
import '../state/app_controller.dart';
import '../theme/kc_tokens.dart';
import '../widgets/sensory_logo.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final TextEditingController _cookieCtrl = TextEditingController();
  final TextEditingController _baseUrlCtrl = TextEditingController();

  bool _showManualHandoff = false;
  bool _busy = false;
  String? _errorMessage;
  bool _initializedBase = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_initializedBase) {
      _baseUrlCtrl.text = AppScope.of(context).apiClient.baseUrl;
      _initializedBase = true;
    }
  }

  @override
  void dispose() {
    _cookieCtrl.dispose();
    _baseUrlCtrl.dispose();
    super.dispose();
  }

  Future<void> _handleWebSignIn() async {
    if (_busy) return;
    final ctrl = AppScope.of(context);
    final customBase = _baseUrlCtrl.text.trim();
    if (customBase.isNotEmpty && customBase != ctrl.apiClient.baseUrl) {
      await ctrl.updateApiBase(customBase);
    }
    setState(() {
      _busy = true;
      _errorMessage = null;
    });
    final ok = await ctrl.signInWithWebView();
    if (!mounted) return;
    setState(() {
      _busy = false;
      if (!ok) {
        _errorMessage = ctrl.strings.errorFor(ctrl.effectiveErrorCode ?? 'unauthorized');
      }
    });
  }

  Future<void> _handleManualVerify() async {
    if (_busy) return;
    final ctrl = AppScope.of(context);
    final s = ctrl.strings;
    final token = _cookieCtrl.text.trim();
    if (token.isEmpty) {
      setState(() {
        _errorMessage = s.errorFor('unauthorized');
      });
      return;
    }
    setState(() {
      _busy = true;
      _errorMessage = null;
    });
    final ok = await ctrl.verifyAndApplyKcSso(
      token,
      customBaseUrl: _baseUrlCtrl.text.trim(),
    );
    if (!mounted) return;
    setState(() {
      _busy = false;
      if (!ok) {
        _errorMessage = s.errorFor(ctrl.effectiveErrorCode ?? 'unauthorized');
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final ctrl = AppScope.of(context);
    final t = context.kc;
    final s = ctrl.strings;

    return Scaffold(
      backgroundColor: t.bg,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 460),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  Align(
                    alignment: Alignment.centerRight,
                    child: DropdownButtonHideUnderline(
                      child: DropdownButton<KcLang?>(
                        value: ctrl.manualLang,
                        hint: Text(s.followSystemLang, style: t.caption),
                        items: [
                          DropdownMenuItem<KcLang?>(
                            value: null,
                            child: Text(s.followSystemLang, style: t.body),
                          ),
                          for (final lang in KcLang.values)
                            DropdownMenuItem<KcLang?>(
                              value: lang,
                              child: Text(lang.nativeName, style: t.body),
                            ),
                        ],
                        onChanged: (lang) => ctrl.setLanguage(lang),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  SensoryLogoMark(
                    visualState: _busy
                        ? AssistantVisualState.scanning
                        : AssistantVisualState.idle,
                    size: 80,
                    reducedMotion: ctrl.reducedMotionOverride,
                  ),
                  const SizedBox(height: 20),
                  Text(
                    s.appTitleFull,
                    style: t.heroTitle,
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 10),
                  Text(
                    s.positioningDesc,
                    style: t.body,
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 28),
                  if (_errorMessage != null) ...[
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: t.critBg,
                        borderRadius: BorderRadius.circular(KcRadii.md),
                        border: Border.all(color: t.crit),
                      ),
                      child: Text(
                        _errorMessage!,
                        style: t.body.copyWith(color: t.critPress),
                      ),
                    ),
                    const SizedBox(height: 16),
                  ],
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      onPressed: _busy ? null : _handleWebSignIn,
                      child: _busy
                          ? SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: t.inkInverse,
                              ),
                            )
                          : Text(s.ssoSignIn),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextButton(
                    onPressed: () {
                      setState(() {
                        _showManualHandoff = !_showManualHandoff;
                      });
                    },
                    child: Text(s.sessionHandoffBtn),
                  ),
                  if (_showManualHandoff) ...[
                    const SizedBox(height: 12),
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            TextField(
                              controller: _baseUrlCtrl,
                              keyboardType: TextInputType.url,
                              decoration: InputDecoration(
                                labelText: s.serverBaseLabel,
                              ),
                            ),
                            const SizedBox(height: 12),
                            TextField(
                              controller: _cookieCtrl,
                              obscureText: true,
                              decoration: InputDecoration(
                                labelText: s.sessionCookieLabel,
                              ),
                            ),
                            const SizedBox(height: 14),
                            SizedBox(
                              width: double.infinity,
                              child: OutlinedButton(
                                onPressed: _busy ? null : _handleManualVerify,
                                child: Text(s.verifyAndSignIn),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
