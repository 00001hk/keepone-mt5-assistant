import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../state/app_controller.dart';
import '../theme/kc_tokens.dart';

class HermesBottomBar extends StatelessWidget {
  const HermesBottomBar({
    super.key,
    required this.onJumpToBind,
  });

  final VoidCallback onJumpToBind;

  void _openHermesSheet(BuildContext context, {required bool triggerOcr}) {
    HapticFeedback.lightImpact();
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: context.kc.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(KcRadii.xl)),
      ),
      builder: (_) => _HermesChatSheet(
        triggerOcr: triggerOcr,
        onJumpToBind: onJumpToBind,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final ctrl = AppScope.of(context);
    final t = context.kc;
    final s = ctrl.strings;

    return SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(0, 8, 0, 8),
        child: Material(
          color: t.surface,
          elevation: 2,
          shadowColor: t.shadowBase,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(999),
            side: BorderSide(color: t.line),
          ),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
            child: Row(
              children: [
                IconButton(
                  onPressed: () => _openHermesSheet(context, triggerOcr: true),
                  tooltip: s.ocrLockTitle,
                  constraints: const BoxConstraints(minWidth: 44, minHeight: 44),
                  icon: Icon(Icons.add_photo_alternate_outlined, color: t.primary),
                ),
                Expanded(
                  child: InkWell(
                    borderRadius: BorderRadius.circular(999),
                    onTap: () => _openHermesSheet(context, triggerOcr: false),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 12,
                      ),
                      child: Text(
                        s.askPlaceholder,
                        style: t.body.copyWith(color: t.ink4),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ),
                ),
                IconButton(
                  onPressed: () => _openHermesSheet(context, triggerOcr: false),
                  tooltip: 'Hermes',
                  constraints: const BoxConstraints(minWidth: 44, minHeight: 44),
                  style: IconButton.styleFrom(
                    backgroundColor: t.primarySoft,
                    foregroundColor: t.primaryInk,
                  ),
                  icon: const Icon(Icons.arrow_upward_rounded, size: 20),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _HermesChatSheet extends StatefulWidget {
  const _HermesChatSheet({
    required this.triggerOcr,
    required this.onJumpToBind,
  });

  final bool triggerOcr;
  final VoidCallback onJumpToBind;

  @override
  State<_HermesChatSheet> createState() => _HermesChatSheetState();
}

class _HermesChatSheetState extends State<_HermesChatSheet> {
  final TextEditingController _inputCtrl = TextEditingController();
  final List<_ChatBubble> _messages = [];
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    if (widget.triggerOcr) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _sendOcrFallbackNotice();
      });
    }
  }

  @override
  void dispose() {
    _inputCtrl.dispose();
    super.dispose();
  }

  Future<void> _sendOcrFallbackNotice() async {
    final ctrl = AppScope.of(context);
    final s = ctrl.strings;
    setState(() {
      _busy = true;
      _messages.add(_ChatBubble(isUser: true, text: s.ocrLockTitle, demo: false));
    });
    final res = await ctrl.apiClient.routeHermes(action: 'OCR_BIND');
    if (!mounted) return;
    setState(() {
      _busy = false;
      if (res.isSuccess && res.data != null) {
        _messages.add(
          _ChatBubble(
            isUser: false,
            text: res.data!.replyText,
            demo: res.data!.demo,
            agent: res.data!.agent,
          ),
        );
      } else {
        _messages.add(
          _ChatBubble(
            isUser: false,
            text: s.ocrLockDesc,
            demo: true,
            agent: 'vision',
          ),
        );
      }
    });
  }

  Future<void> _sendChat() async {
    final text = _inputCtrl.text.trim();
    if (text.isEmpty || _busy) return;
    final ctrl = AppScope.of(context);
    _inputCtrl.clear();
    setState(() {
      _busy = true;
      _messages.add(_ChatBubble(isUser: true, text: text, demo: false));
    });
    final res = await ctrl.apiClient.routeHermes(action: 'CHAT', message: text);
    if (!mounted) return;
    setState(() {
      _busy = false;
      if (res.isSuccess && res.data != null) {
        _messages.add(
          _ChatBubble(
            isUser: false,
            text: res.data!.replyText,
            demo: res.data!.demo,
            agent: res.data!.agent,
          ),
        );
      } else {
        _messages.add(
          _ChatBubble(
            isUser: false,
            text: ctrl.strings.errorFor(res.errorCode),
            demo: true,
          ),
        );
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final ctrl = AppScope.of(context);
    final t = context.kc;
    final s = ctrl.strings;
    final bottomInset = MediaQuery.viewInsetsOf(context).bottom;

    return Padding(
      padding: EdgeInsets.only(bottom: bottomInset),
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxHeight: MediaQuery.sizeOf(context).height * 0.72,
        ),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 36,
                height: 4,
                decoration: BoxDecoration(
                  color: t.line,
                  borderRadius: BorderRadius.circular(999),
                ),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Icon(Icons.auto_awesome_outlined, size: 18, color: t.primary),
                  const SizedBox(width: 8),
                  Text('Hermes', style: t.cardTitle),
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                    decoration: BoxDecoration(
                      color: t.noticeBg,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      s.demoBadge,
                      style: t.caption.copyWith(
                        color: t.noticeInk,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                  const Spacer(),
                  TextButton(
                    onPressed: () {
                      Navigator.of(context).pop();
                      widget.onJumpToBind();
                    },
                    child: Text(s.bindAccount),
                  ),
                ],
              ),
              Divider(color: t.lineSoft, height: 16),
              Flexible(
                child: _messages.isEmpty
                    ? Padding(
                        padding: const EdgeInsets.symmetric(vertical: 24),
                        child: Text(
                          s.positioningDesc,
                          style: t.caption,
                          textAlign: TextAlign.center,
                        ),
                      )
                    : ListView.separated(
                        shrinkWrap: true,
                        itemCount: _messages.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 10),
                        itemBuilder: (context, idx) {
                          final msg = _messages[idx];
                          return Align(
                            alignment: msg.isUser
                                ? Alignment.centerRight
                                : Alignment.centerLeft,
                            child: Container(
                              constraints: const BoxConstraints(maxWidth: 320),
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(
                                color: msg.isUser ? t.primarySoft : t.surface2,
                                borderRadius: BorderRadius.circular(KcRadii.lg),
                                border: Border.all(
                                  color: msg.isUser ? t.primarySoft : t.lineSoft,
                                ),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  if (!msg.isUser) ...[
                                    Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Text(
                                          'Hermes (${msg.agent ?? 'sentinel'})',
                                          style: t.caption.copyWith(
                                            color: t.primaryInk,
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                        if (msg.demo) ...[
                                          const SizedBox(width: 6),
                                          Container(
                                            padding: const EdgeInsets.symmetric(
                                              horizontal: 6,
                                              vertical: 1,
                                            ),
                                            decoration: BoxDecoration(
                                              color: t.noticeBg,
                                              borderRadius:
                                                  BorderRadius.circular(6),
                                            ),
                                            child: Text(
                                              s.demoBadge,
                                              style: t.caption.copyWith(
                                                fontSize: 11,
                                                color: t.noticeInk,
                                                fontWeight: FontWeight.w600,
                                              ),
                                            ),
                                          ),
                                        ],
                                      ],
                                    ),
                                    const SizedBox(height: 4),
                                  ],
                                  Text(msg.text, style: t.body.copyWith(color: t.ink)),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _inputCtrl,
                      textInputAction: TextInputAction.send,
                      onSubmitted: (_) => _sendChat(),
                      decoration: InputDecoration(
                        hintText: s.askPlaceholder,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  FilledButton(
                    onPressed: _busy ? null : _sendChat,
                    style: FilledButton.styleFrom(
                      minimumSize: const Size(48, 48),
                      padding: EdgeInsets.zero,
                    ),
                    child: _busy
                        ? SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: t.inkInverse,
                            ),
                          )
                        : const Icon(Icons.send_rounded, size: 18),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ChatBubble {
  const _ChatBubble({
    required this.isUser,
    required this.text,
    required this.demo,
    this.agent,
  });

  final bool isUser;
  final String text;
  final bool demo;
  final String? agent;
}
