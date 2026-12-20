/**
 * Auth-Guard: Prüft Login, sendet Token mit, bietet Logout
 */
(function() {
  const token = localStorage.getItem('fd_token');
  if (!token && !window.location.pathname.includes('login')) {
    window.location.href = '/login.html';
    return;
  }

  // Wenn auf geschützter Seite: Profil laden & Logout-Button einfügen
  if (token && !window.location.pathname.includes('login')) {
    // Logout-Button in Header einfügen
    const nav = document.querySelector('nav');
    if (nav) {
      const logoutBtn = document.createElement('a');
      logoutBtn.href = '#';
      logoutBtn.textContent = 'Abmelden';
      logoutBtn.style.marginLeft = 'auto';
      logoutBtn.style.color = 'var(--color-danger)';
      logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.removeItem('fd_token');
        window.location.href = '/login.html';
      });
      nav.appendChild(logoutBtn);
    }

    // API-Calls mit Auth-Header
    const originalFetch = window.fetch;
    window.fetch = function(...args) {
      let [url, options = {}] = args;
      if (typeof url === 'string' && url.startsWith('/api/')) {
        options.headers = {
          ...options.headers,
          'Authorization': 'Bearer ' + token
        };
      }
      return originalFetch(url, options);
    };
  }
})();
