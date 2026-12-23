// dashboard.js - FIXED: Sum ALL approved loans with remaining > 0
// SCORE RULE: Show score ONLY if loan is APPROVED. Pending / Rejected = "--"
let currentLoan = null;
let latestLoan = null;
function showToast(m, isErr){
  const t=document.getElementById('toast');
  t.textContent=m; t.style.background=isErr?'#ef4444':'#22c55e'; t.style.color=isErr?'#fff':'#000'; t.style.display='block';
  setTimeout(()=>t.style.display='none',4000);
}
function symFor(cur){
  if(cur==='NGN') return '₦'; if(cur==='GBP') return '£'; if(cur==='EUR') return '€';
  if(cur==='GHS') return 'GH₵'; if(cur==='KES') return 'KSh'; if(cur==='ZAR') return 'R'; if(cur==='INR') return '₹';
  return '$';
}
function scoreTextFor(loan){
  if((loan.status||'').toLowerCase()==='approved') return loan.score || '--';
  return '--';
}
async function getPaidForLoan(userId, loanId){
  try{
    const { data: reps } = await supabase.from('loan_repayments').select('amount').eq('user_id', userId).eq('loan_id', loanId).eq('status','paid');
    return (reps||[]).reduce((s,r)=> s + Number(r.amount||0), 0);
  }catch(e){ return 0; }
}
async function loadDashboard(){
  const user = JSON.parse(localStorage.getItem('nexvera_user') || '{}');
  if(!user.id || typeof supabase === 'undefined'){ window.location.href='login.html'; return; }
  const { data: loans, error } = await supabase.from('loan_applications').select('*').eq('user_id', user.id).order('created_at',{ascending:false});
  if(error){ document.getElementById('historyList').innerHTML='<p class="empty">Error: '+error.message+'</p>'; return; }
  if(!loans || !loans.length){
    document.getElementById('statusBadge').textContent='NO LOAN YET';
    document.getElementById('creditScore').textContent='--';
    document.getElementById('historyList').innerHTML='<p class="empty">No history yet.<br>Your application from Apply page will show here.</p>';
    return;
  }
  latestLoan = loans[0];

  // FIX: Collect ALL approved loans, no break for first one
  const approvedLoans = loans.filter(x => (x.status||'').toLowerCase()==='approved');
  let activeList = [];
  let totalPaid = 0, totalRemaining = 0, totalRepayAll = 0, totalAmountAll = 0, monthlyAll = 0;
  for(const cand of approvedLoans){
    const p = await getPaidForLoan(user.id, cand.id);
    const rem = Math.max(0, Number(cand.total_repay||0) - p);
    totalPaid += p;
    totalRepayAll += Number(cand.total_repay||0);
    totalAmountAll += Number(cand.amount||0);
    monthlyAll += Number(cand.total_repay||0) / (Number(cand.months||3) || 3);
    if(rem > 0) activeList.push({ ...cand, _paid: p, _remaining: rem });
  }

  let active = null;
  if(activeList.length){
    // Aggregated active loan - SUM of all
    const first = activeList[0];
    totalRemaining = activeList.reduce((s,l)=>s+l._remaining,0);
    active = {
      ...first,
      amount: totalAmountAll,
      total_repay: totalRepayAll,
      months: activeList.reduce((s,l)=>s+Number(l.months||0),0),
      _paid: totalPaid,
      _remaining: totalRemaining,
      _count: activeList.length,
      _ids: activeList.map(l=>String(l.id)),
      _monthly: monthlyAll
    };
  } else if(approvedLoans.length){
    // All approved but fully paid
    const lastApproved = approvedLoans[0];
    const p = await getPaidForLoan(user.id, lastApproved.id);
    active = { ...lastApproved, _paid: p, _remaining: 0, _count: 1, _ids: [String(lastApproved.id)], _monthly: 0 };
    totalPaid = p; totalRemaining = 0;
  } else {
    const p = await getPaidForLoan(user.id, latestLoan.id);
    active = { ...latestLoan, _paid: p, _remaining: Math.max(0, Number(latestLoan.total_repay||0)-p), _count: 1, _ids: [String(latestLoan.id)], _monthly: Number(latestLoan.total_repay||0)/(Number(latestLoan.months||3)||3) };
    totalPaid = p; totalRemaining = active._remaining;
  }

  currentLoan = active;
  const l = active;
  const sym = symFor(l.currency);
  const status = (l.status||'pending').toLowerCase();
  const paid = l._paid || 0;
  const remaining = l._remaining ?? Math.max(0, Number(l.total_repay||0) - paid);
  const originalTotal = Number(l.total_repay||0);
  const displayTotal = (status === 'approved') ? remaining : originalTotal;
  const monthly = l._monthly || (displayTotal / (l.months||3));
  document.getElementById('userName').textContent = user.name || l.name || 'Guest';
  document.getElementById('countryLabel').textContent = '📍 Country: ' + (l.country||user.country||'-') + ' • ' + (l.currency||'');
  document.getElementById('loanAmountBig').textContent = sym + Number(displayTotal||0).toLocaleString();
  document.getElementById('loanMonthsText').textContent = (l.months||3) + ' Months' + (l._count>1 ? ' • '+l._count+' Loans' : '');
  document.getElementById('rateText').textContent = 'Interest ' + (Number(l.monthly_rate||0)*100) + '%/month';
  document.getElementById('creditScore').textContent = scoreTextFor(l);
  document.getElementById('monthlyPay').textContent = sym + Math.round(monthly).toLocaleString();
  document.getElementById('totalPay').textContent = sym + Math.round(remaining).toLocaleString() + (paid > 0 ? ` (Paid: ${sym}${paid.toLocaleString()})` : '');
  const badge = document.getElementById('statusBadge');
  const bankBtn = document.getElementById('bankBtn');
  const hint = document.getElementById('bankHint');
  if(status==='approved'){
    badge.className='status approved';
    badge.textContent = remaining <= 0 ? 'FULLY PAID ✓' : (l._count>1 ? 'APPROVED ✓ - '+l._count+' ACTIVE LOANS' : 'APPROVED ✓ - ACTIVE LOAN');
    document.getElementById('nextPay').textContent = remaining <= 0 ? 'Fully Paid ✅' : sym + Math.round(monthly).toLocaleString() + ' / month';
    bankBtn.className='btn btn-bank'; bankBtn.textContent='🏦 Open My Nexvera Bank →';
    hint.textContent = remaining <= 0 ? 'You have fully repaid your active loan.' : `Remaining to repay: ${sym}${remaining.toLocaleString()}. Money is in your Nexvera Bank.`;
  } else if(status==='rejected'){
    badge.className='status rejected'; badge.textContent='REJECTED';
    document.getElementById('nextPay').textContent='-';
    bankBtn.className='btn btn-locked'; bankBtn.textContent='🔒 Bank Locked - Loan Rejected';
    hint.textContent = (l.reject_reason ? 'Reason: '+l.reject_reason+' • ' : '') + 'You can apply again with smaller amount.';
  } else {
    badge.className='status pending'; badge.textContent='PENDING REVIEW ⏳';
    document.getElementById('nextPay').textContent='After Approval';
    bankBtn.className='btn btn-locked'; bankBtn.textContent='🔒 Bank Locked - Waiting For Approval';
    hint.textContent='Your Nexvera Bank account will unlock once admin approves your loan.';
  }
  const latestCard = document.getElementById('latestAppCard');
  const latestBox = document.getElementById('latestAppBox');
  if(latestCard && latestBox){
    if(!(l._ids||[]).includes(String(latestLoan.id))){
      const ls = symFor(latestLoan.currency);
      const lstat = (latestLoan.status||'').toUpperCase();
      const lcol = latestLoan.status==='approved' ? '#22c55e' : latestLoan.status==='rejected' ? '#ef4444' : '#eab308';
      latestCard.style.display = 'block';
      latestBox.innerHTML = `<b>${ls}${Number(latestLoan.amount).toLocaleString()} • ${latestLoan.months} Months</b> — <b style="color:${lcol}">${lstat}</b><br><small>${new Date(latestLoan.created_at).toLocaleString()}${latestLoan.reject_reason ? `<br><span style="color:#ef4444">Reason: ${latestLoan.reject_reason}</span>` : ''}</small><br><span style="color:#64748b">This is your newest application. Your active loan above is NOT affected.</span>`;
    } else { latestCard.style.display = 'none'; }
  }
  document.getElementById('historyList').innerHTML = loans.map(x=>{
    const s = symFor(x.currency);
    const col = x.status==='approved' ? '#22c55e' : x.status==='rejected' ? '#ef4444' : '#eab308';
    const tag = (l._ids||[]).includes(String(x.id)) ? ' • ACTIVE' : '';
    const showScore = (x.status||'').toLowerCase()==='approved';
    return `<div class="loan-row"><div><b>${s}${Number(x.amount).toLocaleString()} • ${x.months} Months</b><br><small>${new Date(x.created_at).toLocaleString()} • Score ${showScore ? x.score : '--'}</small></div><b style="color:${col}">${(x.status||'').toUpperCase()}${tag}</b></div>`;
  }).join('');
  localStorage.setItem('nexvera_last_loan', JSON.stringify({ user_id: user.id, name: l.name, email: l.user_email, amount: Number(l.amount), months: l.months, totalRepay: Number(l.total_repay), score: (l.status||'').toLowerCase()==='approved' ? l.score : null, monthlyRate: Number(l.monthly_rate), country: l.country, country_code: l.country_code, currency: l.currency, status: l.status, id: l.id }));
}
function tryOpenBank(){
  if(!currentLoan) return showToast('No loan yet', true);
  if((currentLoan.status||'').toLowerCase()!=='approved') return showToast('Bank is locked until Admin approves your loan. Current active loan status: ' + currentLoan.status, true);
  window.location.href='bank.html';
}
window.tryOpenBank = tryOpenBank;
loadDashboard();
