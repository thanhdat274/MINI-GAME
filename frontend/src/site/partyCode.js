const key = 'party'
export function partyCode() { try { return sessionStorage.getItem(key) } catch { return null } }
export function setPartyCode(code) {
  try { if (code) sessionStorage.setItem(key, code); else sessionStorage.removeItem(key) } catch {}
}
