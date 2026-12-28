"""Offline JVM check for the real WebView byte-range handler. Only the UI types are stand-ins."""
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
NATIVE = ROOT / "mobile/android_native"
PACKAGE = "io.github.fueryang0624.attune"
STUBS = {
    "com.getcapacitor.Bridge": '''
        public String getLocalUrl(){return "https://localhost/";}
        public Bridge getContext(){return this;}
        public java.io.File getCacheDir(){return new java.io.File(System.getProperty("java.io.tmpdir"));}
    ''',
    "com.getcapacitor.BridgeWebViewClient": """
        public BridgeWebViewClient(Bridge b){}
        public android.webkit.WebResourceResponse shouldInterceptRequest(
            android.webkit.WebView v, android.webkit.WebResourceRequest r) {return null;}
    """,
    "com.getcapacitor.JSObject": """
        public Object put(String k,Object v){return v;}
        public String optString(String k,String fallback){return fallback;}
    """,
    "android.webkit.WebView": "",
    "android.webkit.WebResourceRequest": """
        String url, range;
        public WebResourceRequest(String u,String r){url=u;range=r;}
        public String getUrl(){return url;}
        public String getMethod(){return "GET";}
        public boolean isForMainFrame(){return false;}
        public java.util.Map<String,String> getRequestHeaders(){
            return range==null ? java.util.Map.of() : java.util.Map.of("Range",range);
        }
    """,
    "android.webkit.WebResourceResponse": """
        public int getStatusCode(){return status;}
        public java.util.Map<String,String> getResponseHeaders(){return headers;}
        public java.io.InputStream getData(){return data;}
        public int status;
        public java.io.InputStream data;
        public java.util.Map<String,String> headers;
        public WebResourceResponse(String t,String enc,int code,String message,
                java.util.Map<String,String> h,java.io.InputStream s){status=code;headers=h;data=s;}
    """,
    PACKAGE + ".AttuneNativePlugin": """
        static void inspectAudioHeader(com.getcapacitor.JSObject o,byte[] b,int n){}
    """,
}

with TemporaryDirectory() as folder:
    tmp = Path(folder)
    for name, code in STUBS.items():
        package, cls = name.rsplit(".", 1)
        (tmp / (cls + ".java")).write_text(f"package {package}; public class {cls} {{ {code} }}")
    (tmp / "TargetApi.java").write_text("package android.annotation; public @interface TargetApi {int value();}")
    (tmp / "MediaDataSource.java").write_text("""
        package android.media;
        public abstract class MediaDataSource implements java.io.Closeable {
            public abstract long getSize() throws java.io.IOException;
            public abstract int readAt(long pos, byte[] data, int off, int size) throws java.io.IOException;
        }
    """)
    subprocess.run(["javac", "-encoding", "UTF-8", "-d", tmp, *tmp.glob("*.java"),
                    NATIVE / "AttuneAudioClient.java", NATIVE / "AudioPrefixCache.java", NATIVE / "RouteDataSource.java",
                    ROOT / "scripts/AudioPrefixTest.java"], check=True)
    subprocess.run(["java", "-ea", "-Xmx64m", f"-Djava.io.tmpdir={tmp}", "-cp", tmp, PACKAGE + ".AudioPrefixTest"], check=True, timeout=35)
