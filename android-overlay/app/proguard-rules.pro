# Keep Capacitor bridge, official plugins (Filesystem/Share), and WebView JS interfaces intact under R8 minification
-keep class com.getcapacitor.** { *; }
-keep class com.capacitorjs.plugins.** { *; }
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes *Annotation*,SourceFile,LineNumberTable
-dontwarn com.google.android.gms.**
