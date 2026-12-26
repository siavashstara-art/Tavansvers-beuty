# اتوماسیون بیلد APK / AAB، آرتیفکت‌ها و مدیریت امن سکرت‌ها

این راهنما برای **کاربر موبایل (بدون نیاز به کامپیوتر شخصی)** نوشته شده تا کل فرآیند تست، ساخت APK، ساخت AAB (نسخه گوگل‌پلی) و تولید آرتیفکت‌ها با یک لمس در **GitHub Actions** انجام شود.

## ۱. فایل‌های ساخته‌شده
- `.github/workflows/ci-and-android-release.yml` — پایپ‌لاین خودکار:
  1. بررسی امن نبودن فایل‌های `.jks` / `.keystore` / `.env` در گیت
  2. اجرای `npm run lint`، `npm test`، `npm run test:py` و `npm run build`
  3. آپلود آرتیفکت وب/PWA (`tavanaverse-beauty-web-pwa`) همراه با هش `SHA256SUMS.txt`
  4. ساخت خودکار **Debug APK** (قابل نصب مستقیم برای تست)، **Release APK** و **Release AAB** (آماده Google Play) با Gradle
  5. آپلود آرتیفکت‌ها در Actions (با ماندگاری ۳۰ روز) و انتشار خودکار **GitHub Release** روی تگ‌های `v*` یا اجرای دستی با گزینه `create_release`
- `android-overlay/build.gradle`، `android-overlay/settings.gradle`، `android-overlay/gradle.properties`
- `android-overlay/app/build.gradle` (امضای امن فقط از متغیرهای محیطی، فعال‌سازی R8/minify و `shrinkResources`، بدون هیچ رمز هاردکدشده)
- `android-overlay/app/proguard-rules.pro`
- `android-overlay/app/src/main/res/xml/network_security_config.xml` (فقط HTTPS در نسخه نهایی)
- `scripts/prepare-android-ci.sh` (تولید پروژه Capacitor Android در CI و اعمال تنظیمات امن Gradle/ProGuard/Network)
- `.github/dependabot.yml` (به‌روزرسانی خودکار هفتگی وابستگی‌ها و GitHub Actions)

## ۲. جانمایی امن API، سکرت‌ها و Environment
| نوع متغیر | محل نگهداری صحیح | مجاز در کد/گیت/APK؟ |
|---|---|---|
| `TAVANA_GPU_TOKEN`، `GEMINI_API_KEY` | Settings → Secrets سرور / AI Studio | ❌ هرگز |
| `TAVANA_CORS_ORIGINS` | متغیر محیطی سرور (لیست دقیق دامنه‌ها) | ❌ بدون `*` روی مسیرهای احراز هویت‌شده |
| `ANDROID_KEYSTORE_BASE64`، `ANDROID_KEYSTORE_PASSWORD`، `ANDROID_KEY_ALIAS`، `ANDROID_KEY_PASSWORD` | GitHub → Repo Settings → Secrets and variables → Actions → **Secrets** | ❌ هرگز |
| `VITE_API_BASE_URL` | GitHub → Actions → **Variables** (فقط آدرس عمومی HTTPS، بدون توکن!) | ✅ فقط URL عمومی |

## ۳. دانلود APK / AAB با گوشی
1. در اپلیکیشن/سایت GitHub وارد مخزن پروژه شوید.
2. تب **Actions** → ورک‌فلوی **TAVANAverse Beauty CI/CD & Android APK/AAB** را باز کنید.
3. آخرین اجرای سبز را لمس کنید (یا **Run workflow** بزنید و در صورت نیاز `create_release` را تیک بزنید).
4. از بخش **Artifacts** فایل‌های زیر را مستقیماً دانلود کنید:
   - `tavanaverse-beauty-debug-apk`
   - `tavanaverse-beauty-release-android` (APK + AAB + `SHA256SUMS.txt`)
   - `tavanaverse-beauty-web-pwa`

> **توضیح صادقانه:** تا زمانی که ۴ سکرت Keystore در GitHub Secrets ثبت نشده باشند، ورک‌فلو به‌جای جعل امضا، نسخه `release-unsigned` می‌سازد (در کنار `debug.apk` که مستقیماً قابل نصب است). ساخت واقعی APK/AAB با Gradle به‌دلیل نبودن Java/Android SDK در این کانتینر روی **GitHub Actions** اجرا می‌شود.
