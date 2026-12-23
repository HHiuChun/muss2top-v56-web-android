package vn.muss2top.v56.test;

import android.util.Base64;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import java.net.*;
import java.util.*;
import java.io.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import android.os.Handler;
import android.os.Looper;

/** The port belongs to a single top-level local page. No listener or externally selected hosts. */
final class GamePipe {
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final Map<Integer,Link> links = new HashMap<>();
    private final WebMessagePort port;
    private boolean disposed;
    GamePipe(WebMessagePort p) {
        port=p;
        port.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort channel, WebMessage message) {
                if(disposed) return;
                String m=message.getData();
                if(m==null || m.length()>87500) { dispose(); return; }
                String[] a=m.split(":",3);
                if(a.length!=3) return;
                try {
                    int id=Integer.parseInt(a[1]);
                    if(id<=0) return;
                    Link link=links.get(id);
                    if("open".equals(a[0])) {
                        int target=Integer.parseInt(a[2]);
                        if(link!=null) return;
                        if(links.size()>=6 || (target!=44405 && target!=55901 && target!=55902)) {
                            post("close:"+id+":error");return;
                        }
                        link=new Link(id,target);
                        links.put(id,link);
                        link.connect();
                    } else if(link!=null) {
                        switch(a[0]) {
                          case "close": link.stop(false); break;
                          case "ack": link.ack(Integer.parseInt(a[2])); break;
                          case "data": link.write(Base64.decode(a[2],Base64.NO_WRAP)); break;
                          default: link.stop(true);
                        }
                    }
                } catch(IllegalArgumentException e) { dispose(); }
            }
        });
    }
    void dispose() {
        if(disposed)return;
        disposed=true;
        for(Link link:new ArrayList<>(links.values()))link.stop(false);
        links.clear();port.close();
    }
    private void post(String message) {
        if(disposed)return;
        try{port.postMessage(new WebMessage(message));}
        catch(IllegalStateException e){dispose();}
    }
    private final class Link {
        final int id,target;
        final Socket socket=new Socket();
        final AtomicBoolean stopped=new AtomicBoolean();
        final AtomicInteger sent=new AtomicInteger(),pending=new AtomicInteger();
        final ExecutorService writer=Executors.newSingleThreadExecutor();
        Link(int id,int target){this.id=id;this.target=target;}
        void connect(){
            new Thread(()->{
                try {
                    socket.connect(new InetSocketAddress("160.30.161.189",target),6000);
                    socket.setTcpNoDelay(true);
                    socket.setSoTimeout(300000);
                    InputStream input=socket.getInputStream();
                    ui.post(()->{if(links.get(id)==this)post("open:"+id+":");});
                    byte[] bytes=new byte[16384];
                    while(!stopped.get()){
                        int n=input.read(bytes);
                        if(n<0)break;
                        if(pending.addAndGet(n)>1048576)throw new IOException("queue");
                        String data=Base64.encodeToString(bytes,0,n,Base64.NO_WRAP);
                        ui.post(()->{if(links.get(id)==this)post("data:"+id+":"+data);});
                    }
                    stop(false);
                }catch(IOException|SecurityException ex){stop(true);}
            },"MU-reader").start();
        }
        void ack(int n){
            if(n<=0||n>16384||pending.addAndGet(-n)<0)stop(true);
        }
        void write(final byte[] bytes){
            if(stopped.get())return;
            if(bytes.length<1||bytes.length>65536||sent.addAndGet(bytes.length)>1048576){stop(true);return;}
            try {
                writer.execute(()->{
                    if(stopped.get())return;
                    try{
                        socket.getOutputStream().write(bytes);
                        sent.addAndGet(-bytes.length);
                        ui.post(()->{if(links.get(id)==this)post("written:"+id+":"+bytes.length);});
                    }catch(IOException ex){stop(true);}
                });
            }catch(RejectedExecutionException ex){stop(true);}
        }
        void stop(boolean error){
            if(!stopped.compareAndSet(false,true))return;
            try{socket.close();}catch(IOException ignored){}
            writer.shutdownNow();
            ui.post(()->{
                if(links.get(id)!=this)return;
                links.remove(id);
                post("close:"+id+":"+(error?"error":"end"));
            });
        }
    }
}
