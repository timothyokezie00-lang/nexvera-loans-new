// dashboard.js - FIXED: Sum ALL approved/active loans, not only latest
let userSymbol = localStorage.getItem('nexvera_symbol') || '₦';
let paid = 0, totalRepayAll = 0, totalAmountAll = 0;

function fmt(n){ return userSymbol + Math.round(n||0).toLocaleString('en-US'); }
function showMsg(m){ const t=document.getElementById('toast'); if(!t) return; t.textContent=m; t.style.display='block'; clearTimeout(window._t); window._t=setTimeout(()=>t.style.display='none',5000); }

async function load(){
  const user = JSON.parse(localStorage.getItem('nexvera_user')||'{}');
  const uid = user.id || null;
  document.getElementById('userName').textContent = user.name || user.email || 'Guest';
  document.getElementById('countryLabel').textContent = '📍 Country: ' + (localStorage.getItem('nexvera_country') || user.country || '...');

  if(!uid || typeof supabase === 'undefined'){
    document.getElementById('historyList').innerHTML = '<p class="empty">Login to see your loans.</p>';
    return;
  }

  try{
    // 1. Get ALL applications, no limit(1)
    const {data:rows} = await supabase.from('loan_applications').select('*').eq('user_id',uid).order('created_at',{ascending:false});
    const all = rows || [];

    // 2. Active = approved / active / disbursed / running
    const activeLoans = all.filter(l => ['approved','active','disbursed','running'].includes((l.status||'').toLowerCase()));
    const latest = all[0] || null;

    // 3. Get ALL paid repayments, sum am
    const {data:reps} = await supabase.from('loan_repayments').select('*').eq('user_id',uid).eq('status','paid');
    paid = (reps||[]).reduce((s,r)=>s+Number(r.amount||0),0);

    // 4. SUM active loans
    totalRepayAll = activeLoans.reduce((s,l)=>s+Number(l.total_repay||0),0);
    totalAmountAll = activeLoans.reduce((s,l)=>s+Number(l.amount||0),0);
    const totalMonths = activeLoans.reduce((s,l)=>s+Number(l.months||0),0);
    const monthlyAll = activeLoans.reduce((s,l)=>s+(Number(l.total_repay||0)/Number(l.months||1)),0);
    const owe = Math.max(0, totalRepayAll - paid);

    // 5. Show Active Loan Card - SUMMED
    if(activeLoans.length){
      const badge = document.getElementById('statusBadge');
      badge.textContent = activeLoans.length > 1 ? 'APPROVED • '+activeLoans.length+' ACTIVE LOANS' : 'APPROVED';
      badge.className = 'status approved';
      document.getElementById('activeLabel').textContent = activeLoans.length > 1 ? 'Your Active Loans ('+activeLoans.length+')' : 'Your Active Loan';
      document.getElementById('loanAmountBig').textContent = fmt(owe);
      document.getElementById('loanMonthsText').textContent = totalMonths + ' Months Total';
      document.getElementById('rateText').textContent = 'Interest ' + (activeLoans[0].monthly_rate || 10) + '%/month';
      document.getElementById('creditScore').textContent = activeLoans[0].score || '--';
      document.getElementById('monthlyPay').textContent = fmt(monthlyAll);
      document.getElementById('totalPay').textContent = fmt(owe);
      // Next payment = 30 days after earliest active loan
      const firstDate = new Date(activeLoans[activeLoans.length-1].created_at);
      firstDate.setDate(firstDate.getDate()+30);
      document.getElementById('nextPay').textContent = firstDate.toLocaleDateString();

      // Unlock Bank
      const bankBtn = document.getElementById('bankBtn');
      bankBtn.textContent = '🏦 Open Nexvera Bank →';
      bankBtn.classList.remove('btn-locked');
      bankBtn.classList.add('btn-bank');
      document.getElementById('bankHint').textContent = 'Your Bank is unlocked. You have '+activeLoans.length+' active loan(s).';
    } else if(latest){
      // No active yet, show latest application status (pending / rejected)
      const badge = document.getElementById('statusBadge');
      badge.textContent = (latest.status||'PENDING').toUpperCase();
      badge.className = 'status ' + ((latest.status||'').toLowerCase()==='rejected' ? 'rejected' : 'pending');
      document.getElementById('loanAmountBig').textContent = fmt(latest.amount||0);
      document.getElementById('totalPay').textContent = fmt(latest.total_repay||0);
      document.getElementById('monthlyPay').textContent = fmt((latest.total_repay||0)/(latest.months||1));
      document.getElementById('creditScore').textContent = '--';
    } else {
      document.getElementById('statusBadge').textContent = 'NO LOAN YET';
      document.getElementById('loanAmountBig').textContent = fmt(0);
    }

    // 6. Latest Application Card - show ONLY if latest is NOT part of active, e.g. new pending
    const latestCard = document.getElementById('latestAppCard');
    if(latest && !activeLoans.find(l=>l.id===latest.id)){
      latestCard.style.display = 'block';
      document.getElementById('latestAppBox').innerHTML = `
        Amount: <b>${fmt(latest.amount)}</b><br>
        Total to Repay: <b>${fmt(latest.total_repay)}</b><br>
        Months: <b>${latest.months}</b><br>
        Status: <b>${(latest.status||'').toUpperCase()}</b><br>
        Date: <b>${new Date(latest.created_at).toLocaleDateString()}</b>`;
    } else {
      latestCard.style.display = 'none';
    }

    // 7. History - show ALL loans, not only latest
    const hist = document.getElementById('historyList');
    if(!all.length) hist.innerHTML = '<p class="empty">No applications yet.<br>Apply for your first loan.</p>';
    else hist.innerHTML = all.map(l=>{
      const st = (l.status||'').toLowerCase();
      const color = st==='approved'||st==='active'||st==='disbursed' ? '#166534' : st==='rejected' ? '#991b1b' : '#854d0e';
      return `<div class="loan-row"><span>${fmt(l.amount)} • ${l.months} months • ${new Date(l.created_at).toLocaleDateString()}</span><span style="color:${color};font-weight:800">${(l.status||'').toUpperCase()}</span></div>`;
    }).join('');

  }catch(e){ console.log(e); showMsg('Error loading dashboard: '+e.message); }
}

function tryOpenBank(){
  const badge = document.getElementById('statusBadge');
  if(badge && badge.textContent.includes('APPROVED')){
    window.location.href = 'bank.html';
  } else {
    showMsg('🔒 Bank locked. Wait for admin approval.');
  }
}

load();
