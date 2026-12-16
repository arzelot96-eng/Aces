(() => {
  const version = document.currentScript.dataset.build;
  if (!/^\d+$/.test(version)) return;
  const interval = 60000;
  let last = 0, busy = false, done = false;
  const params = new URL(location.href).searchParams;
  if (params.has('refresh') && !params.has('code') && !location.hash) {
    const clean = new URL(location.href);
    clean.searchParams.delete('refresh');
    if (Number(params.get('build')) === Number(version)) clean.searchParams.delete('build');
    history.replaceState(history.state,'',clean.href);
  }
  const oldLink = ['build','version','v'].some(key => {
    const value = params.get(key);
    return /^\d+$/.test(value) && Number(value) < Number(version);
  });

  function notify(next, staleLink = false) {
    if (done) return;
    done = true;
    clearInterval(timer);
    document.removeEventListener('visibilitychange',check);
    window.removeEventListener('online',check);
    window.removeEventListener('pageshow',restore);
    const box = document.createElement('aside');
    box.setAttribute('role','status');
    box.style.cssText = 'box-sizing:border-box;position:fixed;right:12px;bottom:max(12px,env(safe-area-inset-bottom));max-width:calc(100vw - 24px);z-index:2147483646;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:10px 14px;padding:13px 15px;border:1px solid #ac805d;border-radius:6px;color:#f3d4ae;background:linear-gradient(125deg,#391b26,#160e13);box-shadow:0 6px 26px #0009;font:15px/1.4 system-ui';
    box.textContent = staleLink ? '✦ Ссылка устарела' : '✦ Доступна новая версия сайта';
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Обновить сайт';
    button.style.cssText = 'padding:9px 16px;margin:0;border:1px solid #bf906b;border-radius:3px;background:linear-gradient(#762e43,#401a27);color:#ffe0bb;font:inherit;cursor:pointer';
    button.onclick = () => {
      const url = new URL(location.href);
      url.searchParams.delete('version');
      url.searchParams.delete('v');
      url.searchParams.set('build',next);
      url.searchParams.set('refresh',String(Date.now()));
      location.replace(url.href);
    };
    box.append(button);
    const place = () => {
      const parent = Array.from(document.querySelectorAll('dialog[open]:modal')).at(-1) || document.body;
      if (box.parentElement !== parent) {
        box.style.position = parent===document.body?'fixed':'static';
        box.style.marginTop = parent===document.body?'0':'12px';
        parent.append(box);
      }
    };
    document.body.append(box);
    if (window.CSS?.supports('selector(:modal)')) {
      place();
      new MutationObserver(place).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
    }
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
      if (/^\d+$/.test(next) && Number(next)>Number(version)) notify(next);
    } catch { /* Retry on the next visible minute. */ }
    finally { clearTimeout(timeout); busy = false; }
  }
  function restore(e) {
    if (e.persisted) {last = 0;check();}
  }
  const timer = setInterval(check,interval);
  document.addEventListener('visibilitychange',check);
  window.addEventListener('online',check);
  window.addEventListener('pageshow',restore);
  if (oldLink) notify(version,true);
  else check();
})();