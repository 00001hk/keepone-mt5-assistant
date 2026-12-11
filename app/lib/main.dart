import 'package:flutter/material.dart';
import 'app.dart';
import 'state/app_controller.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  final controller = AppController();
  controller.bootstrap();
  runApp(KeepOneMt5App(controller: controller));
}
