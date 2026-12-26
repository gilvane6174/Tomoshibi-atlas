// 吉岡美術館の入口：静寂の棟と毒の棟をタブで切り替える。毒の棟は、タブを押すまで出さない（museum.css と対）
// 選んだ棟は保存しない。展示から「戻る」で帰ったときだけ、履歴の中の印を見て、開いていた棟を出す
(function () {
  'use strict';
  const D = document;
  const tabs = [...D.querySelectorAll('#mu-tabs .mu-tab')];
  const wing = (a) => D.getElementById(a.hash.slice(1));
  if (tabs.length !== 2 || !tabs.every(wing)) return;
  const show = (id) => {
    for (const a of tabs) {
      const on = a.hash === '#' + id;
      a.setAttribute('aria-selected', String(on));
      a.tabIndex = on ? 0 : -1;
      wing(a).classList.toggle('mu-on', on);
    }
  };
  const nav = D.getElementById('mu-tabs');
  nav.setAttribute('role', 'tablist');
  for (const a of tabs) {
    a.id = 'tab-' + a.hash.slice(1);
    a.setAttribute('role', 'tab');
    a.removeAttribute('aria-current');
    a.setAttribute('aria-controls', a.hash.slice(1));
    wing(a).setAttribute('role', 'tabpanel');
    wing(a).setAttribute('aria-labelledby', a.id);
    const pick = () => {
      show(a.hash.slice(1));
      history.replaceState({ wing: a.hash.slice(1) }, '');
    };
    a.addEventListener('click', (e) => {
      e.preventDefault();
      pick();
    });
    a.addEventListener('keydown', (e) => {
      if (e.key === ' ') {
        e.preventDefault();
        pick();
      } else if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
        // 矢印では印だけを動かす（毒の棟が、うっかり開かないように。開くのは Enter かスペース）
        e.preventDefault();
        const to = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : 1 - tabs.indexOf(a);
        tabs[to].focus();
      }
    });
  }
  D.body.classList.add('mu-tabbed');
  const back = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
  show(back && history.state?.wing === 'wing-poison' ? 'wing-poison' : 'wing-quiet');
})();
