import '../styles/fonts-zh.css';
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/zh.css';
import '../styles/typography-lab.css';
const schemes = {
  a: { letter:'A', wm:'/brand/wordmark-a.svg', note:'宋体为骨，金为光；标题疏排，正文克制。' },
  b: { letter:'B', wm:'/brand/wordmark-b.svg', note:'文楷为肉，朱砂为记；标题与正文形成书页的非对称关系。' },
  c: { letter:'C', wm:'/brand/wordmark-c.svg', note:'无衬线为骨，精确网格与克制层级；神秘感来自留白而非装饰。' },
};
const q = new URLSearchParams(location.search);
let scheme = schemes[q.get('scheme')] ? q.get('scheme') : 'a';
const specimen = document.querySelector('#specimen');
function setScheme(k) {
  scheme = k;
  document.body.classList.remove('scheme-a','scheme-b','scheme-c');
  document.body.classList.add(`scheme-${k}`);
  specimen.dataset.scheme = k;
  document.querySelectorAll('.scheme-switch button').forEach(b => b.classList.toggle('on', b.dataset.scheme === k));
  document.querySelector('#wordmark').src = schemes[k].wm;
  document.querySelector('#brandMark').src = schemes[k].wm;
  document.querySelector('#schemeLetter').textContent = schemes[k].letter;
  document.querySelector('#schemeNote').textContent = schemes[k].note;
}
document.querySelectorAll('.scheme-switch button').forEach(b => b.addEventListener('click', () => setScheme(b.dataset.scheme)));
document.querySelectorAll('.view-switch button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.view-switch button').forEach(x => x.classList.remove('on'));
  b.classList.add('on');
  specimen.classList.toggle('mobile', b.dataset.view === 'mobile');
}));
setScheme(scheme);
