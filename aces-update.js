(() => {
  const script = document.currentScript;
  const version = script.dataset.build;
  if (!/^\d+$/.test(version)) return;
  const interval = 60000;
  let last = Date.now(), busy = false, done = false;
  function notify(next) {
    const box = document.createElement('aside');
    box.setAttribute('role','status');
    box.style.cssText = 'position:fixed;right:16px;bottom:16px;max-width:calc(100vw - 32px);z-index:2147483646;display:flex;align-items:center;flex-wrap:wrap;gap:12px;padding:14px 18px;border:1px solid #ac805d;border-radius:6px;color:#f3d4ae;background:linear-gradient(125deg,#391b26,#160e13);box-shadow:0 6px 26px #0009;font:15px/1.4 system-ui';
    box.textContent = '✦ Доступна новая версия сайта';
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Обновить';
    button.style.cssText = 'padding:9px 16px;border:1px solid #bf906b;border-radius:3px;background:linear-gradient(#762e43,#401a27);color:#ffe0bb;font:inherit;cursor:pointer';
    button.onclick = () => {
      const url = new URL(location.href);
      url.searchParams.set('build',next);
      location.replace(url.href);
    };
    box.append(button);
    document.body.append(box);
  }
  async function check() {
    if (done || busy || document.hidden || !navigator.onLine || Date.now()-last < interval) return;
    busy = true;
    last = Date.now();
    const ctrl = new AbortController();
    const timeout = setTimeout(()=>ctrl.abort(),10000);
    try {
      const response = await fetch('./aces-version.txt?m='+Math.floor(last/interval),
        {cache:'no-store',credentials:'omit',signal:ctrl.signal});
      if (!response.ok) return;
      const next = (await response.text()).trim();
      if (!/^\d+$/.test(next) || Number(next)<=Number(version)) return;
      notify(next);
      done = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange',check);
      window.removeEventListener('online',check);
    } catch { /* Retry on the next visible minute. */ }
    finally { clearTimeout(timeout); busy = false; }
  }
  const timer = setInterval(check,interval);
  document.addEventListener('visibilitychange',check);
  window.addEventListener('online',check);
})();