package com.hydrohome.app;

import android.os.Bundle;
import android.view.View;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        try {
            SplashScreen.installSplashScreen(this);
        } catch (Exception ignored) {
            // Respaldo seguro si el fabricante/tema ya resolvió la transición de splash
        }
        try {
            EdgeToEdge.enable(this);
        } catch (Exception ignored) {
            // Respaldo seguro en ROMs Android antiguas o personalizadas
        }

        super.onCreate(savedInstanceState);

        try {
            Bridge currentBridge = getBridge();
            if (currentBridge != null) {
                WebView webView = currentBridge.getWebView();
                if (webView != null) {
                    webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
                    WebSettings settings = webView.getSettings();
                    settings.setCacheMode(WebSettings.LOAD_DEFAULT);
                }

                // Evita cierre forzado si Android termina el renderer del WebView en teléfonos con poca RAM
                currentBridge.addWebViewListener(new WebViewListener() {
                    @Override
                    public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                        if (!isFinishing() && !isDestroyed()) {
                            runOnUiThread(() -> recreate());
                        }
                        return true;
                    }
                });
            }
        } catch (Exception ignored) {
            // Nunca bloquear el arranque principal
        }

        // Intercepta el botón/gesto físico "Atrás" de Android para regresar a la pantalla anterior dentro de la app
        try {
            getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    try {
                        Bridge currentBridge = getBridge();
                        WebView webView = currentBridge != null ? currentBridge.getWebView() : null;
                        if (webView != null) {
                            webView.evaluateJavascript(
                                "(function(){try{return window.__hydroHandleBack ? Boolean(window.__hydroHandleBack()) : false;}catch(e){return false;}})()",
                                value -> {
                                    if (!"true".equals(value) && !isFinishing()) {
                                        moveTaskToBack(true);
                                    }
                                }
                            );
                            return;
                        }
                    } catch (Exception ignored) {
                        // Respaldo seguro
                    }
                    if (!isFinishing()) {
                        moveTaskToBack(true);
                    }
                }
            });
        } catch (Exception ignored) {
            // Nunca bloquear el arranque principal
        }
    }
}
