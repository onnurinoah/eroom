// 시험용 가짜 SFU: Cloudflare Realtime 과 같은 주소와 답 모양으로, 실제 WebRTC 연결을 맺는다.
const http=require('http'),w=require('@roamhq/wrtc');const S=new Map();let n=0;const log=[];
const gather=pc=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,1500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}})});
const srv=http.createServer(async(q,res)=>{let b='';for await(const c of q)b+=c;const d=b?JSON.parse(b):{};const out=(c,o)=>{res.writeHead(c,{'content-type':'application/json'});res.end(JSON.stringify(o))};
 try{if(q.headers.authorization!=='Bearer test-token')return out(401,{errorCode:'unauthorized'});const u=q.url;log.push(q.method+' '+u.replace(/s\d+/,'S'));
 if(u==='/log')return out(200,log);
 if(/sessions\/new$/.test(u)){const id='s'+(++n);S.set(id,{pc:new w.RTCPeerConnection(),tr:{},busy:false,mids:{}});return out(201,{sessionId:id})}
 const m=/sessions\/([^/]+)\/(.+)$/.exec(u),s=S.get(m[1]);if(!s)return out(404,{errorCode:'session_not_found'});
 if(m[2]==='tracks/new'){if(s.offered)return out(409,{errorCode:'renegotiation_pending'});
  if(d.sessionDescription){await s.pc.setRemoteDescription(d.sessionDescription);const a=await s.pc.createAnswer();await s.pc.setLocalDescription(a);await gather(s.pc);for(const t of d.tracks)s.tr[t.trackName]=s.pc.getTransceivers().find(x=>x.mid===t.mid).receiver.track;return out(200,{sessionDescription:{type:'answer',sdp:s.pc.localDescription.sdp},tracks:d.tracks})}
  const tr=[];for(const t of d.tracks){const p=S.get(t.sessionId),k=p&&p.tr[t.trackName];if(!k||p.pc.connectionState!=='connected'){tr.push({...t,errorCode:'not_found_track_error'});continue}const x=s.pc.addTransceiver(k,{direction:'sendonly'});tr.push({sessionId:t.sessionId,trackName:t.trackName,x})}
  if(!tr.some(t=>t.x))return out(200,{requiresImmediateRenegotiation:false,tracks:tr});
  const o=await s.pc.createOffer();await s.pc.setLocalDescription(o);await gather(s.pc);s.offered=true;return out(200,{requiresImmediateRenegotiation:true,sessionDescription:{type:'offer',sdp:s.pc.localDescription.sdp},tracks:tr.map(({x,...t})=>x?{...t,mid:x.mid}:t)})}
 if(m[2]==='renegotiate'){if(!s.offered)return out(409,{errorCode:'no_offer'});await s.pc.setRemoteDescription(d.sessionDescription);s.offered=false;return out(200,{})}
 if(m[2]==='tracks/close'){for(const t of d.tracks){const x=s.pc.getTransceivers().find(x=>x.mid===t.mid);if(x)await x.sender.replaceTrack(null)}return out(200,{tracks:d.tracks})}
 out(404,{errorCode:'nope'})}catch(e){console.error('mock',e.message);out(500,{errorCode:'mock_'+e.message.slice(0,40)})}});
srv.listen(8799,()=>console.log('mock sfu'));
