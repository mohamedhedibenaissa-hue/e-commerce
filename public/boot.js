// Animation d'ouverture : une seule fois par visite, jamais dans l'admin.
try {
  if (!sessionStorage.getItem('seen') && !location.pathname.startsWith('/admin')) document.documentElement.classList.add('intro');
  sessionStorage.setItem('seen', '1');
} catch (e) { /* stockage bloqué : pas d'animation */ }
