// 学び直し・仕事の準備のページだけの動き（外部への通信なし。文字は書き換えない。HTML は作らない）
// - 画面に入った見出し・リンクを、下からふわっと出す（JavaScript が動かないときは最初から全部見える）
// - 目次の、いま読んでいる章に印をつける
// - 上の細い線で、ページのどこまで読んだかを示す
// - 空（太陽・満月・葉・星）を、本文よりゆっくり動かして奥行きを出す
// 「動きを減らす」設定のときは、出す動きと奥行きの動きをしない
const root = document.documentElement;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
root.classList.add('lp-js');

// 一覧の中の順番で、出るタイミングを少しずつずらす（最大8件分）
for (const list of document.querySelectorAll('.lp-list')) {
  [...list.children].forEach((li, i) => li.style.setProperty('--d', `${Math.min(i % 10, 8) * 70}ms`));
}

const items = [...document.querySelectorAll('.lp-reveal')];
const showAll = () => items.forEach((el) => el.classList.add('is-in'));
if (reduce.matches || !('IntersectionObserver' in window)) showAll();
else {
  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      }
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.06 },
  );
  items.forEach((el) => io.observe(el));
  // 印刷するときは全部を見せる
  window.addEventListener('beforeprint', showAll);
}

// 目次：いま読んでいる章
const links = new Map([...document.querySelectorAll('.lp-toc a[href^="#"]')].map((a) => [a.getAttribute('href').slice(1), a]));
if ('IntersectionObserver' in window && links.size) {
  const io2 = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        const a = links.get(en.target.id);
        if (!a || !en.isIntersecting) continue;
        for (const x of links.values()) x.classList.remove('is-active');
        a.classList.add('is-active');
      }
    },
    { rootMargin: '-35% 0px -60% 0px' },
  );
  document.querySelectorAll('.lp-sec[id]').forEach((s) => io2.observe(s));
}

// 読んだ位置の線と、空の奥行き
const bar = document.querySelector('.lp-progress span');
let ticking = false;
function update() {
  ticking = false;
  const max = root.scrollHeight - window.innerHeight;
  const y = window.scrollY;
  if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
  root.style.setProperty('--lp-sy', reduce.matches ? '0' : String(Math.min(y, 1400)));
}
window.addEventListener(
  'scroll',
  () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  },
  { passive: true },
);
window.addEventListener('resize', update, { passive: true });
update();
