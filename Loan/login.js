// Nexvera Loans - login.js - Lock message + CAPTCHA after 3 fails + Eye icon
const GOOGLE_EMAIL_URL = 'https://script.google.com/macros/s/AKfycbxDHwGtTTF1gL0kllJUVRwl4PRtMT7qF4_2Nbby4un_Wk2G8w6oqMHszWnUisi3jmx2/exec';
let failedAttempts = Number(sessionStorage.getItem('nexvera_login_fails')||0);
let captchaValue = '';
let captchaPassed = false;
let lockUntil = Number(sessionStorage.getItem('nexvera_login_lock')||0);
function showMsg(t, isOk){ const el = document.getElementById('msg'); if(!el) return alert(t); el.textContent = t; el.className = isOk ? 'ok' : ''; el.style.color = isOk ? '#22c55e' : '#ef4444'; }
function showToast(m, isErr){ const t=document.getElementById('toast'); if(!t) return showMsg(m, !isErr); t.textContent=m; t.style.background=isErr?'#ef4444':'#22c55e'; t.style.color=isErr?'#fff':'#000'; t.style.display='block'; setTimeout(()=>t.style.display='none',5000); }
function togglePass(id, btn){ const inp=document.getElementById(id); if(!inp) return; const show=inp.type==='password'; inp.type=show?'text':'password'; if(btn) btn.classList.toggle('show', show); }
window.togglePass = togglePass;
function showForgot(){ document.getElementById('loginForm').style.display='none'; document.getElementById('forgotForm').style.display='block'; document.getElementById('title').textContent='Forgot Password'; document.getElementById('subtitle').textContent='Enter your email, we will send a 6-digit code via Nexvera Bank.'; }
function showLogin(){ document.getElementById('forgotForm').style.display='none'; document.getElementById('resetForm').style.display='none'; document.getElementById('loginForm').style.display='block'; const s2=document.getElementById('forgotStep2'); if(s2) s2.style.display='none'; document.getElementById('title').textContent='Login To Your Account'; document.getElementById('subtitle').textContent='Enter email + password you set when you applied.'; }
window.showForgot = showForgot; window.showLogin = showLogin;
// --- CAPTCHA ---
function genCaptcha(){
  const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  captchaValue='';
  for(let i=0;i<5;i++) captchaValue += chars[Math.floor(Math.random()*chars.length)];
  captchaPassed=false;
  const el=document.getElementById('captchaText'); if(el) el.textContent=captchaValue;
  const inp=document.getElementById('captchaInput'); if(inp) inp.value='';
}
window.genCaptcha = genCaptcha;
function checkCaptcha(){
  if(failedAttempts < 3) return true;
  const entered=(document.getElementById('captchaInput')?.value||'').trim().toUpperCase();
  if(entered !== captchaValue){ showMsg('Wrong CAPTCHA code. Type the code exactly as shown.'); genCaptcha(); return false; }
  captchaPassed=true; return true;
}
function showCaptchaIfNeeded(){
  const box=document.getElementById('captchaBox');
  if(failedAttempts >= 3){ if(box) box.style.display='block'; if(!captchaValue) genCaptcha(); }
}
function startLockout(){
  lockUntil = Date.now() + 60000;
  sessionStorage.setItem('nexvera_login_lock', lockUntil);
  const btn=document.getElementById('loginBtn'); if(btn) btn.disabled=true;
  const timer=document.getElementById('captchaTimer'); if(timer) timer.style.display='block';
  const tick=()=>{
    const left=Math.max(0, Math.ceil((lockUntil-Date.now())/1000));
    if(left<=0){ const b=document.getElementById('loginBtn'); if(b) b.disabled=false; if(timer) timer.style.display='none'; sessionStorage.removeItem('nexvera_login_lock'); return; }
    if(timer) timer.textContent='Too many attempts. Try again in '+left+'s...';
    setTimeout(tick,1000);
  };
  tick();
}
async function loginWithEmail(){
  if(lockUntil && Date.now() < lockUntil) return showMsg('Too many failed attempts. Wait for timer to finish.');
  const email = document.getElementById('email').value.trim().toLowerCase();
  const pass = document.getElementById('password') ? document.getElementById('password').value : '';
  const btn = document.getElementById('loginBtn');
  if(!email) return showMsg('Enter the email you used to apply');
  if(!email.includes('@')) return showMsg('Enter a valid email');
  if(!pass) return showMsg('Enter your password. If you applied before password was added, click Forgot Password to set one.');
  if(failedAttempts >= 3 && !checkCaptcha()) return;
  if(typeof supabase === 'undefined') return showMsg('Supabase not loaded - check supabase.js keys');
  btn.disabled = true; btn.textContent = 'Checking... Please wait'; showMsg('', true);
  try{
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: pass });
    if(error){
      failedAttempts++;
      sessionStorage.setItem('nexvera_login_fails', failedAttempts);
      btn.disabled = false; btn.textContent = 'Login →';
      if(failedAttempts >= 3) showCaptchaIfNeeded();
      if(failedAttempts >= 5){ showMsg('Too many failed attempts. Locked for 60 seconds + CAPTCHA required.'); startLockout(); return; }
      if(failedAttempts >= 3) return showMsg('Wrong email / password. ('+failedAttempts+' failed) - Solve CAPTCHA to try again.');
      return showMsg(error.message + ' ('+failedAttempts+'/3 attempts)');
    }
    // Success - reset fails
    failedAttempts=0; captchaPassed=false; sessionStorage.removeItem('nexvera_login_fails'); sessionStorage.removeItem('nexvera_login_lock');
    const userId = data.user.id;
    const { data: profile } = await supabase.from('loan_profiles').select('*').eq('id', userId).single();
    const { data: loans } = await supabase.from('loan_applications').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(1);
    const loan = loans && loans[0] ? loans[0] : null;
    const { data: bankRow } = await supabase.from('loan_bank_users').select('*').eq('user_id', userId).single();
    if(!loan){ btn.disabled = false; btn.textContent = 'Login →'; return showMsg('Login ok, but no loan found. Go to Apply to create one.'); }
    localStorage.setItem('nexvera_user_email', email);
    localStorage.setItem('nexvera_user', JSON.stringify({ id: userId, name: profile?.full_name || loan.name || '', email: email, phone: profile?.phone || loan.phone || '', country: profile?.country || loan.country || '', country_code: profile?.country_code || loan.country_code || '', currency: profile?.currency || loan.currency || 'USD' }));
    localStorage.setItem('nexvera_last_loan', JSON.stringify({ user_id: userId, name: loan.name, email: loan.user_email, phone: loan.phone, amount: Number(loan.amount), months: loan.months, totalRepay: Number(loan.total_repay), score: loan.score, monthlyRate: Number(loan.monthly_rate), country: loan.country, country_code: loan.country_code, currency: loan.currency, status: loan.status, idType: loan.id_type, idNumber: loan.id_number }));
    if(bankRow){ localStorage.setItem('nexvera_wallet', JSON.stringify({ balance: Number(bankRow.balance||0), currency: bankRow.currency })); localStorage.setItem('nexvera_country', bankRow.country || ''); localStorage.setItem('nexvera_currency', bankRow.currency || 'USD'); }
    showMsg(`Welcome back ${loan.name}! Loan found - ${loan.status}. Redirecting...`, true);
    const after = sessionStorage.getItem('nexvera_after_login');
    sessionStorage.removeItem('nexvera_after_login');
    setTimeout(()=> window.location.href = (after && after.includes('.html') && !after.includes('login.html') ? after : 'dashboard.html'), 900);
  }catch(e){ btn.disabled = false; btn.textContent = 'Login →'; showMsg('Error: '+e.message); }
}
window.loginWithEmail = loginWithEmail;
async function doForgot(isResend){
  const email=document.getElementById('forgotEmail').value.trim().toLowerCase();
  if(!email || !email.includes('@')) return showMsg('Enter your email');
  const btn = document.getElementById('sendForgotBtn');
  if(!isResend){ btn.textContent='Sending code...'; btn.disabled=true; }
  const code = String(Math.floor(100000 + Math.random()*900000));
  const expires = new Date(Date.now() + 10*60*1000).toISOString();
  try{
    if(typeof supabase === 'undefined') throw new Error('Supabase not loaded');
    const { error } = await supabase.from('password_reset_codes').insert([{ email: email, code: code, expires_at: expires, used: false }]);
    if(error) throw new Error('Could not save code: ' + error.message);
    const params = new URLSearchParams({ to: email, code: code, name: 'User', type: 'password_code', t: Date.now().toString() });
    const img = new Image(); img.src = GOOGLE_EMAIL_URL + '?' + params.toString();
    await new Promise(r => setTimeout(r, 2000));
    document.getElementById('forgotStep2').style.display='block';
    showToast('Code sent to '+email+'. Check inbox / spam.');
  }catch(e){ showMsg('Send failed: '+e.message); }
  if(!isResend){ btn.textContent='Send Code to My Email →'; btn.disabled=false; }
}
window.doForgot = doForgot;
async function verifyForgotCode(){
  const email=document.getElementById('forgotEmail').value.trim().toLowerCase();
  const entered=document.getElementById('forgotCode').value.trim();
  const p1=document.getElementById('newPass2').value;
  const p2=document.getElementById('confirmPass2').value;
  if(!/^\d{6}$/.test(entered)) return showMsg('Enter the 6-digit code from email');
  if(!p1 || p1.length<6) return showMsg('New password must be 6+ characters');
  if(p1!==p2) return showMsg('Passwords do not match');
  const btn=document.getElementById('verifyForgotBtn'); btn.textContent='Verifying...'; btn.disabled=true;
  try{
    const { data, error } = await supabase.from('password_reset_codes').select('*').eq('email', email).eq('code', entered).eq('used', false).order('created_at',{ascending:false}).limit(1);
    if(error) throw new Error(error.message);
    if(!data || !data.length) throw new Error('Wrong code. Check email and try again.');
    const row=data[0]; if(new Date(row.expires_at) < new Date()) throw new Error('Code expired. Click Resend Code.');
    await supabase.from('password_reset_codes').update({used:true}).eq('id', row.id);
    const params = new URLSearchParams({ action:'reset_password', to: email, newPassword: p1, t: Date.now().toString() });
    const img = new Image(); img.src = GOOGLE_EMAIL_URL + '?' + params.toString();
    await new Promise(r => setTimeout(r, 2500));
    showToast('Password Updated ✅ Login with new password.');
    setTimeout(showLogin, 1200);
  }catch(e){ showMsg(e.message); }
  btn.textContent='Verify Code & Reset Password →'; btn.disabled=false;
}
window.verifyForgotCode = verifyForgotCode;
async function doReset(){
  const p1=document.getElementById('newPass2b')?.value || document.getElementById('newPass2').value;
  const p2=document.getElementById('confirmPass2b')?.value || document.getElementById('confirmPass2').value;
  if(p1.length<6) return showMsg('Password must be 6+ characters');
  if(p1!==p2) return showMsg('Passwords do not match');
  const { error } = await supabase.auth.updateUser({ password: p1 });
  if(error) return showMsg(error.message);
  showToast('Password Updated. Login with new password.'); setTimeout(showLogin, 1000);
}
window.doReset = doReset;
window.addEventListener('load', ()=>{
  const params = new URLSearchParams(window.location.search);
  if(params.get('need_login')==='1'){
    const banner=document.getElementById('lockBanner');
    if(banner) banner.style.display='block';
    const txt=document.getElementById('lockBannerText');
    const msg=params.get('msg');
    if(txt && msg) txt.textContent=decodeURIComponent(msg);
    showMsg('Login first or Apply for a Loan to continue.');
  }
  if(failedAttempts >= 3) showCaptchaIfNeeded();
  if(lockUntil && Date.now() < lockUntil) startLockout();
  if(params.get('type')==='recovery'){
    document.getElementById('loginForm').style.display='none';
    document.getElementById('forgotForm').style.display='none';
    document.getElementById('resetForm').style.display='block';
    document.getElementById('title').textContent='Set New Password';
  }
  document.getElementById('email')?.addEventListener('keypress', e=>{ if(e.key==='Enter') loginWithEmail(); });
  document.getElementById('password')?.addEventListener('keypress', e=>{ if(e.key==='Enter') loginWithEmail(); });
});