function cleanPath(path) {
  return path.replace(/^#\//, '/').replace(/^#guess\?/, '/doan-tu?')
    .replace(/^\/(sac-sao|uno)(?=\/?(?:\?|$))/i, '/UNO')
    .replace(/^(.+)\/(?=\?|$)/, '$1')
}

export function currentRoute() {
  const {hash,pathname,search}=location
  const legacy=hash.startsWith('#/') || hash.startsWith('#guess?')
  const path=cleanPath(legacy ? hash : pathname+search)
  if ((legacy || path!==pathname+search) && /^\/(?!\/)/.test(path)) {
    history.replaceState(history.state,'',path)
  }
  return location.pathname+location.search
}

export function goTo(path) {
  const url=new URL(cleanPath(path),location.origin)
  if (url.origin!==location.origin || url.href===location.href) return
  history.pushState(null,'',url)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

export function listenRoutes(navigate) {
  function click(e) {
    if (e.defaultPrevented || e.button!==0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const link=e.target.closest?.('a[href^="/"]')
    if (!link || link.target || link.hasAttribute('download') || link.origin!==location.origin) return
    if (!/^\/[\w-]*(?:\/[\w-]+)?$/.test(link.pathname) || link.pathname.startsWith('/api/')) return
    e.preventDefault()
    if (link.href===location.href) navigate()
    else goTo(link.href)
  }
  document.addEventListener('click',click)
  window.addEventListener('popstate',navigate)
  return ()=>{
    document.removeEventListener('click',click)
    window.removeEventListener('popstate',navigate)
  }
}
