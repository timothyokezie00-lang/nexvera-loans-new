// auth-guard.js - LOCK v2: Instant kick, no balance flash
(function() {
  const path = (window.location.pathname.split('/').pop() || '').toLowerCase();
  const PUBLIC_PAGES = ['', 'index.html', 'apply.html', 'login.html', 'admin-login.html'];
  if (PUBLIC_PAGES.includes(path)) return;
  
  // Hide page immediately so hacker no see balance before check
  document.documentElement.style.visibility = 'hidden';
  
  function kick() {
    localStorage.removeItem('nexvera_user');
    localStorage.removeItem('nexvera_last_loan');
    sessionStorage.setItem('nexvera_after_login', window.location.pathname);
    window.location.href = 'login.html?need_login=1&msg=' + encodeURIComponent('Login first or Apply for a Loan to access this page.');
  }
  
  // FAST CHECK 1: No saved user at all = kick instantly, no need wait Supabase
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem('nexvera_user') || 'null'); } catch (e) { saved = null; }
  if (!saved || !saved.id || !saved.email) {
    kick();
    return;
  }
  
  // FAST CHECK 2: Verify real Supabase session (cannot fake)
  async function verify() {
    try {
      if (typeof supabase === 'undefined' || !supabase.auth) {
        // supabase.js not loaded yet - wait a bit then re-check
        setTimeout(verify, 200);
        return;
      }
      const { data } = await supabase.auth.getSession();
      const realUser = data?.session?.user || null;
      if (!realUser || realUser.id !== saved.id) {
        try { await supabase.auth.signOut(); } catch (e) {}
        kick();
        return;
      }
      // Passed - show page
      document.documentElement.style.visibility = 'visible';
    } catch (e) {
      kick();
    }
  }
  verify();
})();