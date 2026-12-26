// JAPAN FREE Walking：頁尾「意見回饋」。
// 填一段話（最多 1000 字）和選填暱稱，透過 jfw_feedback 函式存進 Supabase 的 jfw.feedback（supabase/011_feedback.sql）。
// 公開金鑰只能寫、不能讀；同一個網路 1 小時 5 則、24 小時 20 則。
(function(){
'use strict';
const CFG=window.JFW_CONFIG||{};
if(!CFG.supabaseUrl||!CFG.supabaseKey)return;
const URL_=String(CFG.supabaseUrl).replace(/\/+$/,''),KEY=String(CFG.supabaseKey);
const foot=document.querySelector('footer');if(!foot)return;
const ERR={fb_empty:'請寫幾個字再送出。',fb_long:'最多 1000 字，請刪短一點。',bad_nickname:'暱稱最多 20 個字。',
 fb_too_many:'這個網路今天送了太多則，晚點再試。',fb_busy:'今天收到的意見太多了，明天再試。',network:'送不出去，請檢查網路後再試。'};

const st=document.createElement('style');
st.textContent='#fbBtn{margin-left:8px;min-height:32px;padding:0 12px;font-size:13px;border-radius:999px}'+
 '#fbDlg{border:0;border-radius:16px;padding:0;width:min(520px,calc(100% - 24px));background:var(--bg);color:var(--ink);box-shadow:0 10px 40px rgba(0,0,0,.3)}'+
 '#fbDlg::backdrop{background:rgba(0,0,0,.35)}#fbDlg form{display:flex;flex-direction:column;gap:8px;padding:16px}'+
 '#fbDlg h3{margin:0;font-size:18px}#fbDlg textarea{width:100%;min-height:140px;font-size:16px;resize:vertical;box-sizing:border-box}'+
 '#fbDlg input{width:100%;font-size:16px;box-sizing:border-box}#fbDlg .row{display:flex;gap:8px;justify-content:flex-end}'+
 '#fbDlg .cnt{font-size:12px;color:var(--mute);text-align:right;margin-top:-4px}#fbMsg{font-size:14px;margin:0}#fbMsg.bad{color:var(--red)}#fbMsg:empty{display:none}';
document.head.appendChild(st);

const btn=document.createElement('button');btn.type='button';btn.id='fbBtn';btn.textContent='意見回饋';
foot.appendChild(btn);

const dlg=document.createElement('dialog');dlg.id='fbDlg';dlg.setAttribute('aria-labelledby','fbH');
dlg.innerHTML='<form novalidate>'+
 '<h3 id="fbH">意見回饋</h3>'+
 '<p class="note" style="margin:0">好用、不好用、想要什麼功能、哪裡壞了都可以說。只有網站主人看得到。</p>'+
 '<label for="fbText">想說的話</label><textarea id="fbText" maxlength="1000" placeholder="例如：希望可以加京都"></textarea>'+
 '<div class="cnt"><span id="fbCnt">0</span> / 1000</div>'+
 '<label for="fbNick">暱稱（可不填）</label><input id="fbNick" maxlength="20" autocomplete="nickname">'+
 '<p id="fbMsg" role="status"></p>'+
 '<div class="row"><button type="button" id="fbCancel">取消</button><button type="submit" class="pri" id="fbSend">送出</button></div>'+
 '</form>';
document.body.appendChild(dlg);
const $=i=>document.getElementById(i);
const msg=(t,bad)=>{const m=$('fbMsg');m.textContent=t||'';m.className=bad?'bad':''};
const close=()=>{try{dlg.close()}catch(e){dlg.removeAttribute('open')}};
let busy=false;

btn.onclick=()=>{
 msg('');$('fbSend').disabled=false;$('fbSend').textContent='送出';
 if(!$('fbNick').value){try{const g=JSON.parse(localStorage.getItem('jfw-groups')||'null');const n=g&&g.list&&Object.values(g.list)[0];if(n&&n.nick)$('fbNick').value=n.nick}catch(e){}}
 try{dlg.showModal()}catch(e){dlg.setAttribute('open','')}
 setTimeout(()=>$('fbText').focus(),50);
};
$('fbCancel').onclick=close;
dlg.addEventListener('click',e=>{if(e.target===dlg)close()});
$('fbText').addEventListener('input',()=>{$('fbCnt').textContent=[...$('fbText').value].length});
dlg.querySelector('form').addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;
 const text=$('fbText').value.trim(),nick=$('fbNick').value.trim();
 if([...text].length<2){msg(ERR.fb_empty,1);return}
 if([...text].length>1000){msg(ERR.fb_long,1);return}
 busy=true;$('fbSend').disabled=true;msg('送出中…');
 try{
  const h={'Content-Type':'application/json',apikey:KEY};if(/^eyJ/.test(KEY))h.Authorization='Bearer '+KEY;
  let r;try{r=await fetch(URL_+'/rest/v1/rpc/jfw_feedback',{method:'POST',headers:h,body:JSON.stringify({p_message:text,p_nickname:nick||null,p_version:(typeof VERSION!='undefined'?VERSION:($('ver')&&$('ver').textContent)||null)})})}catch(x){throw new Error('network')}
  const d=await r.json().catch(()=>null);
  if(!r.ok)throw new Error('network');
  if(d&&d.error)throw new Error(d.error);
  $('fbText').value='';$('fbCnt').textContent='0';
  msg('收到了，謝謝你！');$('fbSend').textContent='已送出';
  setTimeout(()=>{if(dlg.open)close()},1600);
 }catch(x){msg(ERR[x.message]||ERR.network,1);$('fbSend').disabled=false}
 finally{busy=false}
});
})();
