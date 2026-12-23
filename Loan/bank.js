// Nexvera Bank - bank.js - FIXED: Sum ALL approved loans, not only first one
let userCountry = localStorage.getItem('nexvera_country') || 'Nigeria';
let userCountryCode = localStorage.getItem('nexvera_country_code') || 'NG';
let userCurrency = localStorage.getItem('nexvera_currency') || 'NGN';
let userSymbol = localStorage.getItem('nexvera_symbol') || '₦';
let exchangeRate = Number(localStorage.getItem('nexvera_rate') || 1550);
let currentUserId = null;
let currentBalance = 0;
let currentLoan = null;
let currentWithdrawals = [];
let isWithdrawing = false;
let allTxs = [];
let balanceHidden = localStorage.getItem('nexvera_balance_hidden') === '1';
const BANKS_BY_COUNTRY = {
  NG:['GTBank - Guaranty Trust Bank','Access Bank','FirstBank','UBA - United Bank for Africa','Zenith Bank','OPay','Moniepoint','Palmpay','Kuda Bank','Fidelity Bank','Union Bank','Stanbic IBTC','Wema Bank'],
  US:['Chase Bank','Bank of America','Wells Fargo','Citibank','US Bank','Capital One','Cash App','Chime'],
  GB:['Barclays','Lloyds Bank','HSBC UK','NatWest','Monzo','Revolut','Starling Bank'],
  GH:['MTN MoMo','GCB Bank','Absa Ghana','Ecobank Ghana','Stanbic Ghana','AirtelTigo Money'],
  KE:['M-Pesa','Equity Bank','KCB Bank','Co-operative Bank Kenya'],
  ZA:['Capitec','FNB - First National Bank','Standard Bank','Absa','Nedbank'],
  IN:['Paytm','PhonePe','HDFC Bank','SBI - State Bank of India','ICICI Bank','Axis Bank'],
  CA:['TD Bank','RBC - Royal Bank of Canada','Scotiabank','BMO','CIBC'],
  AU:['Commonwealth Bank','Westpac','ANZ','NAB'],
  DE:['N26','DKB','Commerzbank','Sparkasse'],
  FR:['BNP Paribas','Societe Generale','La Banque Postale','Revolut FR'],
  DEFAULT:['Local Bank - Enter Manually','PayPal','Wise','Revolut']
};
const ACCOUNT_RULES = {
  NG: { name:'Nigeria', min:10, max:10, example:'0123456789', msg:'Nigeria bank account must be exactly 10 digits' },
  US: { name:'US', min:9, max:12, example:'123456789', msg:'US bank account must be 9-12 digits + 9-digit Routing Number' },
  GB: { name:'UK', min:8, max:8, example:'12345678', msg:'UK bank account must be exactly 8 digits + 6-digit Sort Code' },
  CA: { name:'Canada', min:7, max:12, example:'1234567', msg:'Canada bank account must be 7-12 digits' },
  GH: { name:'Ghana', min:10, max:13, example:'0201234567', msg:'Ghana account / MoMo must be 10-13 digits' },
  KE: { name:'Kenya', min:10, max:10, example:'0712345678', msg:'Kenya M-Pesa / Bank must be 10 digits' },
  ZA: { name:'South Africa', min:10, max:11, example:'1234567890', msg:'South Africa account must be 10-11 digits' },
  IN: { name:'India', min:9, max:18, example:'50100212345678', msg:'India account must be 9-18 digits' },
  AU: { name:'Australia', min:6, max:10, example:'12345678', msg:'Australia account must be 6-10 digits' },
  DE: { name:'Germany', min:10, max:10, example:'1234567890', msg:'Germany IBAN - use 10-digit account or full IBAN' },
  FR: { name:'France', min:10, max:11, example:'12345678901', msg:'France account must be 10-11 digits' },
  DEFAULT: { name:'your country', min:6, max:18, example:'12345678', msg:'Account number must be 6-18 digits' }
};
function getAccountRule(){ return ACCOUNT_RULES[userCountryCode] || ACCOUNT_RULES.DEFAULT; }
function fmt(n){ return userSymbol + Number(n||0).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2}); }
function showMsg(m){
  const t=document.getElementById('toast');
  t.style.zIndex='10000';
  t.textContent=m; t.style.display='block';
  clearTimeout(window._t); window._t=setTimeout(()=>t.style.display='none',5000);
}
function getWallet(){ return JSON.parse(localStorage.getItem('nexvera_wallet') || '{"balance":0,"transactions":[]}'); }
function makeHash(id, dateStr){
  const raw = String(id||'') + String(dateStr||'');
  let h = 0; for(let i=0;i<raw.length;i++){ h = ((h<<5)-h) + raw.charCodeAt(i); h = h & h; }
  return 'NXV-' + Math.abs(h).toString(16).toUpperCase().padStart(8,'0') + '-' + String(id||'').slice(-4).toUpperCase();
}
function toggleBalance(){
  balanceHidden = !balanceHidden;
  localStorage.setItem('nexvera_balance_hidden', balanceHidden ? '1' : '0');
  applyBalanceVisibility();
}
function applyBalanceVisibility(){
  const el = document.getElementById('balanceText');
  const eye = document.getElementById('eyeIcon');
  if(!el) return;
  if(balanceHidden){
    el.textContent = userSymbol + '••••••';
    if(eye) eye.innerHTML = '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" stroke="#000" stroke-width="2"/><path d="M1 1l22 22" stroke="#000" stroke-width="2" stroke-linecap="round"/>';
  } else {
    el.textContent = fmt(currentBalance);
    if(eye) eye.innerHTML = '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" stroke="#000" stroke-width="2"/><circle cx="12" cy="12" r="3" stroke="#000" stroke-width="2"/>';
  }
}
window.toggleBalance = toggleBalance;
function toggleOtherBank(){
  const sel = document.getElementById('bankSelect');
  const wrap = document.getElementById('otherBankWrap');
  if(!sel || !wrap) return;
  const isOther = sel.value === 'Other Bank - Type Manually';
  wrap.style.display = isOther ? 'block' : 'none';
  if(!isOther){ const inp = document.getElementById('otherBankName'); if(inp) inp.value = ''; }
}
window.toggleOtherBank = toggleOtherBank;
function syncCountryFromLoan(){
  const last = JSON.parse(localStorage.getItem('nexvera_last_loan') || 'null');
  if(last && last.country){
    const map = { 'Nigeria':'NG','United States':'US','United Kingdom':'GB','Ghana':'GH','Kenya':'KE','South Africa':'ZA','India':'IN','Canada':'CA','Australia':'AU','Germany':'DE','France':'FR' };
    const code = map[last.country] || last.country_code;
    if(code){
      userCountryCode = code; userCountry = last.country;
      if(last.currency) userCurrency = last.currency;
      if(last.currency==='NGN') userSymbol='₦';
      if(last.currency==='GBP') userSymbol='£';
      if(last.currency==='USD') userSymbol='$';
      if(last.currency==='EUR') userSymbol='€';
      if(last.currency==='GHS') userSymbol='GH₵';
      if(last.currency==='KES') userSymbol='KSh';
      if(last.currency==='ZAR') userSymbol='R';
      if(last.currency==='INR') userSymbol='₹';
      localStorage.setItem('nexvera_country', userCountry);
      localStorage.setItem('nexvera_country_code', userCountryCode);
      localStorage.setItem('nexvera_currency', userCurrency);
      localStorage.setItem('nexvera_symbol', userSymbol);
    }
  }
}
async function render(){
  syncCountryFromLoan();
  const user = JSON.parse(localStorage.getItem('nexvera_user') || '{}');
  const last = JSON.parse(localStorage.getItem('nexvera_last_loan') || 'null');
  currentLoan = last;
  currentUserId = user.id || null;
  if(!currentUserId && typeof supabase !== 'undefined'){
    try{
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if(authUser){ currentUserId = authUser.id; user.id = authUser.id; localStorage.setItem('nexvera_user', JSON.stringify(user)); }
    }catch(e){}
  }
  let txs = [];
  let repaymentTxs = [];
  if(currentUserId && typeof supabase !== 'undefined'){
    try{
      const { data: bankRow } = await supabase.from('loan_bank_users').select('*').eq('user_id', currentUserId).single();
      if(bankRow){
        currentBalance = Number(bankRow.balance||0);
        if(bankRow.currency) userCurrency = bankRow.currency;
        if(bankRow.country) userCountry = bankRow.country;
        if(bankRow.country_code) userCountryCode = bankRow.country_code;
        localStorage.setItem('nexvera_wallet', JSON.stringify({ balance: currentBalance, currency: userCurrency }));
      }
      // FIX: Sum ALL approved loans, not only first one. Later rejected/pending must NOT replace them.
      const { data: loanRows } = await supabase.from('loan_applications').select('*').eq('user_id', currentUserId).order('created_at',{ascending:false});
      if(loanRows && loanRows.length){
        const approvedLoans = loanRows.filter(l => (l.status||'').toLowerCase() === 'approved');
        const pending = loanRows.find(l => (l.status||'').toLowerCase() === 'pending');
        if(approvedLoans.length){
          const first = approvedLoans[0];
          currentLoan = {
            user_id: currentUserId, name: first.name, email: first.user_email,
            amount: approvedLoans.reduce((s,l)=>s+Number(l.amount||0),0),
            months: approvedLoans.reduce((s,l)=>s+Number(l.months||0),0),
            totalRepay: approvedLoans.reduce((s,l)=>s+Number(l.total_repay||0),0),
            score: first.score, monthlyRate: Number(first.monthly_rate), country: first.country, country_code: first.country_code, currency: first.currency, status: 'approved', idType: first.id_type, id: first.id, reject_reason: '', _count: approvedLoans.length, _ids: approvedLoans.map(l=>String(l.id))
          };
          localStorage.setItem('nexvera_last_loan', JSON.stringify(currentLoan));
          // Show EACH approved loan as its own disbursement transaction
          approvedLoans.forEach(l=>{
            txs.push({type:'in', title:'Loan Disbursement'+(approvedLoans.length>1?' ('+approvedLoans.length+' loans total)':''), desc:'Loan approved - '+fmt(l.amount), amount: Number(l.amount), date: 'Approved', bank:'Nexvera Bank', acct:'Nexvera Bank Account', acctName: l.name||user.name||'', status:'APPROVED', id: l.id||'LOAN', hash: makeHash(l.id||'LOAN','loan'), reject_reason: ''});
          });
        } else {
          const chosen = pending || loanRows[0];
          const l = chosen;
          currentLoan = { user_id: currentUserId, name: l.name, email: l.user_email, amount: Number(l.amount), months: l.months, totalRepay: Number(l.total_repay), score: l.score, monthlyRate: Number(l.monthly_rate), country: l.country, country_code: l.country_code, currency: l.currency, status: l.status, idType: l.id_type, id: l.id, reject_reason: l.reject_reason || '', _count: 1, _ids: [String(l.id)] };
          localStorage.setItem('nexvera_last_loan', JSON.stringify(currentLoan));
        }
      }
      // FIX: Paid = sum for ALL approved loans, not only one loan_id
      let paid = 0;
      if(currentLoan && currentLoan._ids && currentLoan._ids.length){
        try{
          const { data: reps } = await supabase.from('loan_repayments').select('*').eq('user_id', currentUserId).eq('status','paid').order('created_at',{ascending:false});
          // Only count repayments for approved loans, ignore stray ones
          repaymentTxs = (reps||[]).filter(r => currentLoan._ids.includes(String(r.loan_id)));
          // If old repayments get loan_id = null / missing, still count them for total paid to avoid under-count
          if(!repaymentTxs.length && (reps||[]).length) repaymentTxs = reps||[];
          paid = repaymentTxs.reduce((s,r)=> s + Number(r.amount||0), 0);
        }catch(e){ console.log('repayments check:', e.message); }
      }
      if(currentLoan){ currentLoan.paid = paid; currentLoan.remaining = Math.max(0, Number(currentLoan.totalRepay||0) - paid); }
      const { data: wds } = await supabase.from('loan_withdrawals').select('*').eq('user_id', currentUserId).order('created_at',{ascending:false});
      currentWithdrawals = wds || [];
      currentWithdrawals.forEach(w=>{
        txs.push({type:'out', title:'Withdrawal to '+w.bank+' ('+w.status+')', desc:`To ${w.account_number} - ${w.account_name} • ${w.status.toUpperCase()}`, amount: Number(w.amount), date: new Date(w.created_at).toLocaleString(), bank: w.bank, acct: w.account_number, acctName: w.account_name, status: (w.status||'').toUpperCase(), id: w.id, hash: makeHash(w.id, w.created_at), reject_reason: w.reject_reason || ''});
      });
      repaymentTxs.forEach(r=>{
        txs.push({type:'out', title:'Loan Repayment - '+ (r.method||'balance'), desc:'Repaid loan • PAID', amount: Number(r.amount), date: new Date(r.created_at).toLocaleString(), bank:'Nexvera Bank', acct:'Loan Repayment', acctName: currentLoan.name||user.name||'', status:'PAID', id: r.id, hash: makeHash(r.id, r.created_at), reject_reason: ''});
      });
    }catch(e){ console.log('bank load error', e); }
  }
  if(!currentUserId){
    const wallet = getWallet(); currentBalance = wallet.balance||0;
    txs = wallet.transactions || [];
  }
  allTxs = txs;
  document.getElementById('userHello').textContent = 'Hello, '+(user.name||currentLoan?.name||'Guest')+' 👋';
  document.getElementById('countryLabel').textContent = userCountry;
  applyBalanceVisibility();
  document.getElementById('accountInfo').textContent = 'Account: '+(user.email||currentLoan?.email||'No account')+' • Nexvera Bank • '+userCurrency;
  document.getElementById('withdrawBalance').textContent = fmt(currentBalance);
  document.getElementById('withdrawCountry').textContent = userCountry;
  const badge = document.getElementById('loanBadge');
  if(currentLoan && currentLoan.status==='approved'){
    const rem = currentLoan.remaining ?? currentLoan.totalRepay;
    document.getElementById('loanBadgeText').textContent = rem <= 0 ? 'Loan Fully Paid ✅' : 'Loan Approved - Remaining: '+fmt(rem);
    badge.style.background = rem <= 0 ? '#22c55e' : '#000';
  }
  else if(currentLoan && currentLoan.status==='pending'){ document.getElementById('loanBadgeText').textContent = 'Loan PENDING - Money not yet in bank'; badge.style.background='#000'; }
  else if(currentLoan && currentLoan.status==='rejected'){ document.getElementById('loanBadgeText').textContent = 'No Active Loan - Apply Again'; badge.style.background='#000'; }
  else { document.getElementById('loanBadgeText').textContent='No Loan Yet - Apply First'; }
  if(currentLoan && currentLoan.status==='approved'){
    document.getElementById('loanCard').style.display='block';
    const rem = currentLoan.remaining ?? currentLoan.totalRepay;
    document.getElementById('loanInfo').innerHTML = `Active Loans: <b>${currentLoan._count||1} loan(s)</b><br>Amount: <b>${fmt(currentLoan.amount)}</b><br>Status: <b>APPROVED</b><br>Total to Repay: <b>${fmt(currentLoan.totalRepay)}</b><br>Already Paid: <b style="color:#22c55e">${fmt(currentLoan.paid||0)}</b><br>Remaining: <b style="color:#ef4444">${fmt(rem)}</b><br>Rate: ${(currentLoan.monthlyRate*100)}%/month • ${currentLoan.months} Months<br>Score: ${currentLoan.score} (Preliminary)`;
  } else {
    document.getElementById('loanCard').style.display='none';
  }
  const txEl = document.getElementById('txList');
  const seeMore = document.getElementById('seeMoreBtn');
  if(!txs.length){
    txEl.innerHTML='<div class="empty">No transactions yet.<br>When admin approves your loan, money will appear here.</div>';
    if(seeMore) seeMore.style.display='none';
  } else {
    const shown = txs.slice(0,5);
    txEl.innerHTML = shown.map(t=>`<div class="tx" onclick="openTxDetail(${txs.indexOf(t)})"><div><b>${t.title}</b><br><small>${t.desc}${t.reject_reason?`<br><span style="color:#ef4444">Reason: ${t.reject_reason}</span>`:''}<br>${t.date}</small></div><div class="amt ${t.type==='in'?'in':'out'}">${t.type==='in'?'+':'-'}${fmt(t.amount)}</div></div>`).join('');
    if(seeMore) seeMore.style.display = txs.length > 5 ? 'block' : 'none';
  }
  const banks = BANKS_BY_COUNTRY[userCountryCode] || BANKS_BY_COUNTRY.DEFAULT;
  document.getElementById('bankSelect').innerHTML = banks.map(b=>`<option>${b}</option>`).join('') + '<option>Other Bank - Type Manually</option>';
  toggleOtherBank();
  const ukWrap = document.getElementById('ukSortWrap');
  const usWrap = document.getElementById('usRoutingWrap');
  if(ukWrap) ukWrap.style.display = userCountryCode==='GB' ? 'block' : 'none';
  if(usWrap) usWrap.style.display = userCountryCode==='US' ? 'block' : 'none';
  const rule = getAccountRule();
  const acctInput = document.getElementById('acctNum');
  if(acctInput) acctInput.placeholder = 'e.g. '+rule.example+' ('+rule.name+')';
  updateFee();
}
function updateFee(){
  const amt = Number(document.getElementById('withdrawAmt')?.value||0);
  const el = document.getElementById('feeInfo');
  if(el) el.textContent = amt>0 ? `You will receive: ${fmt(amt)} • Fee: FREE for first withdrawal` : 'Fee: FREE for first withdrawal';
}
document.getElementById('withdrawAmt')?.addEventListener('input', updateFee);
function openWithdraw(){
  if(currentBalance <= 0) return showMsg('No balance yet. Wait for admin to approve your loan first.');
  if(currentWithdrawals.some(w=>w.status==='pending')) return showMsg('You already have a pending withdrawal. Wait for admin to approve it first.');
  document.getElementById('withdrawModal').classList.add('show');
}
function closeWithdraw(){ document.getElementById('withdrawModal').classList.remove('show'); }
window.openWithdraw=openWithdraw; window.closeWithdraw=closeWithdraw; window.showMsg=showMsg;
function setAmt(pct){
  document.getElementById('withdrawAmt').value = Math.floor(currentBalance * pct/100);
  updateFee();
}
window.setAmt=setAmt;
function openTxDetail(i){
  const t = allTxs[i]; if(!t) return;
  const col = t.status==='APPROVED' ? '#22c55e' : t.status==='PENDING' ? '#eab308' : t.status==='PAID' ? '#22c55e' : '#ef4444';
  document.getElementById('txDetail').innerHTML = `
    <div style="text-align:center;padding:10px 0"><div style="font-size:28px;font-weight:800">${t.type==='in'?'+':'-'}${fmt(t.amount)}</div><div style="display:inline-block;padding:4px 10px;border-radius:20px;background:${col};color:${t.status==='PENDING'?'#000':'#fff'};font-size:11px;font-weight:800;margin-top:6px">${t.status}${t.status==='PENDING'?' ⏳ PROCESSING':''}</div></div>
    <div class="tx-row"><span>Type</span><span>${t.title}</span></div>
    <div class="tx-row"><span>Bank</span><span>${t.bank}</span></div>
    <div class="tx-row"><span>Account Number</span><span>${t.acct}</span></div>
    <div class="tx-row"><span>Account Name</span><span>${t.acctName}</span></div>
    <div class="tx-row"><span>Date & Time</span><span>${t.date}</span></div>
    <div class="tx-row"><span>Currency</span><span>${userCurrency}</span></div>
    <div class="tx-row"><span>Transaction Hash</span><span style="color:#0f172a">${t.hash}</span></div>
    <div class="tx-row"><span>Reference ID</span><span>${String(t.id).slice(0,12)}...</span></div>
    <div class="tx-row"><span>Fee</span><span>FREE</span></div>
    ${t.reject_reason ? `<div class="tx-row"><span>Reject Reason</span><span style="color:#ef4444">${t.reject_reason}</span></div>` : ''}
    ${t.status==='PENDING' ? '<p style="font-size:12px;color:#64748b;margin-top:10px;text-align:center">⏳ Waiting for Admin approval. Balance drops only after approval.</p>' : ''}`;
  document.getElementById('txModal').classList.add('show');
}
function closeTxModal(){ document.getElementById('txModal').classList.remove('show'); }
window.openTxDetail=openTxDetail; window.closeTxModal=closeTxModal;
async function confirmWithdraw(btn){
  if(isWithdrawing) return;
  let bank = document.getElementById('bankSelect').value;
  if(bank === 'Other Bank - Type Manually'){
    const typed = document.getElementById('otherBankName')?.value.trim();
    if(!typed) return showMsg('Type your bank name - bank not listed above');
    bank = typed;
  }
  const acct = document.getElementById('acctNum').value.trim().replace(/\s/g,'');
  const name = document.getElementById('acctName').value.trim();
  const amt = Number(document.getElementById('withdrawAmt').value);
  const note = document.getElementById('withdrawNote')?.value.trim() || '';
  const rule = getAccountRule();
  let sortCode = '';
  if(userCountryCode === 'GB'){
    sortCode = document.getElementById('sortCode')?.value.trim() || '';
    if(!/^\d{6}$/.test(sortCode)) return showMsg('UK: Enter 6-digit Sort Code - e.g. 200000');
  }
  let routing = '';
  if(userCountryCode === 'US'){
    routing = document.getElementById('routingNum')?.value.trim() || '';
    if(!/^\d{9}$/.test(routing)) return showMsg('US: Enter 9-digit Routing Number - e.g. 021000021');
  }
  if(!acct) return showMsg(`Enter your ${rule.name} account number - e.g. ${rule.example}`);
  if(!/^\d+$/.test(acct)) return showMsg(`${rule.name}: Account number must be numbers only`);
  if(acct.length < rule.min || acct.length > rule.max) return showMsg(`❌ ${rule.msg}. You entered ${acct.length} digits. Example: ${rule.example}`);
  if(/^(\d)\1{5,}$/.test(acct)) return showMsg('Account number looks fake - all same digit');
  if(!name || name.split(' ').length < 2) return showMsg('Enter Account Name as on bank - First + Last');
  if(!amt || amt < 100) return showMsg('Minimum withdrawal is '+fmt(100));
  if(amt > currentBalance) return showMsg('Insufficient balance. You have '+fmt(currentBalance));
  if(!currentUserId && typeof supabase !== 'undefined'){
    try{
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if(authUser) currentUserId = authUser.id;
    }catch(e){}
  }
  if(!currentUserId) return showMsg('Session expired. Please go to Login page and login again, then try withdraw.');
  isWithdrawing = true;
  const btnEl = btn || event?.target?.closest('button');
  const oldText = btnEl ? btnEl.innerHTML : '';
  if(btnEl){ btnEl.disabled = true; btnEl.style.opacity='0.6'; btnEl.innerHTML='⏳ Processing...'; }
  try{
    const user = JSON.parse(localStorage.getItem('nexvera_user') || '{}');
    const payload = {
      user_id: currentUserId, user_email: user.email || currentLoan?.email, user_name: user.name || currentLoan?.name,
      country: userCountry, currency: userCurrency,
      bank: bank, account_number: acct, account_name: name,
      amount: amt, balance_before: currentBalance, status: 'pending',
      note: note
    };
    let { error } = await supabase.from('loan_withdrawals').insert([{...payload, sort_code: sortCode, routing_number: routing}]);
    if(error && (error.message.includes('sort_code') || error.message.includes('routing_number') || error.message.includes('note') || error.message.includes('column'))){
      delete payload.note;
      const retry = await supabase.from('loan_withdrawals').insert([{...payload, sort_code: sortCode, routing_number: routing}]);
      error = retry.error;
    }
    if(error){ showMsg('Withdrawal failed: '+error.message); return; }
    closeWithdraw();
    document.getElementById('acctNum').value=''; document.getElementById('acctName').value=''; document.getElementById('withdrawAmt').value='';
    if(document.getElementById('withdrawNote')) document.getElementById('withdrawNote').value='';
    if(document.getElementById('otherBankName')) document.getElementById('otherBankName').value='';
    if(document.getElementById('sortCode')) document.getElementById('sortCode').value='';
    if(document.getElementById('routingNum')) document.getElementById('routingNum').value='';
    await render();
    showMsg(`✅ Withdrawal Request Sent! ${fmt(amt)} to ${bank} - Pending Admin Approval.`);
  }catch(e){ showMsg('Error: '+e.message); }
  finally{
    isWithdrawing = false;
    if(btnEl){ btnEl.disabled = false; btnEl.style.opacity='1'; btnEl.innerHTML = oldText || 'Confirm Withdrawal →'; }
  }
}
window.confirmWithdraw=confirmWithdraw;
render();
