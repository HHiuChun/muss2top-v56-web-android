package vn.muss2top.v56.test;

import android.app.*;
import android.graphics.Color;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.*;
import org.json.*;

public final class GameActivity extends Activity {
    static final String ROOT="https://muss2.invalid";
    static final String HOME=ROOT+"/choi.html";
    WebView page;
    GamePipe pipe;
    volatile Map<String,String> files=Collections.emptyMap();
    boolean starting=true;
    private void immersive(){
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }
    @Override public void onWindowFocusChanged(boolean focus){super.onWindowFocusChanged(focus);if(focus)immersive();}
    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        immersive();
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WebView.setWebContentsDebuggingEnabled(false);
        page=new WebView(this);
        page.setBackgroundColor(Color.rgb(13,13,16));
        page.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(page);
        WebSettings s=page.getSettings();
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setDomStorageEnabled(true);
        s.setJavaScriptEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setBuiltInZoomControls(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        page.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onConsoleMessage(ConsoleMessage m){
                if(m.messageLevel()==ConsoleMessage.MessageLevel.ERROR){
                    String source=Uri.parse(m.sourceId()==null?"":m.sourceId()).getLastPathSegment();
                    android.util.Log.w("MUView","Script "+source+" line "+m.lineNumber());
                }
                return true;
            }
        });
        page.setWebViewClient(new WebViewClient(){
            @Override public void onPageStarted(WebView view,String url,Bitmap icon) {
                releasePipe();
            }
            @Override public void onPageFinished(WebView view,String url) {
                if(!url.equals(view.getUrl())||!local(Uri.parse(url))||pipe!=null)return;
                if("/online".equals(Uri.parse(url).getPath())){
                    WebMessagePort[] pair=view.createWebMessageChannel();
                    pipe=new GamePipe(pair[0]);
                    view.postWebMessage(new WebMessage("muss2-port-v1",new WebMessagePort[]{pair[1]}),Uri.parse(ROOT));
                }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req){
                Uri u=req.getUrl();
                String path=u.getPath();
                if(local(u)&&("/choi.html".equals(path)||"/offline".equals(path)||"/online".equals(path)))return false;
                if(req.isForMainFrame()&&req.hasGesture()&&"https".equals(u.getScheme())&&"github.com".equals(u.getHost())){
                    try{startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW,u));}catch(Exception ignored){}
                }
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req){
                Uri u=req.getUrl();
                if(!local(u)) {
                    if(!req.isForMainFrame()&&"https".equals(u.getScheme())&&("api.github.com".equals(u.getHost())||"avatars.githubusercontent.com".equals(u.getHost())))return null;
                    return missing();
                }
                String path=u.getPath();
                if(path==null||path.contains("\\")||path.contains("..")||!path.startsWith("/")||!"GET".equals(req.getMethod()))return missing();
                String name=path.substring(1);
                if(name.equals("offline")||name.equals("online"))name="index.html";
                if(name.regionMatches(true,0,"data/",0,5))name=name.toLowerCase(Locale.ROOT);
                String asset=files.get(name);
                if(asset==null)return missing();
                try{
                    String type=mime(name);
                    Map<String,String> headers=new HashMap<>();
                    headers.put("X-Content-Type-Options","nosniff");
                    headers.put("Cache-Control","no-store");
                    if(type.equals("text/html"))headers.put("Content-Security-Policy","default-src 'self' blob: data:; script-src 'self' blob: 'wasm-unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self' blob: data: https://api.github.com https://avatars.githubusercontent.com; img-src 'self' blob: data: https://avatars.githubusercontent.com; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'");
                    return new WebResourceResponse(type,type.startsWith("text/")||type.contains("json")?"UTF-8":null,200,"OK",headers,getAssets().open(asset));
                }catch(IOException ignored){return missing();}
            }
            @Override public boolean onRenderProcessGone(WebView v,RenderProcessGoneDetail detail){
                releasePipe();
                ((ViewGroup)v.getParent()).removeView(v);
                v.destroy();page=null;
                Toast.makeText(GameActivity.this,"Trình đồ họa đã dừng. Hãy mở lại game.",Toast.LENGTH_LONG).show();
                finish();return true;
            }
        });
        new Thread(()->{
            try(InputStream input=getAssets().open("index.json")){
                BufferedReader reader=new BufferedReader(new InputStreamReader(input,"UTF-8"));
                StringBuilder b=new StringBuilder();char[] part=new char[16384];int n;
                while((n=reader.read(part))!=-1)b.append(part,0,n);
                JSONObject map=new JSONObject(b.toString());
                Map<String,String> index=new HashMap<>();
                Iterator<String> it=map.keys();while(it.hasNext()){String k=it.next();index.put(k,map.getString(k));}
                files=Collections.unmodifiableMap(index);
                runOnUiThread(()->{if(page!=null&&!isFinishing()){starting=false;page.loadUrl(HOME);}});
            }catch(Exception e){runOnUiThread(()->{Toast.makeText(this,"Không đọc được dữ liệu game",Toast.LENGTH_LONG).show();finish();});}
        },"MU-assets").start();
    }
    private static boolean local(Uri u){return "https".equals(u.getScheme())&&"muss2.invalid".equals(u.getAuthority());}
    private static WebResourceResponse missing(){return new WebResourceResponse("text/plain","UTF-8",404,"Missing",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));}
    private static String mime(String path){
        String ext=path.substring(path.lastIndexOf('.')+1).toLowerCase(Locale.ROOT);
        switch(ext){
            case "html":return "text/html";case "js":case "mjs":return "text/javascript";case "css":return "text/css";
            case "json":case "webmanifest":return "application/json";case "txt":return "text/plain";
            case "wasm":return "application/wasm";case "glb":return "model/gltf-binary";case "webp":return "image/webp";
            case "woff2":return "font/woff2";case "woff":return "font/woff";case "svg":return "image/svg+xml";
            default:String t=MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);return t==null?"application/octet-stream":t;
        }
    }
    private void releasePipe(){if(pipe!=null){pipe.dispose();pipe=null;}}
    @Override public void onBackPressed(){
        if(starting||page==null||HOME.equals(page.getUrl())){finish();return;}
        new AlertDialog.Builder(this).setTitle("Rời trò chơi?").setMessage("Phiên hiện tại sẽ ngắt kết nối.")
          .setNegativeButton("Chơi tiếp",null).setPositiveButton("Về menu",(d,i)->{releasePipe();page.loadUrl(HOME);}).show();
    }
    @Override protected void onResume(){super.onResume();if(page!=null)page.onResume();}
    @Override protected void onPause(){if(page!=null)page.onPause();super.onPause();}
    @Override protected void onDestroy(){releasePipe();if(page!=null){page.stopLoading();page.destroy();page=null;}super.onDestroy();}
}
