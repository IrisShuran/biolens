/* Open a scientific connection when its ordinary hash link is followed. */
(() => {
  const main = document.getElementById('mapMain');
  if (!main) return;
  function openConnection(hash) {
    if (!hash?.startsWith('#')) return;
    const item = document.getElementById(hash.slice(1));
    if (item?.matches('details.map-connection')) item.open = true;
  }
  main.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    // The language handler may already have expanded a fragment into a full URL.
    const destination = new URL(link.href, location.href);
    if (destination.origin === location.origin && destination.pathname === location.pathname) openConnection(destination.hash);
  });
  window.addEventListener('hashchange', () => openConnection(location.hash));
  openConnection(location.hash);
})();
