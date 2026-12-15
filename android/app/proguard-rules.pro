# ProGuard / R8 rules for HYDROHOME (Capacitor 9 + Kotlin Plugins)
# Conserva anotaciones, reflexión y puente nativo-WebView si se activa minifyEnabled en el futuro.

-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,RuntimeVisibleAnnotations,RuntimeVisibleParameterAnnotations,SourceFile,LineNumberTable

# App principal
-keep class com.hydrohome.app.** { *; }

# Capacitor Core & Bridge
-keep class com.getcapacitor.** { *; }
-keep @interface com.getcapacitor.** { *; }
-keep public class * extends com.getcapacitor.BridgeActivity { *; }
-keep public class * extends com.getcapacitor.Plugin { *; }
-keepclassmembers class * extends com.getcapacitor.Plugin {
    @com.getcapacitor.PluginMethod <methods>;
    @com.getcapacitor.annotation.ActivityCallback <methods>;
    @com.getcapacitor.annotation.PermissionCallback <methods>;
}

# Plugins oficiales de Capacitor (Filesystem, LocalNotifications, Share) y dependencias Ionic/Cordova
-keep class com.capacitorjs.** { *; }
-keep class io.ionic.libs.** { *; }
-keep class org.apache.cordova.** { *; }

# Interfaz JavaScript de WebView
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Metadatos Kotlin / Coroutines usados por plugins nativos
-keep class kotlin.Metadata { *; }
-dontwarn kotlinx.coroutines.**
-dontwarn sun.misc.**
