plugins { id("com.android.application") }
android {
    namespace = "cz.tatovacesta.samovyminihry"
    compileSdk = 35
    signingConfigs {
        create("internalDebug") {
            val ks = file("../../.android/samovy-minihry-debug.keystore")
            require(ks.exists()) { "Chybí lokální debug klíč; nový se negeneruje automaticky." }
            storeFile = ks; storePassword = "android"; keyAlias = "androiddebugkey"; keyPassword = "android"
        }
    }
    defaultConfig {
        applicationId = "cz.tatovacesta.samovyminihry"
        minSdk = 26; targetSdk = 35
        versionCode = 1630; versionName = "0.16.30"
    }
    buildTypes {
        release { signingConfig = signingConfigs.getByName("internalDebug"); isMinifyEnabled = false; isDebuggable = false }
        debug { signingConfig = signingConfigs.getByName("internalDebug") }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    androidResources { noCompress += listOf("webp", "png", "html", "js", "css", "json", "webmanifest") }
}
