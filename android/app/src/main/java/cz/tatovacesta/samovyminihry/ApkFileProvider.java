package cz.tatovacesta.samovyminihry;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;

/**
 * FileProvider pro instalaci aktualizace APK (Synthesis Updater 0.19.4).
 *
 * AndroidX FileProvider v tomto tenkém obalu není (žádné externí
 * závislosti), proto je tu minimální vlastní poskytovatel se
 * stejným účelem: systémovému instalátoru zpřístupní právě jeden
 * soubor — staženou a SHA-256 ověřenou aktualizaci
 * v cache/updates/samovy-minihry.apk — a nic jiného. Provider
 * není exportovaný; čtení se povoluje jen dočasným grantem
 * v instalačním intentu (FLAG_GRANT_READ_URI_PERMISSION).
 * Žádná jiná cesta ani soubor přes něj nejde otevřít.
 */
public final class ApkFileProvider extends ContentProvider {
    static final String UPDATE_DIR_NAME = "updates";
    static final String UPDATE_FILE_NAME = "samovy-minihry.apk";
    static final String APK_MIME_TYPE = "application/vnd.android.package-archive";

    static Uri updateUri(String packageName) {
        return Uri.parse("content://" + packageName + ".fileprovider/"
                + UPDATE_DIR_NAME + "/" + UPDATE_FILE_NAME);
    }

    static File updateFile(File cacheDir) {
        return new File(new File(cacheDir, UPDATE_DIR_NAME), UPDATE_FILE_NAME);
    }

    private File resolveUpdateFile(Uri uri) throws FileNotFoundException {
        if (getContext() == null
                || !uri.getAuthority().equals(getContext().getPackageName() + ".fileprovider")
                || !("/" + UPDATE_DIR_NAME + "/" + UPDATE_FILE_NAME).equals(uri.getPath())) {
            throw new FileNotFoundException("Neznámá adresa souboru.");
        }
        File file = updateFile(getContext().getCacheDir());
        try {
            File expectedDir = new File(getContext().getCacheDir(), UPDATE_DIR_NAME)
                    .getCanonicalFile();
            if (!expectedDir.equals(file.getCanonicalFile().getParentFile())) {
                throw new FileNotFoundException("Soubor aktualizace není k dispozici.");
            }
        } catch (IOException e) {
            throw new FileNotFoundException("Soubor aktualizace není k dispozici.");
        }
        if (!file.isFile()) {
            throw new FileNotFoundException("Soubor aktualizace není k dispozici.");
        }
        return file;
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection,
                        String[] selectionArgs, String sortOrder) {
        try {
            File file = resolveUpdateFile(uri);
            MatrixCursor cursor = new MatrixCursor(
                    new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
            cursor.addRow(new Object[]{UPDATE_FILE_NAME, file.length()});
            return cursor;
        } catch (FileNotFoundException e) {
            return null;
        }
    }

    @Override
    public String getType(Uri uri) {
        try {
            resolveUpdateFile(uri);
            return APK_MIME_TYPE;
        } catch (FileNotFoundException e) {
            return null;
        }
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!"r".equals(mode)) {
            throw new FileNotFoundException("Soubor aktualizace je jen pro čtení.");
        }
        return ParcelFileDescriptor.open(
                resolveUpdateFile(uri), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        throw new UnsupportedOperationException("Jen pro čtení.");
    }

    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) {
        throw new UnsupportedOperationException("Jen pro čtení.");
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection,
                      String[] selectionArgs) {
        throw new UnsupportedOperationException("Jen pro čtení.");
    }
}
