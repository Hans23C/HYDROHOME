package com.hydrohome.app;

import android.os.Bundle;
import android.view.View;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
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
    }
}
