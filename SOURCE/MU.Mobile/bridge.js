import { legacyTransport } from '../MU.Web/tools/muss2/legacy_transport';
import { acceptsTarget } from '../MU.Web/tools/muss2/gateway_policy';

// Only the fixed local origin can receive the single-use native port. No global native interface.
const options = __ENDPOINTS__;
const remote = options.gameServers;
const allowed = [{host: options.connectServerHost, port: options.connectServerPort}, ...remote];
const wire = legacyTransport(options.legacyTransport.customerName,options.legacyTransport.serial);
const sockets = new Map();
let sequence = 0, channel;
const pending = [];
function send(value) {
  if (channel) channel.postMessage(value);
  else if (pending.length < 16) pending.push(value);
  else throw new Error('Bridge unavailable');
}
function binary(a) {
  let s = '';
  for(let i=0;i<a.length;i+=8192) s+=String.fromCharCode(...a.subarray(i,i+8192));
  return btoa(s);
}
function receive(event) {
  const [action,key,value] = event.data.split(':',3);
  const s = sockets.get(Number(key));
  if (!s) return;
  if (action==='open' && s.readyState===0) {
    s.readyState=1;
    s.fire(new Event('open'));
  } else if (action==='data' && s.readyState===1) {
    const b = atob(value);
    const a = new Uint8Array(b.length);
    for (let n=0;n<b.length;n++) a[n]=b.charCodeAt(n);
    send('ack:'+key+':'+a.length);
    s.fire(new MessageEvent('message',{ data:(s.game ? wire.decode(a) : a).buffer, origin:location.origin }));
  } else if (action==='written') s.bufferedAmount=Math.max(0,s.bufferedAmount-Number(value));
  else if (action==='close') s.finish(value==='error');
}
window.addEventListener('message',event=>{
  if (event.data!=='muss2-port-v1'||channel||!event.ports?.length||event.source!==null) return;
  channel=event.ports[0];
  channel.onmessage=receive;
  for (const value of pending.splice(0)) channel.postMessage(value);
});
class MobileSocket extends EventTarget {
  static CONNECTING=0;static OPEN=1;static CLOSING=2;static CLOSED=3;
  CONNECTING=0;OPEN=1;CLOSING=2;CLOSED=3;
  readyState=0;bufferedAmount=0;binaryType='arraybuffer';extensions='';protocol='';
  constructor(address) {
    super();
    const u=new URL(address);
    const host=u.searchParams.get('host'), port=u.searchParams.get('port');
    if (u.origin!=='wss://muss2.invalid'||u.pathname!=='/'||!acceptsTarget(allowed,host,port)||sockets.size>=6) throw new DOMException('Địa chỉ không được cấu hình','SecurityError');
    this.url=u.href;
    this.game=acceptsTarget(remote,host,port);
    this.id=++sequence;
    sockets.set(this.id,this);
    send('open:'+this.id+':'+port);
    this.timer=setTimeout(()=>{if (this.readyState===0) { send('close:'+this.id+':'); this.finish(true); }},12000);
  }
  fire(e) { this.dispatchEvent(e); this['on'+e.type]?.(e); }
  send(value) {
    if (this.readyState!==1) throw new DOMException('Socket closed','InvalidStateError');
    const a=ArrayBuffer.isView(value)?new Uint8Array(value.buffer,value.byteOffset,value.byteLength):new Uint8Array(value);
    if (!a.length||a.length>65536||this.bufferedAmount+a.length>1048576) {this.close();return;}
    this.bufferedAmount+=a.length;
    send('data:'+this.id+':'+binary(this.game?wire.encode(a):a));
  }
  close() {
    if (this.readyState>=2) return;
    this.readyState=2;send('close:'+this.id+':');
    queueMicrotask(()=>this.finish(false));
  }
  finish(failed) {
    if (!sockets.delete(this.id)) return;
    clearTimeout(this.timer);
    this.readyState=3;
    if(failed)this.fire(new ErrorEvent('error',{message:'Không thể kết nối máy chủ'}));
    this.fire(new CloseEvent('close',{code:failed?1006:1000,wasClean:!failed}));
  }
}
window.WebSocket=MobileSocket;
window.addEventListener('pagehide',()=>{for(const s of sockets.values())s.close();});
