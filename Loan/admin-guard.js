// admin-guard.js - LOCK for Admin only. Create this as a NEW file.
(function() {
  const path = (window.location.pathname.split('/').pop() || '').toLowerCase();
  // Only lock admin.html, don't lock other pages
  if (path !== 'admin.html') return;
  
  // Hide page immediately so hacker no see Admin data before check
  document.documentElement.style.visibility = 'hidden';
  
  const isAdmin = localStorage.getItem('nexvera_admin') === 'true';
  const loginAt = Number(localStorage.getItem('nexvera_admin_login_at') || 0);
  
  // Auto-logout admin after 12 hours
  const expired = loginAt && (Date.now() - loginAt > 12 * 60 * 60 * 1000);
  
  if (!isAdmin || expired) {
    localStorage.removeItem('nexvera_admin');
    localStorage.removeItem('nexvera_admin_login_at');
    sessionStorage.setItem('nexvera_admin_after', window.location.pathname);
    window.location.href = 'admin-login.html?need_admin=1&msg=' + encodeURIComponent('Admin login required to access Admin page.');
    return;
  }
  
  // Passed - show Admin page
  document.documentElement.style.visibility = 'visible';
})();