// Admin - Loan ID + Face Photo + Profile ID in 3 SEPARATE places
let currentTab='pending', pendingAction=null, pwdAttempts=0;
let allLoans=[], allWithdrawals=[], allBankUsers=[], allRepayments=[], allIDVerifs=[];
let pendingReject=null, pendingAdjust=null, approvingIds=new Set();
let currentIDUrl=null, currentSelfieUrl=null, currentProfileUrl=null;
const ADMIN_PASSWORD=localStorage.getItem('nexvera_admin_password')||'admin123';
const FX_TO_USD={USD:1,NGN:1550,ZAR:18.5,EUR:0.92,GBP:0.79,GHS:15,KES:130,INR:83,CAD:1.36,AUD:1.52,AED:3.67,BRL:5.0,CNY:7.2,EGP:48,PHP:56,PKR:278,BDT:110,TZS:2600,UGX:3800,ZMW:27,ZWL:6500,AFN:71,ALL:92,DZD:132};
function toUSD(a,c){return Number(a||0)/(FX_TO_USD[c]||1);}
function fmtUSD(n){return '$'+Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});}
function fmt(n,c){return symFor(c)+Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});}
function symFor(cur){if(cur==='NGN')return '₦';if(cur==='GBP')return '£';if(cur==='EUR')return '€';if(cur==='GHS')return 'GH₵';if(cur==='KES')return 'KSh';if(cur==='ZAR')return 'R';if(cur==='INR')return '₹';return '$';}
function showMsg(m,e){let t=document.getElementById('toast');t.textContent=m;t.style.background=e?'#ef4444':'#22c55e';t.style.color=e?'#fff':'#000';t.style.display='block';clearTimeout(window._t);window._t=setTimeout(()=>t.style.display='none',4000);}
// --- PLACE 1: LOAN ID (from Apply) ---
function viewIDPhoto(url,name){
  if(!url) return showMsg('No Loan ID photo yet',true);
  currentIDUrl=url;
  document.getElementById('idViewerTitle').textContent='🪪 Loan ID - '+(name||'');
  document.getElementById('idViewerSub').textContent='FROM APPLY PAGE - Loan ID for this loan.';
  document.getElementById('idViewerImg').src=url;
  document.getElementById('idOverlay').style.display='flex';
}
function closeIDViewer(){currentIDUrl=null;document.getElementById('idOverlay').style.display='none';}
function openIDFull(){if(currentIDUrl) window.open(currentIDUrl,'_blank');}
// --- PLACE 2: FACE PHOTO (from Apply, after email verify) ---
function viewSelfiePhoto(url,name){
  if(!url) return showMsg('No Face Photo yet',true);
  currentSelfieUrl=url;
  document.getElementById('selfieViewerTitle').textContent='👤 Face Photo - '+(name||'');
  document.getElementById('selfieViewerSub').textContent='FROM APPLY PAGE - Face selfie taken AFTER email verification. Compare face with Loan ID.';
  document.getElementById('selfieViewerImg').src=url;
  document.getElementById('selfieOverlay').style.display='flex';
}
function closeSelfieViewer(){currentSelfieUrl=null;document.getElementById('selfieOverlay').style.display='none';}
function openSelfieFull(){if(currentSelfieUrl) window.open(currentSelfieUrl,'_blank');}
// --- PLACE 3: PROFILE ID (from Profile page) ---
function viewProfileIDPhoto(url,name){
  if(!url) return showMsg('No Profile ID photo yet',true);
  currentProfileUrl=url;
  document.getElementById('profileViewerTitle').textContent='🪪 Profile ID - '+(name||'');
  document.getElementById('profileViewerSub').textContent='FROM PROFILE PAGE - Separate from Loan ID. User is locked as Done until you re-open it.';
  document.getElementById('profileViewerImg').src=url;
  document.getElementById('profileOverlay').style.display='flex';
}
function closeProfileViewer(){currentProfileUrl=null;document.getElementById('profileOverlay').style.display='none';}
function openProfileFull(){if(currentProfileUrl) window.open(currentProfileUrl,'_blank');}
window.viewIDPhoto=viewIDPhoto; window.closeIDViewer=closeIDViewer; window.openIDFull=openIDFull;
window.viewSelfiePhoto=viewSelfiePhoto; window.closeSelfieViewer=closeSelfieViewer; window.openSelfieFull=openSelfieFull;
window.viewProfileIDPhoto=viewProfileIDPhoto; window.closeProfileViewer=closeProfileViewer; window.openProfileFull=openProfileFull;
document.addEventListener('click',e=>{
  const o1=document.getElementById('idOverlay'); if(o1&&e.target===o1) closeIDViewer();
  const o2=document.getElementById('selfieOverlay'); if(o2&&e.target===o2) closeSelfieViewer();
  const o3=document.getElementById('profileOverlay'); if(o3&&e.target===o3) closeProfileViewer();
});
async function loadData(){
  const el=document.getElementById('content');
  if(typeof supabase==='undefined'||!supabase){el.innerHTML='<p style="text-align:center;color:#ef4444">Supabase not loaded</p>';return;}
  try{const {data}=await supabase.from('loan_applications').select('*').order('created_at',{ascending:false}); allLoans=data||[];}catch(e){allLoans=[];}
  try{const {data}=await supabase.from('loan_withdrawals').select('*').order('created_at',{ascending:false}); allWithdrawals=data||[];}catch(e){allWithdrawals=[];}
  try{const {data}=await supabase.from('loan_bank_users').select('*'); allBankUsers=data||[];}catch(e){allBankUsers=[];}
  try{const {data}=await supabase.from('loan_repayments').select('*').eq('status','paid'); allRepayments=data||[];}catch(e){allRepayments=[];}
  try{const {data,error}=await supabase.from('id_verifications').select('*').order('created_at',{ascending:false}); if(error) console.log('id_verifications load error',error.message); allIDVerifs=data||[];}catch(e){allIDVerifs=[];}
  render();
}
function showTab(tab,btn){currentTab=tab;document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));if(btn)btn.classList.add('active');render();}
function userTotals(uid,email){
  const bank=allBankUsers.find(b=>b.user_id===uid||b.email===email);
  const given=allLoans.filter(l=>(l.user_id===uid||l.user_email===email)&&l.status==='approved').reduce((s,l)=>s+Number(l.amount||0),0);
  const repaid=allRepayments.filter(r=>r.user_id===uid).reduce((s,r)=>s+Number(r.amount||0),0);
  return {bank,given,repaid,balance:bank?Number(bank.balance||0):0};
}
function render(){
  document.getElementById('sTotal').textContent=allLoans.length;
  document.getElementById('sPending').textContent=allLoans.filter(l=>l.status==='pending').length;
  document.getElementById('sApproved').textContent=allLoans.filter(l=>l.status==='approved').length;
  document.getElementById('sValue').textContent=allWithdrawals.filter(w=>w.status==='pending').length;
  const g=allLoans.filter(l=>l.status==='approved').reduce((s,l)=>s+toUSD(l.amount,l.currency),0);
  const r=allRepayments.reduce((s,rep)=>{const loan=allLoans.find(l=>String(l.id)===String(rep.loan_id));return s+toUSD(rep.amount,loan?loan.currency:'USD');},0);
  document.getElementById('sGiven').textContent=fmtUSD(g);
  document.getElementById('sRepaid').textContent=fmtUSD(r);
  if(currentTab==='settings'){loadSettings();return;}
  if(currentTab==='withdrawals'){renderWithdrawals();return;}
  if(currentTab==='idverifications'){renderIDVerifications();return;}
  let filtered=allLoans;
  if(currentTab==='pending') filtered=allLoans.filter(l=>l.status==='pending');
  if(currentTab==='approved') filtered=allLoans.filter(l=>l.status==='approved');
  if(currentTab==='rejected') filtered=allLoans.filter(l=>l.status==='rejected');
  const el=document.getElementById('content');
  if(!filtered.length){el.innerHTML='<p style="text-align:center;color:#94a3b8;margin:20px auto">No loans in this tab yet.</p>';return;}
  el.innerHTML=filtered.map(l=>{
    const color=l.status==='pending'?'#facc15':l.status==='approved'?'#22c55e':'#ef4444';
    const t=userTotals(l.user_id,l.user_email);
    const isApp=approvingIds.has(String(l.id));
    const safeName=(l.name||'').replace(/'/g,"");
    const emailBadge=l.email_verified ? `<span style="color:#22c55e">✉️ Email: Verified ✅</span>` : `<span style="color:#facc15">✉️ Email: Not Verified / Old Loan</span>`;
    const photoRow=`<div class="photo-row"><div class="photo-box"><b>🪪 LOAN ID</b>${l.id_photo_url ? `<img src="${l.id_photo_url}" onclick="viewIDPhoto('${l.id_photo_url}','${safeName}')">` : `<span>No Loan ID</span>`}<span>From Apply Page - Tap to open</span></div><div class="photo-box"><b>👤 FACE PHOTO</b>${l.selfie_url ? `<img src="${l.selfie_url}" onclick="viewSelfiePhoto('${l.selfie_url}','${safeName}')">` : `<span>No Face Photo</span>`}<span>After Email Verify - Tap to open</span></div></div>`;
    return `<div class="card"><b>${l.name} • ${fmt(l.amount,l.currency)} ${l.currency} • <span style="color:${color}">${(l.status||'').toUpperCase()}</span></b><div class="meta">Email: ${l.user_email} • ${emailBadge}<br>Phone: ${l.phone}<br>Country: ${l.country} • ID: ${l.id_type||'-'} • ID No: ${l.id_number||'-'}<br>Score: <b style="color:#fff">${l.score}</b> • Total Repay: ${fmt(l.total_repay,l.currency)} • ${l.months} Months<br>${new Date(l.created_at).toLocaleString()}<br>${l.reject_reason?'Reason: '+l.reject_reason:''}</div>${photoRow}<div style="background:#0a0f1e;border-radius:10px;padding:10px;font-size:12px;line-height:1.8;margin:8px 0">💰 Balance: ${fmt(t.balance,l.currency)} | 📤 Given: ${fmt(t.given,l.currency)} | ✅ Repaid: ${fmt(t.repaid,l.currency)}</div><div style="display:flex;flex-wrap:wrap;gap:8px">${l.status==='pending'?`<button class="approve" ${isApp?'disabled style="opacity:.6"':''} onclick="approveLoan('${l.id}',this)">${isApp?'⏳ Approving...':'Approve'}</button><button class="reject" onclick="rejectLoan('${l.id}')">Reject</button>`:''}<button class="small" onclick="openAdjustModal('${l.user_id}','${l.user_email}','${l.name}','${l.currency}')">⚖️ Adjust Balance</button></div></div>`;
  }).join('');
}
function renderIDVerifications(){
  const el=document.getElementById('content');
  if(!allIDVerifs.length){el.innerHTML='<p style="text-align:center;color:#94a3b8;margin:20px auto">No Profile IDs yet.<br>Profile IDs from <b>Profile page</b> go here ONLY.<br>Loan IDs from <b>Apply page</b> stay in Pending / All Loans tabs.<br><br>If user sent ID but you see empty here, run this SQL in Supabase:<br><b>ALTER TABLE id_verifications DISABLE ROW LEVEL SECURITY;</b></p>';return;}
  el.innerHTML=allIDVerifs.map(v=>{
    const color=v.status==='pending'?'#facc15':v.status==='approved'?'#22c55e':v.status==='needs_resubmit'?'#f97316':'#ef4444';
    const label=v.status==='needs_resubmit'?'RE-OPENED - WAITING FOR NEW UPLOAD':(v.status||'pending').toUpperCase();
    const safeName=(v.name||'').replace(/'/g,"");
    return `<div class="card"><b>🪪 ${v.name||'Unknown'} • <span style="color:${color}">${label}</span> • Profile ID (from Profile Page)</b><div class="meta">Email: ${v.email||'-'}<br>User ID: ${v.user_id||'-'}<br>${new Date(v.created_at).toLocaleString()}</div><div class="photo-row"><div class="photo-box"><b>🪪 PROFILE ID</b>${v.id_photo_url ? `<img src="${v.id_photo_url}" onclick="viewProfileIDPhoto('${v.id_photo_url}','${safeName}')">` : `<span>No Photo</span>`}<span>From Profile Page - Tap to open</span></div></div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px"><button class="small" style="background:#38bdf8;color:#000" onclick="viewProfileIDPhoto('${v.id_photo_url}','${safeName}')">👁️ View Profile ID</button><button class="approve" onclick="approveIDVerif('${v.id}')">✅ Verify Profile ID</button><button class="reject" onclick="rejectIDVerif('${v.id}')">❌ Reject Profile ID</button><button class="small" style="background:#facc15;color:#000" onclick="reopenIDVerif('${v.id}')">🔓 Request New ID (Re-open for User)</button></div></div>`;
  }).join('');
}
function approveIDVerif(id){askPassword('Verify this Profile ID? User will stay Done + Locked as Verified.',async()=>{const {error}=await supabase.from('id_verifications').update({status:'approved'}).eq('id',id);if(error)return showMsg('Verify failed: '+error.message,true);showMsg('Profile ID Verified ✅ - User stays Done + Locked');await loadData();});}
function rejectIDVerif(id){askPassword('Reject this Profile ID? Upload will re-open for user.',async()=>{const {error}=await supabase.from('id_verifications').update({status:'rejected'}).eq('id',id);if(error)return showMsg('Reject failed: '+error.message,true);showMsg('Profile ID Rejected - Upload re-opened for user');await loadData();});}
function reopenIDVerif(id){askPassword('Re-open ID upload for this user? User will see upload again on Profile.',async()=>{const {error}=await supabase.from('id_verifications').update({status:'needs_resubmit'}).eq('id',id);if(error)return showMsg('Re-open failed: '+error.message,true);showMsg('ID re-opened ✅ User can now upload again');await loadData();});}
window.approveIDVerif=approveIDVerif; window.rejectIDVerif=rejectIDVerif; window.reopenIDVerif=reopenIDVerif;
function renderWithdrawals(){
  const el=document.getElementById('content');
  if(!allWithdrawals.length){el.innerHTML='<p style="text-align:center;color:#94a3b8">No withdrawals yet.</p>';return;}
  el.innerHTML=allWithdrawals.map(w=>{const c=w.status==='pending'?'#facc15':w.status==='approved'?'#22c55e':'#ef4444';return `<div class="card"><b>${w.user_name} • ${fmt(w.amount,w.currency)} • <span style="color:${c}">${w.status.toUpperCase()}</span></b><div class="meta">Email: ${w.user_email}<br>Bank: ${w.bank} • Acct: ${w.account_number}<br>${new Date(w.created_at).toLocaleString()}</div>${w.status==='pending'?`<button class="approve" onclick="approveWithdrawal('${w.id}')">Approve - Send Money</button><button class="reject" onclick="rejectWithdrawal('${w.id}')">Reject</button>`:''}</div>`;}).join('');
}
function openAdjustModal(uid,email,name,currency){const t=userTotals(uid,email);pendingAdjust={userId:uid,email,name,currency,bank:t.bank};document.getElementById('adjustDesc').innerHTML=`For <b>${name}</b> (${email})<br>Current Balance: <b>${fmt(t.balance,currency)}</b>`;document.getElementById('adjustAmt').value='';document.getElementById('adjustReason').value='';document.getElementById('adjustOverlay').style.display='flex';}
function closeAdjustModal(){pendingAdjust=null;document.getElementById('adjustOverlay').style.display='none';}
async function confirmAdjust(){const amt=Number(document.getElementById('adjustAmt').value);const reason=document.getElementById('adjustReason').value.trim();if(!amt||amt===0)return showMsg('Enter amount',true);if(!reason)return showMsg('Enter reason',true);if(!pendingAdjust||!pendingAdjust.bank)return showMsg('Bank user not found',true);const nb=Number(pendingAdjust.bank.balance||0)+amt;if(nb<0)return showMsg('Balance cannot go below 0',true);const {error}=await supabase.from('loan_bank_users').update({balance:nb}).eq('id',pendingAdjust.bank.id);if(error)return showMsg('Adjust failed: '+error.message,true);showMsg('Balance adjusted');closeAdjustModal();await loadData();}
window.openAdjustModal=openAdjustModal;window.closeAdjustModal=closeAdjustModal;window.confirmAdjust=confirmAdjust;
function askPassword(d,fn){pendingAction=fn;document.getElementById('pwdDesc').innerText=d;document.getElementById('pwdInput').value='';document.getElementById('pwdErr').style.display='none';document.getElementById('pwdOverlay').classList.add('show');setTimeout(()=>document.getElementById('pwdInput').focus(),100);}
function closePwdModal(){pendingAction=null;document.getElementById('pwdOverlay').classList.remove('show');}
function confirmPwd(){const e=document.getElementById('pwdInput').value.trim();if(!e){document.getElementById('pwdErr').innerText='Enter password';document.getElementById('pwdErr').style.display='block';return;}if(e!==ADMIN_PASSWORD){pwdAttempts++;if(pwdAttempts>=3){closePwdModal();showMsg('Too many wrong attempts',true);pwdAttempts=0;return;}document.getElementById('pwdErr').innerText='Wrong password! '+pwdAttempts+'/3';document.getElementById('pwdErr').style.display='block';return;}pwdAttempts=0;const fn=pendingAction;closePwdModal();if(fn)fn();}
window.closePwdModal=closePwdModal;window.confirmPwd=confirmPwd;
function openReasonModal(type,id,name){pendingReject={type,id};document.getElementById('reasonDesc').innerText=type==='loan'?`Reject Loan for ${name||''}`:`Reject Withdrawal`;document.getElementById('reasonInput').value='';document.getElementById('reasonErr').style.display='none';document.getElementById('reasonOverlay').classList.add('show');}
function closeReasonModal(){pendingReject=null;document.getElementById('reasonOverlay').classList.remove('show');}
function confirmReason(){const reason=document.getElementById('reasonInput').value.trim();if(!reason){document.getElementById('reasonErr').innerText='Enter rejection reason';document.getElementById('reasonErr').style.display='block';return;}const r=pendingReject;closeReasonModal();if(!r)return;if(r.type==='loan'){const loan=allLoans.find(l=>String(l.id)===String(r.id));askPassword(`Reject Loan for ${loan?.name}`,async()=>{const {error}=await supabase.from('loan_applications').update({status:'rejected',reject_reason:reason}).eq('id',r.id);if(error)return showMsg('Reject failed: '+error.message,true);showMsg('Loan Rejected');await loadData();});}else{askPassword('Reject Withdrawal?',async()=>{const {error}=await supabase.from('loan_withdrawals').update({status:'rejected',reject_reason:reason}).eq('id',r.id);if(error)return showMsg('Reject failed: '+error.message,true);showMsg('Withdrawal Rejected');await loadData();});}}
window.closeReasonModal=closeReasonModal;window.confirmReason=confirmReason;
function approveLoan(id,btn){const loan=allLoans.find(l=>String(l.id)===String(id));if(!loan)return;if(loan.status!=='pending'){showMsg('Already '+loan.status,true);return;}if(approvingIds.has(String(id)))return;askPassword(`Approve Loan for ${loan.name} - ${fmt(loan.amount,loan.currency)}`,async()=>{approvingIds.add(String(id));if(btn){btn.disabled=true;btn.textContent='⏳ Approving...';}render();try{const {data:fresh}=await supabase.from('loan_applications').select('status').eq('id',id).single();if(fresh&&fresh.status!=='pending'){showMsg('Already approved before',true);approvingIds.delete(String(id));await loadData();return;}const {error}=await supabase.from('loan_applications').update({status:'approved'}).eq('id',id).eq('status','pending');if(error)throw error;const {data:bankRow}=await supabase.from('loan_bank_users').select('*').eq('user_id',loan.user_id).single();if(bankRow){await supabase.from('loan_bank_users').update({balance:Number(bankRow.balance||0)+Number(loan.amount||0),total_loans:Number(bankRow.total_loans||0)+1}).eq('id',bankRow.id);}else{await supabase.from('loan_bank_users').insert([{user_id:loan.user_id,email:loan.user_email,name:loan.name,phone:loan.phone,country:loan.country,country_code:loan.country_code,currency:loan.currency,balance:Number(loan.amount||0),total_loans:1}]);}showMsg('Loan Approved ✓ '+fmt(loan.amount,loan.currency)+' added');}catch(e){showMsg('Approve failed: '+e.message,true);}finally{approvingIds.delete(String(id));await loadData();}});}
function rejectLoan(id){const loan=allLoans.find(l=>String(l.id)===String(id));openReasonModal('loan',id,loan?.name);}
function approveWithdrawal(id){const w=allWithdrawals.find(x=>String(x.id)===String(id));if(!w)return;askPassword(`Approve Withdrawal ${fmt(w.amount,w.currency)} to ${w.bank} ?`,async()=>{const {data:bankRow}=await supabase.from('loan_bank_users').select('*').eq('user_id',w.user_id).single();if(!bankRow)return showMsg('Bank user not found',true);if(Number(bankRow.balance)<Number(w.amount))return showMsg('Insufficient balance',true);const {error}=await supabase.from('loan_withdrawals').update({status:'approved'}).eq('id',id);if(error)return showMsg('Approve withdrawal failed: '+error.message,true);await supabase.from('loan_bank_users').update({balance:Number(bankRow.balance)-Number(w.amount),total_withdrawn:Number(bankRow.total_withdrawn||0)+Number(w.amount)}).eq('id',bankRow.id);showMsg('Withdrawal Approved ✓');await loadData();});}
function rejectWithdrawal(id){openReasonModal('withdrawal',id);}
window.approveLoan=approveLoan;window.rejectLoan=rejectLoan;window.approveWithdrawal=approveWithdrawal;window.rejectWithdrawal=rejectWithdrawal;window.showTab=showTab;
function loadSettings(){const el=document.getElementById('content');const g=localStorage.getItem('nexvera_rate_good')||5;const f=localStorage.getItem('nexvera_rate_fair')||10;const l=localStorage.getItem('nexvera_rate_low')||15;el.innerHTML=`<div class="card"><h3>⚙️ Loan Settings</h3><label style="color:#94a3b8;font-size:12px">Good Score (650+) - % per month</label><input id="rateGood" type="number" value="${g}"><label style="color:#94a3b8;font-size:12px">Fair Score (500-649) - % per month</label><input id="rateFair" type="number" value="${f}"><label style="color:#94a3b8;font-size:12px">Low Score (300-499) - % per month</label><input id="rateLow" type="number" value="${l}"><label style="color:#94a3b8;font-size:12px">Admin Password</label><input id="adminPassInput" type="text" value="${ADMIN_PASSWORD}"><button class="approve" style="width:100%" onclick="saveSettings()">Save Settings</button></div>`;}
function saveSettings(){localStorage.setItem('nexvera_rate_good',document.getElementById('rateGood').value);localStorage.setItem('nexvera_rate_fair',document.getElementById('rateFair').value);localStorage.setItem('nexvera_rate_low',document.getElementById('rateLow').value);localStorage.setItem('nexvera_admin_password',document.getElementById('adminPassInput').value);showMsg('Settings saved ✓');location.reload();}
window.saveSettings=saveSettings;
loadData();