// 期間限定の情報：終わりの日時（until）を過ぎたら、画面に出さない。
// ふだんは毎時の組み立てで外れるが、自動の更新が止まっても、終わった呼びかけが残らないようにする。
export const isOver = (it, now = Date.now()) => typeof it?.until === 'string' && now >= Date.parse(it.until);
// これから来るいちばん近い期限（無ければ Infinity）
export const nextUntil = (items, now = Date.now()) => (items || []).reduce((n, it) => { const u = Date.parse(it?.until || ''); return u > now && u < n ? u : n; }, Infinity);
export const dropOver = (doc, now = Date.now()) => (Array.isArray(doc?.items) && doc.items.some((it) => isOver(it, now)) ? { ...doc, items: doc.items.filter((it) => !isOver(it, now)) } : doc);
