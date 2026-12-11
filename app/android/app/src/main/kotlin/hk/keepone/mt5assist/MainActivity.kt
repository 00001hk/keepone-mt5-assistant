package hk.keepone.mt5assist

import android.annotation.SuppressLint
import android.app.Dialog
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import android.view.Gravity
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.nio.charset.StandardCharsets
import java.security.KeyStore
import java.util.concurrent.atomic.AtomicBoolean
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

class MainActivity : FlutterActivity() {
    companion object {
        private const val CHANNEL = "hk.keepone.mt5assist/device"
        private const val KEYSTORE_ALIAS = "keepone_kc_sso_aes"
        private const val PREF_NAME = "kc_secure_prefs"
        private const val PREF_CIPHER = "kc_sso_cipher"
        private const val PREF_IV = "kc_sso_iv"
    }

    private var initialDeepLinkRoute: String? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        initialDeepLinkRoute = extractDeepLink(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val route = extractDeepLink(intent)
        val engine = flutterEngine
        if (route != null && engine != null) {
            MethodChannel(engine.dartExecutor.binaryMessenger, CHANNEL)
                .invokeMethod("onDeepLink", route)
        }
    }

    private fun extractDeepLink(intent: Intent?): String? {
        val data = intent?.data ?: return null
        if (data.scheme == "hk.keepone.mt5assist" && data.host == "sentinel") {
            return "sentinel"
        }
        return null
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, CHANNEL)
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "getInitialDeepLink" -> {
                        val route = initialDeepLinkRoute
                        initialDeepLinkRoute = null
                        result.success(route)
                    }
                    "setDeskMode" -> {
                        val enabled = call.argument<Boolean>("enabled") ?: false
                        val brightness = (call.argument<Double>("brightness") ?: 0.15).toFloat()
                        applyDeskMode(enabled, brightness)
                        result.success(true)
                    }
                    "openKcSsoWebLogin" -> {
                        val loginUrl = call.argument<String>("loginUrl")
                            ?: "https://keepone.win/login"
                        val cookieDomainUrl = call.argument<String>("cookieDomainUrl")
                            ?: "https://keepone.win"
                        showKcSsoWebDialog(loginUrl, cookieDomainUrl, result)
                    }
                    "saveKcSso" -> {
                        val token = call.argument<String>("token") ?: ""
                        saveEncryptedToken(token)
                        result.success(true)
                    }
                    "readKcSso" -> {
                        result.success(readEncryptedToken())
                    }
                    "clearKcSso" -> {
                        clearEncryptedToken()
                        CookieManager.getInstance().removeAllCookies(null)
                        CookieManager.getInstance().flush()
                        result.success(true)
                    }
                    else -> result.notImplemented()
                }
            }
    }

    private fun applyDeskMode(enabled: Boolean, brightness: Float) {
        runOnUiThread {
            val lp = window.attributes
            if (enabled) {
                window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                lp.screenBrightness = brightness.coerceIn(0.05f, 1.0f)
            } else {
                window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                lp.screenBrightness = WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
            }
            window.attributes = lp
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun showKcSsoWebDialog(
        loginUrl: String,
        cookieDomainUrl: String,
        result: MethodChannel.Result
    ) {
        val completed = AtomicBoolean(false)
        fun completeOnce(value: String?) {
            if (completed.compareAndSet(false, true)) {
                result.success(value)
            }
        }

        runOnUiThread {
            val dialog = Dialog(this, android.R.style.Theme_DeviceDefault_Light_NoActionBar_Fullscreen)
            val root = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setBackgroundColor(Color.WHITE)
            }

            val topBar = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding(36, 24, 24, 24)
                setBackgroundColor(Color.parseColor("#F8F9FA"))
            }

            val title = TextView(this).apply {
                text = "KeepOne · kc_sso"
                textSize = 16f
                setTextColor(Color.parseColor("#0F1319"))
                layoutParams = LinearLayout.LayoutParams(
                    0,
                    ViewGroup.LayoutParams.WRAP_CONTENT,
                    1f
                )
            }

            val cancelBtn = Button(this).apply {
                text = "Cancel"
                setOnClickListener {
                    dialog.dismiss()
                    completeOnce(null)
                }
            }

            topBar.addView(title)
            topBar.addView(cancelBtn)

            val cookieManager = CookieManager.getInstance()
            cookieManager.setAcceptCookie(true)

            val webView = WebView(this).apply {
                settings.javaScriptEnabled = true
                settings.domStorageEnabled = true
                webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(
                        view: WebView?,
                        request: WebResourceRequest?
                    ): Boolean = false

                    override fun onPageFinished(view: WebView?, url: String?) {
                        super.onPageFinished(view, url)
                        val rawCookies = listOfNotNull(
                            url?.let { cookieManager.getCookie(it) },
                            cookieManager.getCookie(cookieDomainUrl)
                        ).joinToString("; ")
                        val sso = extractCookieValue(rawCookies, "kc_sso")
                        if (!sso.isNullOrBlank()) {
                            cookieManager.flush()
                            dialog.dismiss()
                            completeOnce(sso)
                        }
                    }
                }
                loadUrl(loginUrl)
            }

            root.addView(
                topBar,
                LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT
                )
            )
            root.addView(
                webView,
                LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    0,
                    1f
                )
            )

            dialog.setContentView(root)
            dialog.setOnCancelListener { completeOnce(null) }
            dialog.show()
        }
    }

    private fun extractCookieValue(cookieHeader: String, name: String): String? {
        if (cookieHeader.isBlank()) return null
        val parts = cookieHeader.split(";")
        for (part in parts) {
            val trimmed = part.trim()
            val eqIdx = trimmed.indexOf('=')
            if (eqIdx > 0 && trimmed.substring(0, eqIdx).trim() == name) {
                val value = trimmed.substring(eqIdx + 1).trim()
                if (value.isNotEmpty()) return value
            }
        }
        return null
    }

    private fun getOrCreateKey(): SecretKey {
        val keyStore = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        val existing = keyStore.getKey(KEYSTORE_ALIAS, null) as? SecretKey
        if (existing != null) return existing
        val keyGenerator = KeyGenerator.getInstance(
            KeyProperties.KEY_ALGORITHM_AES,
            "AndroidKeyStore"
        )
        val spec = KeyGenParameterSpec.Builder(
            KEYSTORE_ALIAS,
            KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
        )
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .build()
        keyGenerator.init(spec)
        return keyGenerator.generateKey()
    }

    private fun saveEncryptedToken(token: String) {
        if (token.isEmpty()) {
            clearEncryptedToken()
            return
        }
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, getOrCreateKey())
        val encrypted = cipher.doFinal(token.toByteArray(StandardCharsets.UTF_8))
        val prefs = getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        prefs.edit()
            .putString(PREF_CIPHER, Base64.encodeToString(encrypted, Base64.NO_WRAP))
            .putString(PREF_IV, Base64.encodeToString(cipher.iv, Base64.NO_WRAP))
            .apply()
    }

    private fun readEncryptedToken(): String? {
        return try {
            val prefs = getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            val cipherB64 = prefs.getString(PREF_CIPHER, null) ?: return null
            val ivB64 = prefs.getString(PREF_IV, null) ?: return null
            val cipherBytes = Base64.decode(cipherB64, Base64.NO_WRAP)
            val ivBytes = Base64.decode(ivB64, Base64.NO_WRAP)
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE, getOrCreateKey(), GCMParameterSpec(128, ivBytes))
            String(cipher.doFinal(cipherBytes), StandardCharsets.UTF_8)
        } catch (_: Exception) {
            null
        }
    }

    private fun clearEncryptedToken() {
        getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE).edit().clear().apply()
    }
}
