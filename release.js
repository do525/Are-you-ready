(() => {
  const about = document.getElementById('about');
  document.getElementById('cancel-guest-join').onclick = () => {
    if (document.getElementById('confirm-guest-join-btn').disabled) return;
    const guest = document.getElementById('guest-join-profile-modal');
    guest.classList.remove('open');
    guest.style.display = 'none';
    window.roomSession.pendingRoomCode = null;
    if (!window.roomEngine.connected) window.roomSession.isHost = true;
    if (/^https?:$/.test(location.protocol)) {
      const url = new URL(location.href);
      url.searchParams.delete('r');
      history.replaceState(null, '', url);
    }
  };
  for (const button of document.querySelectorAll('[data-about]')) {
    button.addEventListener('click', () => {
      about.showModal();
      about.querySelector('.about-scroll').scrollTop = 0;
    });
  }
  about.addEventListener('click', e => {
    if (e.target === about) about.close();
  });
  const {publisher, email, privacyUrl} = window.releaseConfig;
  const contact = document.getElementById('publisher');
  const info = contact.querySelector('p');
  if (publisher) info.append(publisher, ' ');
  if (email) {
    const link = document.createElement('a');
    link.href = 'mailto:' + email;
    link.textContent = email;
    info.append(link);
  }
  if (privacyUrl && privacyUrl.startsWith('https://')) {
    const link = document.createElement('a');
    link.href = privacyUrl;
    link.textContent = 'Privacyverklaring';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    info.append(' ', link);
  }
  contact.hidden = !info.textContent;
  if ('serviceWorker' in navigator && window.isSecureContext && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .catch(() => console.warn('De offline versie kon niet worden opgeslagen.'));
    });
  }
})();
