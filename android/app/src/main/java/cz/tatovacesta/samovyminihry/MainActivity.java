package cz.tatovacesta.samovyminihry;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.JavascriptInterface;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.content.pm.SigningInfo;
import android.provider.Settings;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.net.ssl.HttpsURLConnection;

/** Tenký offline obal: stejný obsah jako dist/ web/PWA, načítaný z assets. */
public final class MainActivity extends Activity {
    private static final int FILE_CHOOSER_REQUEST = 1500;
    private WebView webView;
    private ValueCallback<Uri[]> fileCallback;
    /* Synthesis Updater 0.19.4: jediná povolená adresa APK je vlastní
       souborový server; SHA-256, balíček, versionCode i podpis musí
       sedět, jinak se instalace nespustí. */
    static final int VERSION_CODE = 1904;
    static final String VERSION_NAME = "0.19.4";
    private static final String UPDATE_PREFIX =
        "https://soubory.tatovacesta.cz/samovy-minihry/samovy-minihry-";
    private static final long MAX_UPDATE_BYTES = 250L * 1024 * 1024;
    private final AtomicBoolean updateInProgress = new AtomicBoolean(false);
    private volatile boolean updateCancelled = false;
    private volatile String pendingSha256 = null;
    private volatile String pendingLanguage = "cs";
    private volatile boolean pendingAfterPermission = false;

    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // 0.15.1: tmavší šedý stavový řádek, světlé hodiny/ikony,
        // obsah vždy pod řádkem. Chování podle verze/výrobce:
        // - Android <=14: statusBarColor z tématu i odsud platí,
        //   LIGHT_STATUS_BAR vypnutý = světlé ikony.
        // - Android 15+ (targetSdk 35): edge-to-edge je vynucené,
        //   systém barvu řádku ignoruje a kreslí pod něj průhledně;
        //   proto obsah odsazujeme o skutečné insety zařízení
        //   (statusBars + displayCutout) a pozadí okna držíme šedé,
        //   aby pruh pod hodinami zůstal tmavší a čitelný.
        Window window = getWindow();
        window.setStatusBarColor(Color.parseColor("#3F454A"));
        window.setNavigationBarColor(Color.parseColor("#3F454A"));
        window.getDecorView().setBackgroundColor(Color.parseColor("#3F454A"));
        int flags = window.getDecorView().getSystemUiVisibility();
        flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        window.getDecorView().setSystemUiVisibility(flags);
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false);
        }
        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#EEF6F3"));
        webView.setOnApplyWindowInsetsListener((view, insets) -> {
            int top, bottom, left, right;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(
                    WindowInsets.Type.statusBars()
                        | WindowInsets.Type.navigationBars()
                        | WindowInsets.Type.displayCutout());
                top = bars.top; bottom = bars.bottom;
                left = bars.left; right = bars.right;
            } else {
                top = insets.getSystemWindowInsetTop();
                bottom = insets.getSystemWindowInsetBottom();
                left = insets.getSystemWindowInsetLeft();
                right = insets.getSystemWindowInsetRight();
            }
            view.setPadding(left, top, right, bottom);
            return insets;
        });
        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        // Pojistky explicitně (0.16.2 audit): souborový původ nesmí
        // číst jiné soubory ani cizí původ, smíšený obsah ne.
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        if (Build.VERSION.SDK_INT >= 26) s.setSafeBrowsingEnabled(true);
        webView.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith("file:///android_asset/")) return false;
                // Ven smí jen https odkaz (z rodičovské části);
                // ostatní schémata (file:, data:, javascript:, intent:)
                // se tiše zahodí (0.16.2 audit).
                if (url.startsWith("https://")) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) {}
                }
                return true;
            }
        });
        webView.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                    FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                Intent intent = params.createIntent();
                try { startActivityForResult(intent, FILE_CHOOSER_REQUEST); }
                catch (Exception e) { fileCallback = null; callback.onReceiveValue(null); }
                return true;
            }
        });
        webView.addJavascriptInterface(new UpdaterBridge(), "SamovyMinihryAndroid");
        setContentView(webView);
        if (savedInstanceState == null) {
            webView.loadUrl("file:///android_asset/app/index.html");
        } else {
            webView.restoreState(savedInstanceState);
        }
    }

    @Override protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST && fileCallback != null) {
            Uri[] result = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                result = new Uri[]{data.getData()};
            }
            fileCallback.onReceiveValue(result);
            fileCallback = null;
        }
    }

    @Override protected void onResume() {
        super.onResume();
        if (pendingAfterPermission
                && getPackageManager().canRequestPackageInstalls()) {
            pendingAfterPermission = false;
            launchInstaller();
        }
    }

    private void dispatchUpdater(String detailJson) {
        runOnUiThread(() -> {
            if (webView != null) {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('sam-updater'"
                        + ",{detail:" + detailJson + "}))", null);
            }
        });
    }

    /** JS most Synthesis Updateru; stránka je jen vlastní obsah z assets. */
    public final class UpdaterBridge {
        @JavascriptInterface public String getPlatform() { return "android"; }
        @JavascriptInterface public int getVersionCode() { return VERSION_CODE; }
        @JavascriptInterface public String getVersionName() { return VERSION_NAME; }

        @JavascriptInterface
        public boolean downloadAndInstallUpdate(
                String url, String sha256, int expectedVersionCode, String language) {
            if (url == null || !url.startsWith(UPDATE_PREFIX)
                    || !url.endsWith(".apk") || url.contains("..")
                    || sha256 == null || !sha256.matches("[0-9a-fA-F]{64}")
                    || expectedVersionCode <= VERSION_CODE
                    || !updateInProgress.compareAndSet(false, true)) {
                return false;
            }
            updateCancelled = false;
            pendingLanguage = "sk".equals(language) ? "sk" : "cs";
            String sha = sha256.toLowerCase(Locale.ROOT);
            new Thread(() -> downloadAndVerify(url, sha, expectedVersionCode)).start();
            return true;
        }

        @JavascriptInterface public void cancelUpdate() {
            updateCancelled = true;
        }

        /** Instalátor až po ťuknutí rodiče na „Nainstalovat“. */
        @JavascriptInterface public boolean installPreparedUpdate() {
            if (pendingSha256 == null) return false;
            runOnUiThread(() -> {
                if (getPackageManager().canRequestPackageInstalls()) {
                    launchInstaller();
                } else {
                    pendingAfterPermission = true;
                    try {
                        startActivity(new Intent(
                            Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            Uri.parse("package:" + getPackageName())));
                    } catch (RuntimeException e) {
                        pendingAfterPermission = false;
                        dispatchUpdater("{\"state\":\"error\"}");
                    }
                }
            });
            return true;
        }
    }

    private void downloadAndVerify(String url, String expectedSha, int expectedCode) {
        File dir = new File(getCacheDir(), ApkFileProvider.UPDATE_DIR_NAME);
        File part = new File(dir, ApkFileProvider.UPDATE_FILE_NAME + ".part");
        File target = ApkFileProvider.updateFile(getCacheDir());
        try {
            if (!dir.isDirectory() && !dir.mkdirs()) throw new java.io.IOException("cache");
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            HttpsURLConnection conn =
                (HttpsURLConnection) new URL(url).openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(15_000);
            conn.setReadTimeout(60_000);
            conn.setRequestProperty("User-Agent", "SamovyMinihryAndroid/" + VERSION_NAME);
            if (conn.getResponseCode() != 200) {
                throw new java.io.IOException("http " + conn.getResponseCode());
            }
            long total = conn.getContentLengthLong();
            long done = 0;
            int lastPercent = -1;
            try (InputStream in = conn.getInputStream();
                 OutputStream out = new FileOutputStream(part)) {
                byte[] buffer = new byte[64 * 1024];
                int read;
                while ((read = in.read(buffer)) != -1) {
                    if (updateCancelled) {
                        part.delete();
                        dispatchUpdater("{\"state\":\"cancelled\"}");
                        return;
                    }
                    done += read;
                    if (done > MAX_UPDATE_BYTES) throw new java.io.IOException("too large");
                    digest.update(buffer, 0, read);
                    out.write(buffer, 0, read);
                    int percent = total > 0 ? (int) Math.min(100, done * 100 / total) : 0;
                    if (percent != lastPercent) {
                        lastPercent = percent;
                        dispatchUpdater("{\"state\":\"downloading\",\"percent\":" + percent
                            + ",\"done\":" + done + ",\"total\":" + Math.max(total, done) + "}");
                    }
                }
            } finally {
                conn.disconnect();
            }
            dispatchUpdater("{\"state\":\"verifying\"}");
            StringBuilder hex = new StringBuilder(64);
            for (byte b : digest.digest()) {
                hex.append(String.format(Locale.ROOT, "%02x", b));
            }
            if (!MessageDigest.isEqual(hex.toString().getBytes(StandardCharsets.UTF_8),
                    expectedSha.getBytes(StandardCharsets.UTF_8))) {
                part.delete();
                dispatchUpdater("{\"state\":\"sha-mismatch\"}");
                return;
            }
            PackageInfo archive = getPackageManager()
                .getPackageArchiveInfo(part.getAbsolutePath(), 0);
            long archiveCode = archive == null ? -1
                : Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                    ? archive.getLongVersionCode() : archive.versionCode;
            if (archive == null || !getPackageName().equals(archive.packageName)
                    || archiveCode != expectedCode || !sameSignerAsInstalled(part)) {
                part.delete();
                dispatchUpdater("{\"state\":\"sha-mismatch\"}");
                return;
            }
            if (target.exists() && !target.delete()) throw new java.io.IOException("replace");
            if (!part.renameTo(target)) throw new java.io.IOException("rename");
            pendingSha256 = expectedSha;
            dispatchUpdater("{\"state\":\"ready\"}");
        } catch (Exception e) {
            part.delete();
            dispatchUpdater("{\"state\":\"error\"}");
        } finally {
            updateInProgress.set(false);
        }
    }

    private Set<String> signerDigests(PackageInfo info) throws Exception {
        HashSet<String> out = new HashSet<>();
        Signature[] sigs;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && info.signingInfo != null) {
            SigningInfo si = info.signingInfo;
            sigs = si.hasMultipleSigners() ? si.getApkContentsSigners()
                : si.getSigningCertificateHistory();
        } else {
            sigs = info.signatures;
        }
        if (sigs == null) return out;
        for (Signature sig : sigs) {
            byte[] d = MessageDigest.getInstance("SHA-256").digest(sig.toByteArray());
            StringBuilder hex = new StringBuilder(64);
            for (byte b : d) hex.append(String.format(Locale.ROOT, "%02x", b));
            out.add(hex.toString());
        }
        return out;
    }

    private boolean sameSignerAsInstalled(File archiveFile) {
        try {
            int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                ? PackageManager.GET_SIGNING_CERTIFICATES
                : PackageManager.GET_SIGNATURES;
            PackageInfo archive = getPackageManager()
                .getPackageArchiveInfo(archiveFile.getAbsolutePath(), flags);
            PackageInfo installed = getPackageManager().getPackageInfo(getPackageName(), flags);
            if (archive == null || installed == null) return false;
            Set<String> a = signerDigests(archive);
            return !a.isEmpty() && a.equals(signerDigests(installed));
        } catch (Exception e) {
            return false;
        }
    }

    private String sha256Hex(File file) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new java.io.FileInputStream(file)) {
            byte[] buffer = new byte[64 * 1024];
            int read;
            while ((read = in.read(buffer)) != -1) digest.update(buffer, 0, read);
        }
        StringBuilder hex = new StringBuilder(64);
        for (byte b : digest.digest()) hex.append(String.format(Locale.ROOT, "%02x", b));
        return hex.toString();
    }

    /** Systémový instalátor + Play Protect; hash a podpis znovu těsně před ním. */
    private void launchInstaller() {
        File target = ApkFileProvider.updateFile(getCacheDir());
        if (!target.isFile() || pendingSha256 == null) {
            dispatchUpdater("{\"state\":\"error\"}");
            return;
        }
        try {
            if (!MessageDigest.isEqual(sha256Hex(target).getBytes(StandardCharsets.UTF_8),
                    pendingSha256.getBytes(StandardCharsets.UTF_8))
                    || !sameSignerAsInstalled(target)) {
                target.delete();
                pendingSha256 = null;
                dispatchUpdater("{\"state\":\"sha-mismatch\"}");
                return;
            }
        } catch (Exception e) {
            dispatchUpdater("{\"state\":\"error\"}");
            return;
        }
        Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(ApkFileProvider.updateUri(getPackageName()),
            ApkFileProvider.APK_MIME_TYPE);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        try {
            startActivity(intent);
        } catch (RuntimeException e) {
            dispatchUpdater("{\"state\":\"error\"}");
        }
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (webView != null) { webView.destroy(); webView = null; }
        super.onDestroy();
    }
}
