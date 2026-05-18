export function $(sel, root=document){
  return root.querySelector(sel);
}

export function $all(sel, root=document){
  return Array.from(root.querySelectorAll(sel));
}

export function uid(prefix='id'){
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

export function safeText(v, fallback=''){
  const s = (v ?? '').toString();
  return s.trim() ? s : fallback;
}

export function clamp(n, min, max){
  return Math.max(min, Math.min(max, n));
}

export function debounce(fn, ms=500){
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

export function toLines(s){
  return (s ?? '').toString().split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
}

export function commaListToArray(s){
  return (s ?? '')
    .toString()
    .split(',')
    .map(x=>x.trim())
    .filter(Boolean);
}

export function htmlEscape(str=''){
  return (str ?? '')
    .toString()
    .replaceAll('&','&amp;')
    .replaceAll('<','<')
    .replaceAll('>','>')
    .replaceAll('"','"')
    .replaceAll("'",'&#039;');
}

