# Keep Capacitor bridge and WebView JS interfaces intact under R8 minification
-keep class com.getcapacitor.** { *; }
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes *Annotation*,SourceFile,LineNumberTable
-dontwarn com.google.android.gms.**
