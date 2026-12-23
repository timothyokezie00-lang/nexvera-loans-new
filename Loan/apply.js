// Nexvera Loans - apply.js - SCORE HIDDEN from user, shown only in Dashboard AFTER Admin approval
const GOOGLE_EMAIL_URL = 'https://script.google.com/macros/s/AKfycbxDHwGtTTF1gL0kllJUVRwl4PRtMT7qF4_2Nbby4un_Wk2G8w6oqMHszWnUisi3jmx2/exec';
const CLOUDINARY_CLOUD = 'y8ngku03';
const CLOUDINARY_PRESET = 'nexvera_id';
let userCurrency = localStorage.getItem('nexvera_currency') || 'USD';
let userSymbol = localStorage.getItem('nexvera_symbol') || '$';
let exchangeRate = Number(localStorage.getItem('nexvera_rate') || 1);
let userCountry = localStorage.getItem('nexvera_country') || 'United States';
let userCountryCode = localStorage.getItem('nexvera_country_code') || 'US';
let idPhotoData = null;
let idPhotoFile = null;
let idPhotoUrl = null;
let selfieFile = null;
let selfieUrl = null;
let emailVerified = false;
let lastScore = 0;
let currentMonthlyRate = 0.10;
let lockedCountry = null;
let returningUserEmail = null;
let lockedName = null;
let isReturningUser = false;
const PHONE_PLACEHOLDERS = {
  NG:'+234 800 000 0000', US:'+1 (555) 000-0000', GB:'+44 7000 000000', CA:'+1 (555) 000-0000',
  AU:'+61 400 000 000', IN:'+91 98765 43210', KE:'+254 700 000000', GH:'+233 20 000 0000',
  ZA:'+27 82 000 0000', DE:'+49 170 0000000', FR:'+33 6 00 00 00 00', BR:'+55 11 90000 0000',
  PK:'+92 300 0000000', BD:'+880 1700 000000', PH:'+63 917 000 0000', AE:'+971 50 000 0000',
  CN:'+86 138 0000 0000', JP:'+81 90 0000 0000', EG:'+20 100 000 0000', TZ:'+255 700 000000',
  UG:'+256 700 000000', ZM:'+260 97 0000000', ZW:'+263 77 000 0000', DEFAULT:'+1 (555) 000-0000'
};
const UNIVERSAL_IDS = ['Passport','National ID','Driver License','Residence Permit / Green Card','Voter ID'];
const COUNTRY_IDS = {
  NG:['NIN - National Identity Number','BVN','Voters Card','Driver License'],
  US:['SSN - Social Security Number','State ID','Driver License'],
  GB:['National Insurance Number','Driver License','UK ID Card'],
  IN:['Aadhaar Card','PAN Card','Voter ID'],
  KE:['National ID','Huduma Namba'],
  GH:['Ghana Card','Voter ID'],
  ZA:['SA ID Number','Smart ID Card'],
  PK:['CNIC - National ID'],
  BD:['NID Card'],
  CA:['SIN - Social Insurance Number','Driver License'],
  AU:['Driver License','Medicare Card'],
};
const ALL_COUNTRIES = [
  {code:'AF',name:'Afghanistan',cur:'AFN',sym:'؋',rate:71},{code:'AL',name:'Albania',cur:'ALL',sym:'L',rate:92},
  {code:'DZ',name:'Algeria',cur:'DZD',sym:'دج',rate:132},{code:'AU',name:'Australia',cur:'AUD',sym:'A$',rate:1.52},
  {code:'BD',name:'Bangladesh',cur:'BDT',sym:'৳',rate:110},{code:'BR',name:'Brazil',cur:'BRL',sym:'R$',rate:5.0},
  {code:'CA',name:'Canada',cur:'CAD',sym:'C$',rate:1.36},{code:'CN',name:'China',cur:'CNY',sym:'¥',rate:7.2},
  {code:'EG',name:'Egypt',cur:'EGP',sym:'£',rate:48},{code:'FR',name:'France',cur:'EUR',sym:'€',rate:0.92},
  {code:'DE',name:'Germany',cur:'EUR',sym:'€',rate:0.92},{code:'GH',name:'Ghana',cur:'GHS',sym:'GH₵',rate:15},
  {code:'IN',name:'India',cur:'INR',sym:'₹',rate:83},{code:'KE',name:'Kenya',cur:'KES',sym:'KSh',rate:130},
  {code:'NG',name:'Nigeria',cur:'NGN',sym:'₦',rate:1550},{code:'PK',name:'Pakistan',cur:'PKR',sym:'₨',rate:278},
  {code:'PH',name:'Philippines',cur:'PHP',sym:'₱',rate:56},{code:'ZA',name:'South Africa',cur:'ZAR',sym:'R',rate:18.5},
  {code:'TZ',name:'Tanzania',cur:'TZS',sym:'TSh',rate:2600},{code:'UG',name:'Uganda',cur:'UGX',sym:'USh',rate:3800},
  {code:'AE',name:'United Arab Emirates',cur:'AED',sym:'د.إ',rate:3.67},{code:'GB',name:'United Kingdom',cur:'GBP',sym:'£',rate:0.79},
  {code:'US',name:'United States',cur:'USD',sym:'$',rate:1},{code:'ZM',name:'Zambia',cur:'ZMW',sym:'ZK',rate:27},
  {code:'ZW',name:'Zimbabwe',cur:'ZWL',sym:'$',rate:6500},
];
function fmt(n){ return userSymbol + Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2, maximumFractionDigits:2}); }
function showToast(m, isErr){
  const t=document.getElementById('toast'); if(!t) return alert(m);
  t.textContent=m; t.style.background=isErr?'#ef4444':'#22c55e'; t.style.color=isErr?'#fff':'#000'; t.style.display='block';
  setTimeout(()=>t.style.display='none',5000);
}
function togglePass(id, btn){
  const inp = document.getElementById(id); if(!inp) return;
  const show = inp.type === 'password';
  inp.type = show ? 'text' : 'password';
  if(btn) btn.classList.toggle('show', show);
}
window.togglePass = togglePass;
function lockNameField(name){
  const inp = document.getElementById('fullName');
  const note = document.getElementById('nameLockNote');
  if(!inp || !name) return;
  inp.value = name; inp.readOnly = true; inp.style.background = '#f1f5f9';
  if(note) note.style.display = 'block';
}
function unlockNameField(){
  const inp = document.getElementById('fullName');
  const note = document.getElementById('nameLockNote');
  if(inp){ inp.readOnly = false; inp.style.background = '#fff'; }
  if(note) note.style.display = 'none';
  lockedName = null;
}
function setPasswordUI(returning){
  isReturningUser = !!returning;
  const title = document.getElementById('passwordBoxTitle');
  const hint = document.getElementById('passwordBoxHint');
  const label = document.getElementById('passwordLabel');
  const passInp = document.getElementById('userPassword');
  const confirmWrap = document.getElementById('confirmWrap');
  const forgot = document.getElementById('forgotLink');
  const note = document.getElementById('returningPassNote');
  if(returning){
    if(title) title.textContent = '🔒 Returning User — Enter Your OLD Password';
    if(hint) hint.textContent = 'You already have an account with this email. Enter your OLD password to apply for another loan. We will verify it before submitting.';
    if(label) label.textContent = 'Your OLD Password';
    if(passInp) passInp.placeholder = 'Enter your OLD password';
    if(confirmWrap) confirmWrap.style.display = 'none';
    if(forgot) forgot.style.display = 'block';
    if(note) note.style.display = 'block';
  } else {
    if(title) title.textContent = '🔒 Create Your Login Password';
    if(hint) hint.textContent = 'You will use this password to login to Nexvera Bank. It is saved securely.';
    if(label) label.textContent = 'Set Password';
    if(passInp) passInp.placeholder = 'Create password - 6+ characters';
    if(confirmWrap) confirmWrap.style.display = 'block';
    if(forgot) forgot.style.display = 'none';
    if(note) note.style.display = 'none';
  }
}
async function uploadIDToCloudinary(file, folder){
  const fd = new FormData();
  fd.append('file', file);
  fd.append('upload_preset', CLOUDINARY_PRESET);
  fd.append('folder', folder || 'nexvera_ids');
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`, { method:'POST', body: fd });
  const data = await res.json();
  if(!res.ok || !data.secure_url) throw new Error(data.error?.message || 'Cloudinary upload failed');
  return data.secure_url;
}
async function sendEmailCode(isResend){
  const email = document.getElementById('email')?.value.trim().toLowerCase();
  if(!email || !email.includes('@')) return showToast('Enter a valid email first', true);
  const btn = document.getElementById('sendVerifyBtn');
  if(!isResend && btn){ btn.textContent='Sending code...'; btn.disabled=true; }
  const code = String(Math.floor(100000 + Math.random()*900000));
  const expires = new Date(Date.now() + 10*60*1000).toISOString();
  try{
    if(typeof supabase === 'undefined') throw new Error('Supabase not loaded');
    const { error } = await supabase.from('password_reset_codes').insert([{ email: email, code: code, expires_at: expires, used: false }]);
    if(error) throw new Error('Could not save code: ' + error.message);
    const name = document.getElementById('fullName')?.value.trim() || 'User';
    const params = new URLSearchParams({ to: email, code: code, name: name, type: 'password_code', t: Date.now().toString() });
    const img = new Image(); img.src = GOOGLE_EMAIL_URL + '?' + params.toString();
    await new Promise(r => setTimeout(r, 2000));
    document.getElementById('verifyStep2').style.display='block';
    showToast('Code sent to '+email+'. Check inbox / spam.');
  }catch(e){ showToast('Send failed: '+e.message, true); }
  if(!isResend && btn){ btn.textContent='Send Code to My Email →'; btn.disabled=false; }
}
window.sendEmailCode = sendEmailCode;
async function verifyEmailCode(){
  const email = document.getElementById('email')?.value.trim().toLowerCase();
  const entered = document.getElementById('verifyCodeInput')?.value.trim() || '';
  if(!/^\d{6}$/.test(entered)) return showToast('Enter the 6-digit code from email', true);
  const btn = document.getElementById('verifyCodeBtn'); btn.textContent='Verifying...'; btn.disabled=true;
  try{
    const { data, error } = await supabase.from('password_reset_codes').select('*').eq('email', email).eq('code', entered).eq('used', false).order('created_at',{ascending:false}).limit(1);
    if(error) throw new Error(error.message);
    if(!data || !data.length) throw new Error('Wrong code. Check email and try again.');
    const row = data[0]; if(new Date(row.expires_at) < new Date()) throw new Error('Code expired. Click Resend Code.');
    await supabase.from('password_reset_codes').update({used:true}).eq('id', row.id);
    emailVerified = true;
    document.getElementById('verifyStatus').style.display='block';
    document.getElementById('verifyStep1').style.display='none';
    document.getElementById('verifyStep2').style.display='none';
    document.getElementById('selfieBox').style.display='block';
    showToast('Email Verified ✅ Now take your face photo.');
    updateSubmitVisibility();
  }catch(e){ showToast(e.message, true); }
  btn.textContent='Verify Code →'; btn.disabled=false;
}
window.verifyEmailCode = verifyEmailCode;
function previewSelfie(input){
  const file = input.files[0]; if(!file) return;
  if(file.size > 5*1024*1024) return showToast('Face photo too big. Max 5MB', true);
  selfieFile = file;
  const reader = new FileReader();
  reader.onload = e=>{
    const img = document.getElementById('selfiePreview'); img.src = e.target.result; img.style.display='block';
    document.getElementById('selfieStatus').textContent = 'Face photo ready ✅ Will send to Admin on Submit';
    updateSubmitVisibility();
  };
  reader.readAsDataURL(file);
}
window.previewSelfie = previewSelfie;
function updateSubmitVisibility(){
  const btn = document.getElementById('submitBtn'); if(!btn) return;
  if(lastScore >= 500 && emailVerified && selfieFile) btn.style.display='block';
  else btn.style.display='none';
}
async function checkReturningUser(){
  const email = document.getElementById('email')?.value.trim().toLowerCase();
  const box = document.getElementById('returningUserBox');
  if(!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || typeof supabase==='undefined') { if(box) box.style.display='none'; lockedCountry=null; unlockNameField(); setPasswordUI(false); return; }
  try{
    const { data: prev } = await supabase.from('loan_applications').select('country,country_code,currency,status,amount,name').eq('user_email', email).order('created_at',{ascending:true}).limit(1);
    if(prev && prev.length){
      const first = prev[0];
      lockedCountry = first; returningUserEmail = email;
      setPasswordUI(true);
      let origName = first.name || null;
      try{
        const { data: prof } = await supabase.from('loan_profiles').select('full_name').eq('email', email).limit(1);
        if(prof && prof[0] && prof[0].full_name) origName = prof[0].full_name;
      }catch(e){}
      if(origName){ lockedName = origName; lockNameField(origName); }
      const c = ALL_COUNTRIES.find(x=>x.code===first.country_code) || ALL_COUNTRIES.find(x=>x.name===first.country);
      if(c){
        userCountry=c.name; userCountryCode=c.code; userCurrency=c.cur; userSymbol=c.sym; exchangeRate=c.rate;
        localStorage.setItem('nexvera_country',userCountry); localStorage.setItem('nexvera_country_code',userCountryCode);
        localStorage.setItem('nexvera_currency',userCurrency); localStorage.setItem('nexvera_symbol',userSymbol); localStorage.setItem('nexvera_rate',exchangeRate);
        buildDropdown();
        const sel=document.getElementById('countrySelect'); if(sel) sel.disabled=true;
      }
      if(box){
        box.style.display='block';
        box.innerHTML = `👋 <b>Welcome back!</b> This email already took a loan with <b>${first.country}</b> (${first.currency}).<br>Your name is locked to <b>${origName||''}</b> — you cannot use a different name for a second loan.<br><b>→ Enter your OLD password below to apply for another loan.</b> It will go to <b>Processing / Pending</b> for admin approval.`;
      }
    } else {
      lockedCountry=null; returningUserEmail=null; setPasswordUI(false); unlockNameField();
      if(box) box.style.display='none';
      const sel=document.getElementById('countrySelect'); if(sel) sel.disabled=false;
    }
  }catch(e){ console.log('check returning', e.message); }
}
window.checkReturningUser = checkReturningUser;
function validateAll(){
  const errors = [];
  const name = lockedName || document.getElementById('fullName').value.trim();
  const email = document.getElementById('email').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const dob = document.getElementById('dob').value;
  const idType = document.getElementById('idType').value;
  const idNumRaw = document.getElementById('idNumber').value.trim();
  const idNum = idNumRaw.replace(/[\s-]/g,'');
  const hasIdPhoto = !!(idPhotoFile || idPhotoData);
  const income = Number(document.getElementById('income').value);
  const loanAmt = Number(document.getElementById('loanAmountInput').value);
  const pass = document.getElementById('userPassword') ? document.getElementById('userPassword').value : '';
  const pass2 = document.getElementById('confirmPassword') ? document.getElementById('confirmPassword').value : '';
  if(isReturningUser){
    if(!pass || pass.length < 6) errors.push('❌ Returning user: Enter your OLD password (6+ characters) to apply for another loan.');
  } else {
    if(!pass || pass.length < 6) errors.push('❌ Set Password - Must be 6+ characters.');
    if(pass !== pass2) errors.push('❌ Passwords do not match');
  }
  if(!lockedName){
    if(!name || name.split(' ').filter(w=>w.length>1).length < 2) errors.push('❌ Enter your real full name - First + Last name (e.g. John Doe)');
    if(/\d/.test(name)) errors.push('❌ Name cannot contain numbers');
    const fakeNames = ['test','asdf','qwerty','aaa','xxx','fake','john doe','jane doe'];
    if(fakeNames.includes(name.toLowerCase())) errors.push('❌ This looks like a test name. Enter your real name as on your ID');
  }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.push('❌ Enter a valid email');
  if(email.includes('test@test') || email.includes('fake') || email.includes('asdf')) errors.push('❌ Fake email detected. Use your real email');
  const digitsOnly = phone.replace(/\D/g,'');
  if(digitsOnly.length < 10 || digitsOnly.length > 15) errors.push('❌ Phone number is too short / too long for '+userCountry+' - Example: '+(PHONE_PLACEHOLDERS[userCountryCode]||PHONE_PLACEHOLDERS.DEFAULT));
  if(/^(\d)\1{6,}$/.test(digitsOnly)) errors.push('❌ Phone number looks fake - all same digit');
  if(digitsOnly==='1234567890' || digitsOnly==='0000000000' || digitsOnly==='1111111111') errors.push('❌ Phone number looks fake');
  if(!dob) errors.push('❌ Enter Date of Birth');
  else {
    const age = (new Date() - new Date(dob)) / (1000*60*60*24*365.25);
    if(age < 18) errors.push('❌ You must be 18+ to apply for a loan');
    if(age > 100) errors.push('❌ Date of Birth looks invalid');
  }
  if(!hasIdPhoto && !idNum) errors.push('❌ Enter ID Number');
  if(idNum){
    if(idType.includes('NIN')){
      if(!/^\d{11}$/.test(idNum)) errors.push('❌ Nigeria NIN must be exactly 11 digits. You entered '+idNum.length+' digits');
      if(/^0+$/.test(idNum) || /^1+$/.test(idNum) || idNum==='12345678901') errors.push('❌ NIN looks fake');
    }
    else if(idType==='BVN'){
      if(!/^\d{11}$/.test(idNum)) errors.push('❌ BVN must be exactly 11 digits');
      if(/^0+$/.test(idNum)) errors.push('❌ BVN looks fake');
    }
    else if(idType.includes('SSN')){
      if(!/^\d{9}$/.test(idNum)) errors.push('❌ US SSN must be exactly 9 digits (no dashes). You entered '+idNum.length);
      if(idNum.startsWith('000') || idNum.startsWith('666') || idNum.startsWith('900')) errors.push('❌ Invalid SSN - SSN cannot start with 000, 666, or 900');
      if(idNum==='123456789') errors.push('❌ SSN looks fake');
    }
    else if(idType.includes('Aadhaar')){
      if(!/^\d{12}$/.test(idNum)) errors.push('❌ Aadhaar must be exactly 12 digits');
    }
    else if(idType.includes('PAN')){
      if(!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(document.getElementById('idNumber').value.trim().toUpperCase())) errors.push('❌ PAN must be like ABCDE1234F');
    }
    else if(idType.includes('Passport')){
      if(idNum.length < 6 || idNum.length > 12) errors.push('❌ Passport number must be 6-12 characters');
      if(/^0+$/.test(idNum)) errors.push('❌ Passport number looks fake');
    }
    else if(idType.includes('National Insurance')){
      if(!/^[A-Z]{2}\d{6}[A-Z]{1}$/.test(document.getElementById('idNumber').value.trim().toUpperCase())) errors.push('❌ UK National Insurance must be like QQ123456C');
    }
    else if(idType.includes('Driver License')){
      if(idNum.length < 6) errors.push('❌ Driver License number too short');
    }
    else {
      if(idNum.length < 6) errors.push('❌ ID Number too short for '+idType);
    }
    if(['123456','abcdef','000000','111111','test123'].includes(idNum.toLowerCase())) errors.push('❌ ID Number looks fake - test numbers not allowed');
  }
  const minIncome = 50 * exchangeRate;
  const maxIncome = 500000 * exchangeRate;
  if(!income || income < minIncome) errors.push('❌ Monthly income too low / fake. Minimum is '+fmt(minIncome)+' for '+userCountry);
  if(income > maxIncome) errors.push('❌ Monthly income looks fake - too high. Max is '+fmt(maxIncome));
  if(income === 1 || income === 123 || income === 999) errors.push('❌ Income looks like test data');
  if(!loanAmt || loanAmt < 100*exchangeRate) errors.push('❌ Minimum loan is '+fmt(100*exchangeRate));
  if(loanAmt > 500000*exchangeRate) errors.push('❌ Maximum loan is '+fmt(500000*exchangeRate));
  if(loanAmt > income * 10) errors.push('❌ Loan is too high for your income. Max you can request is ~10x your monthly income = '+fmt(income*10));
  if(lockedCountry && userCountryCode !== lockedCountry.country_code){
    errors.push(`❌ This email already took a loan with ${lockedCountry.country}. You cannot apply with ${userCountry}. Apply for Another Loan with ${lockedCountry.country} instead.`);
  }
  return errors;
}
function updatePhonePlaceholder(){
  const ph = PHONE_PLACEHOLDERS[userCountryCode] || PHONE_PLACEHOLDERS.DEFAULT;
  const inp = document.getElementById('phone');
  if(inp) inp.placeholder = ph;
}
function updateIDTypes(){
  const sel = document.getElementById('idType'); if(!sel) return;
  const specific = COUNTRY_IDS[userCountryCode] || [];
  const all = [...new Set([...specific, ...UNIVERSAL_IDS])];
  sel.innerHTML = all.map(t=>`<option value="${t}">${t} ${specific.includes(t) ? '• '+userCountry : ''}</option>`).join('');
  const idNum = document.getElementById('idNumber');
  if(idNum){
    if(sel.value.includes('NIN')) idNum.placeholder = 'e.g. 12345678901 (11 digits)';
    else if(sel.value.includes('SSN')) idNum.placeholder = 'e.g. 123456789 (9 digits)';
    else if(sel.value.includes('BVN')) idNum.placeholder = 'e.g. 12345678901 (11 digits)';
    else idNum.placeholder = 'Enter ID number';
  }
}
function previewID(input){
  const file = input.files[0]; if(!file) return;
  if(file.size > 5*1024*1024) return alert('ID photo too big. Max 5MB');
  idPhotoFile = file;
  const reader = new FileReader();
  reader.onload = e=>{
    idPhotoData = e.target.result;
    const img = document.getElementById('idPreview'); img.src=idPhotoData; img.style.display='block';
    document.getElementById('uploadText').innerHTML='✅ ID Photo Selected - Will upload on Submit';
    document.getElementById('idPhotoStatus').textContent='ID photo ready: '+file.name+' • Will upload to secure storage on Submit';
  };
  reader.readAsDataURL(file);
}
window.previewID = previewID;
function buildDropdown(){
  const sel = document.getElementById('countrySelect'); if(!sel) return;
  try{
    const sorted=[...ALL_COUNTRIES].sort((a,b)=>a.name.localeCompare(b.name));
    sel.innerHTML = sorted.map(c=>`<option value="${c.code}" ${c.code===userCountryCode?'selected':''}>${c.name} - ${c.cur} (${c.sym})</option>`).join('');
    if(lockedCountry) sel.disabled = true;
    const lbl=document.getElementById('countryLabel');
    if(lbl) lbl.textContent = `📍 Country: ${userCountry} • Currency: ${userCurrency} (${userSymbol})` + (lockedCountry ? ` • Locked to your first loan country` : '');
    document.querySelectorAll('.curSymbol').forEach(el=>el.textContent=userSymbol);
    updatePhonePlaceholder(); updateIDTypes();
  }catch(e){ console.log('buildDropdown error', e); }
}
window.buildDropdown = buildDropdown;
function changeCountryManually(code){
  if(lockedCountry && code !== lockedCountry.country_code){
    showToast(`This email already took a loan with ${lockedCountry.country}. You cannot switch to another country.`, true);
    buildDropdown();
    return;
  }
  const c = ALL_COUNTRIES.find(x=>x.code===code); if(!c) return;
  userCountryCode=c.code; userCountry=c.name; userCurrency=c.cur; userSymbol=c.sym; exchangeRate=c.rate;
  localStorage.setItem('nexvera_country',userCountry); localStorage.setItem('nexvera_country_code',userCountryCode);
  localStorage.setItem('nexvera_currency',userCurrency); localStorage.setItem('nexvera_symbol',userSymbol);
  localStorage.setItem('nexvera_rate',exchangeRate); localStorage.setItem('nexvera_manual_country',code);
  buildDropdown(); updateSummary();
}
window.changeCountryManually = changeCountryManually;
function goStep(n){
  if(n===2){
    const useName = lockedName || document.getElementById('fullName').value.trim();
    if(!useName) return alert('Enter full name');
    if(!document.getElementById('email').value.trim()) return alert('Enter email');
    if(!document.getElementById('phone').value.trim()) return alert('Enter phone');
    const p1=document.getElementById('userPassword')?.value || '';
    const p2=document.getElementById('confirmPassword')?.value || '';
    if(!p1 || p1.length<6){
      if(isReturningUser) return alert('Returning user: Enter your OLD password (6+ characters).');
      return alert('Set Password - 6+ characters.');
    }
    if(!isReturningUser && p1!==p2) return alert('Passwords do not match');
    const hasIdPhoto = !!(idPhotoFile || idPhotoData);
    if(!hasIdPhoto && !document.getElementById('idNumber').value.trim()) return alert('Enter ID number');
    checkReturningUser();
  }
  if(n===3){
    const inc=Number(document.getElementById('income').value);
    const amt=Number(document.getElementById('loanAmountInput').value);
    if(!inc||inc<=0) return alert('Enter monthly income');
    if(!amt||amt<=0) return alert('Enter loan amount');
    if(amt > 500000*exchangeRate) return alert('Maximum loan is '+fmt(500000*exchangeRate));
    updateReview();
  }
  document.querySelectorAll('.step').forEach(s=>s.classList.remove('active'));
  document.getElementById('step'+n).classList.add('active');
  document.getElementById('progressBar').style.width=(n*33.3)+'%';
  window.scrollTo({top:0,behavior:'smooth'});
}
window.goStep = goStep;
function getRateForScore(score){
  if(score>=650) return 0.05;
  if(score>=500) return 0.10;
  return 0.15;
}
function calcTotal(principal, months, monthlyRate){ return principal + (principal * monthlyRate * months); }
function updateSummary(){
  const inc=Number(document.getElementById('income')?.value||0);
  const amt=Number(document.getElementById('loanAmountInput')?.value||0);
  const months=Number(document.getElementById('loanMonths')?.value||3);
  const box=document.getElementById('loanSummary'); if(!box) return;
  if(!inc||!amt){ box.textContent='Fill income & loan amount to see summary.'; return; }
  const total = calcTotal(amt, months, currentMonthlyRate);
  box.innerHTML=`Loan: <b>${fmt(amt)}</b> • Rate: <b>${(currentMonthlyRate*100)}% / month</b> • Interest: <b>${fmt(total-amt)}</b> • Total: <b>${fmt(total)}</b> • Monthly: <b>${fmt(total/months)}</b> for ${months} months`;
  const badge=document.getElementById('rateBadge'); if(badge) badge.textContent=`Rate: ${(currentMonthlyRate*100)}%/month`;
}
function updateReview(){
  const name = lockedName || document.getElementById('fullName').value;
  const amt=Number(document.getElementById('loanAmountInput').value);
  const months=document.getElementById('loanMonths').value;
  const inc=Number(document.getElementById('income').value);
  document.getElementById('reviewBox').innerHTML=`<b>${name}</b> • ${userCountry} (${userCurrency})<br>Loan: <b>${fmt(amt)}</b> • ${months} months • Income: ${fmt(inc)}/month • ID: ${document.getElementById('idType').value}<br>Click Check My Application below - we will validate all details first.`;
}
function checkCreditScore(){
  const errors = validateAll();
  const box = document.getElementById('scoreBox');
  if(errors.length > 0){
    box.style.display='block';
    box.className='score-box bad';
    document.getElementById('scoreNum').textContent='✕';
    document.getElementById('scoreText').textContent='❌ CANNOT VERIFY - Fix Errors Below';
    document.getElementById('scoreDetail').innerHTML = errors.join('<br>') + '<br><br><b>Please enter REAL details. Fake / test data will NOT pass.</b>';
    document.getElementById('submitBtn').style.display='none';
    document.getElementById('trySmallerBtn').style.display='none';
    document.getElementById('verifyBox').style.display='none';
    return;
  }
  const btn=document.getElementById('checkBtn'); btn.textContent='Validating & Checking...'; btn.disabled=true;
  setTimeout(()=>{
    const inc=Number(document.getElementById('income').value);
    const amt=Number(document.getElementById('loanAmountInput').value);
    const months=Number(document.getElementById('loanMonths').value);
    const emp=document.getElementById('employment').value;
    let score=550;
    const ratio=inc/(amt/3);
    if(ratio>=3) score+=120; else if(ratio>=1.5) score+=60; else if(ratio>=1) score+=20; else score-=80;
    if(emp==='Employed') score+=50; if(emp==='Self Employed') score+=20; if(emp==='Unemployed') score-=100;
    score=Math.max(300,Math.min(850,score));
    lastScore = score;
    currentMonthlyRate = getRateForScore(score);
    const total = calcTotal(amt, months, currentMonthlyRate);
    box.style.display='block';
    const submitBtn=document.getElementById('submitBtn'); const tryBtn=document.getElementById('trySmallerBtn');
    const verifyBox=document.getElementById('verifyBox');
    if(score>=650){
      box.className='score-box good';
      document.getElementById('scoreNum').textContent='✓';
      document.getElementById('scoreText').textContent='✅ CHECKS PASSED - Waiting For Admin Approval';
      document.getElementById('scoreDetail').innerHTML=`Rate: <b>${(currentMonthlyRate*100)}%/month</b> • Format checks passed. Admin will verify your ID photo + ID number before final approval. You can get <b>${fmt(amt)}</b>. Total: <b>${fmt(total)}</b>`;
      verifyBox.style.display='block'; document.getElementById('verifyEmailText').textContent = document.getElementById('email').value.trim();
      submitBtn.style.display='none'; tryBtn.style.display='none';
      submitBtn.textContent = lockedCountry ? 'Apply For Another Loan →' : 'Submit Loan Application →';
      updateSubmitVisibility();
    } else if(score>=500){
      box.className='score-box mid';
      document.getElementById('scoreNum').textContent='✓';
      document.getElementById('scoreText').textContent='⚠️ CHECKS PASSED - Waiting For Admin Approval';
      const maxOk=Math.round(inc*2/exchangeRate)*exchangeRate;
      document.getElementById('scoreDetail').innerHTML=`Rate: <b>${(currentMonthlyRate*100)}%/month</b> • Format checks passed. You qualify for up to <b>${fmt(maxOk)}</b> pending admin verification.`;
      verifyBox.style.display='block'; document.getElementById('verifyEmailText').textContent = document.getElementById('email').value.trim();
      submitBtn.style.display='none'; tryBtn.style.display='block';
      submitBtn.textContent = lockedCountry ? 'Apply For Another Loan →' : 'Submit Loan Application →';
      updateSubmitVisibility();
    } else {
      box.className='score-box bad';
      document.getElementById('scoreNum').textContent='✕';
      document.getElementById('scoreText').textContent='❌ CHECKS FAILED - Cannot Approve This Amount';
      document.getElementById('scoreDetail').innerHTML=`Rate would be <b>${(currentMonthlyRate*100)}%/month</b>. Income too low for ${fmt(amt)}. Try ${fmt(inc)} or less. Format checks passed, but ratio is low.`;
      verifyBox.style.display='none';
      submitBtn.style.display='none'; tryBtn.style.display='block';
    }
    btn.textContent='🔍 Check My Application'; btn.disabled=false;
    localStorage.setItem('nexvera_credit_score',score);
    localStorage.setItem('nexvera_last_loan',JSON.stringify({name: lockedName || document.getElementById('fullName').value,email:document.getElementById('email').value,phone:document.getElementById('phone').value,amount:amt,months:document.getElementById('loanMonths').value,income:inc,country:userCountry,country_code:userCountryCode,currency:userCurrency,score:score,monthlyRate:currentMonthlyRate,totalRepay:total,status:'pending',idType:document.getElementById('idType').value,idNumber:document.getElementById('idNumber').value,hasIdPhoto:true,verified:false,scoreType:'HIDDEN - SHOWN ONLY AFTER APPROVAL'}));
    updateSummary();
  },1200);
}
window.checkCreditScore=checkCreditScore;
async function submitApplication(){
  const btn = document.getElementById('submitBtn');
  const origBtnText = btn.textContent;
  if(!emailVerified){ showToast('Verify your email first — Send Code and enter the 6-digit code.', true); return; }
  if(!selfieFile){ showToast('Take a picture of your face first.', true); return; }
  btn.textContent='Verifying password...'; btn.disabled=true;
  try{
    const data=JSON.parse(localStorage.getItem('nexvera_last_loan')||'{}');
    let name = lockedName || data.name;
    const email = data.email, phone = data.phone;
    const pass=document.getElementById('userPassword').value;
    const pass2=document.getElementById('confirmPassword')?.value || '';
    if(!pass || pass.length<6){ showToast(isReturningUser ? 'Returning user: Enter your OLD password' : 'Set Password - 6+ characters', true); btn.textContent=origBtnText; btn.disabled=false; return; }
    if(!isReturningUser && pass!==pass2){ showToast('Passwords do not match', true); btn.textContent=origBtnText; btn.disabled=false; return; }
    if(typeof supabase === 'undefined'){ showToast('Supabase not loaded - check supabase.js keys', true); btn.textContent=origBtnText; btn.disabled=false; return; }
    const { data: prevLoans } = await supabase.from('loan_applications').select('country,country_code,name').eq('user_email', email.toLowerCase()).order('created_at',{ascending:true}).limit(1);
    const isReturning = !!(prevLoans && prevLoans.length);
    if(isReturning){
      if(prevLoans[0].country_code !== data.country_code){
        showToast(`This email already took a loan with ${prevLoans[0].country}. You cannot apply with ${data.country}.`, true);
        btn.textContent=origBtnText; btn.disabled=false; return;
      }
      if(prevLoans[0].name) name = prevLoans[0].name;
      try{
        const { data: prof2 } = await supabase.from('loan_profiles').select('full_name').eq('email', email.toLowerCase()).limit(1);
        if(prof2 && prof2[0] && prof2[0].full_name) name = prof2[0].full_name;
      }catch(e){}
    }
    if(!idPhotoUrl && idPhotoFile){
      btn.textContent='Uploading ID photo...';
      try{ idPhotoUrl = await uploadIDToCloudinary(idPhotoFile, 'nexvera_ids'); }
      catch(e){ showToast('ID photo upload failed: '+e.message, true); btn.textContent=origBtnText; btn.disabled=false; return; }
    }
    if(!selfieUrl && selfieFile){
      btn.textContent='Uploading face photo...';
      try{ selfieUrl = await uploadIDToCloudinary(selfieFile, 'nexvera_selfies'); }
      catch(e){ showToast('Face photo upload failed: '+e.message, true); btn.textContent=origBtnText; btn.disabled=false; return; }
    }
    let userId = null;
    if(isReturning){
      btn.textContent='Verifying OLD password...';
      const { data: loginTry, error: loginErr } = await supabase.auth.signInWithPassword({ email: email, password: pass });
      if(loginErr || !loginTry || !loginTry.user){
        showToast('❌ Wrong OLD password. Enter the password you used for your first loan, or use Forgot Password on Login page.', true);
        btn.textContent=origBtnText; btn.disabled=false; return;
      }
      userId = loginTry.user.id;
    } else {
      const { data: signData, error: signErr } = await supabase.auth.signUp({ email: email, password: pass });
      if(signErr){
        if(signErr.message.toLowerCase().includes('already') || signErr.message.toLowerCase().includes('exists')){
          showToast('This email already has an account. Use your OLD password, or use Forgot Password on Login page.', true);
        } else { showToast(signErr.message, true); }
        btn.textContent=origBtnText; btn.disabled=false; return;
      }
      userId = signData.user?.id;
    }
    if(!userId){ showToast('Could not create account. Check email confirmation in Supabase.', true); btn.textContent=origBtnText; btn.disabled=false; return; }
    await supabase.from('loan_profiles').upsert([{ id: userId, email: email, full_name: name, phone: phone, country: data.country, country_code: data.country_code, currency: data.currency }], { onConflict: 'id' });
    const loanPayload = {
      user_id: userId, user_email: email, name: name, phone: phone,
      country: data.country, country_code: data.country_code, currency: data.currency,
      id_type: data.idType, id_number: data.idNumber,
      amount: data.amount, months: Number(data.months), monthly_rate: data.monthlyRate,
      total_repay: data.totalRepay, score: data.score, status: 'pending',
      id_photo_url: idPhotoUrl || null,
      selfie_url: selfieUrl || null,
      email_verified: true
    };
    let { error: loanErr } = await supabase.from('loan_applications').insert([loanPayload]);
    if(loanErr && (loanErr.message.includes('id_photo_url') || loanErr.message.includes('selfie_url') || loanErr.message.includes('email_verified'))){
      delete loanPayload.id_photo_url; delete loanPayload.selfie_url; delete loanPayload.email_verified;
      const r2 = await supabase.from('loan_applications').insert([loanPayload]);
      loanErr = r2.error;
      showToast('Note: Add selfie_url + email_verified columns in Supabase so Admin can see face photo. Loan saved without photo link.', true);
    }
    if(loanErr){ showToast('Loan save failed: '+loanErr.message, true); btn.textContent=origBtnText; btn.disabled=false; return; }
    await supabase.from('loan_bank_users').upsert([{ user_id: userId, email: email, name: name, phone: phone, country: data.country, country_code: data.country_code, currency: data.currency }], { onConflict: 'user_id' });
    const loanWithId = { ...data, name: name, user_id: userId, id_photo_url: idPhotoUrl, selfie_url: selfieUrl, email_verified: true };
    localStorage.setItem('nexvera_last_loan', JSON.stringify(loanWithId));
    localStorage.setItem('nexvera_user', JSON.stringify({ id: userId, email: email, name: name, phone: phone, country: data.country, country_code: data.country_code, currency: data.currency }));
    showToast(isReturning ? 'Another Loan Submitted! Now Processing / Pending for admin approval.' : 'Application Submitted! Now Processing / Pending.');
    setTimeout(()=> window.location.href='dashboard.html', 1200);
  } catch(e){
    showToast('Error: '+e.message, true);
    btn.textContent='Submit Loan Application →'; btn.disabled=false;
  }
}
window.submitApplication=submitApplication;
function initApply(){
  try{ buildDropdown(); }catch(e){ console.log('init build error', e); }
  try{ updateSummary(); }catch(e){}
  const incEl=document.getElementById('income'); if(incEl) incEl.addEventListener('input', updateSummary);
  const amtEl=document.getElementById('loanAmountInput'); if(amtEl) amtEl.addEventListener('input', updateSummary);
  const monEl=document.getElementById('loanMonths'); if(monEl) monEl.addEventListener('change', updateSummary);
  const idTypeEl=document.getElementById('idType'); if(idTypeEl) idTypeEl.addEventListener('change', updateIDTypes);
  const emailEl=document.getElementById('email'); if(emailEl) emailEl.addEventListener('blur', checkReturningUser);
  try{
    const savedUser = JSON.parse(localStorage.getItem('nexvera_user')||'null');
    if(savedUser && savedUser.name){
      const nameInp = document.getElementById('fullName');
      if(nameInp && !nameInp.value){ nameInp.value = savedUser.name; }
      const emailInp = document.getElementById('email');
      if(emailInp && savedUser.email){ emailInp.value = savedUser.email; setTimeout(()=>checkReturningUser(), 300); }
    }
  }catch(e){}
  const savedAmtUSD=localStorage.getItem('nexvera_loan_amount');
  if(savedAmtUSD){
    const localAmt=Math.round(Number(savedAmtUSD)*exchangeRate);
    const inp=document.getElementById('loanAmountInput');
    if(inp && !inp.value) inp.value=localAmt;
    const m=localStorage.getItem('nexvera_loan_months'); if(m) document.getElementById('loanMonths').value=m;
    updateSummary();
  }
  setTimeout(()=>{
    const sel=document.getElementById('countrySelect');
    if(sel && sel.options.length<=1){
      sel.innerHTML=`<option value="NG">Nigeria - NGN (₦)</option><option value="US" selected>United States - USD ($)</option><option value="GB">United Kingdom - GBP (£)</option><option value="GH">Ghana - GHS (GH₵)</option><option value="KE">Kenya - KES (KSh)</option><option value="ZA">South Africa - ZAR (R)</option>`;
      const lbl=document.getElementById('countryLabel');
      if(lbl) lbl.textContent='📍 Country: United States • Currency: USD ($) - Tap dropdown to change';
    }
  },1000);
}
if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded', initApply);
} else {
  initApply();
}