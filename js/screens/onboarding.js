// Онбординг «Как это работает» — 4 экрана (тексты утверждены владельцем 28.11, пока только русский).
import { register, back } from '../core/router.js?v=15270de48e';
import { update } from '../core/store.js?v=15270de48e';

const SLIDES = [
  { img: 'img/onboarding-3.webp', pos: '50% 0%', h: 'Язык учат ушами и ртом', p: 'Как с велосипедом: правила не помогают, помогает практика. Уши учатся различать звуки, речь — произносить. Это метод Николая Замяткина: сначала очень много слушать, потом очень громко проговаривать.' },
  { img: 'img/onboarding-1.webp', h: 'Сначала слушай', p: 'Диалог по кругу, без текста, пока губы сами не начнут повторять. Первые 2–3 дня — без текста. Первые диалоги занимают неделю-две и больше. Кажется, что ничего не происходит. Происходит: мозг учится делить кашу звуков на слова. Это и есть прогресс, просто невидимый. Несколько дней не различать слова — нормально. Слушай в наушниках — экран можно блокировать, звук не прервётся.' },
  { img: 'img/onboarding-2.webp', pos: '50% 20%', h: 'Потом следи и говори', p: 'Смотри в текст, пока слышишь каждое слово. Потом проговаривай вслух, подражая интонации дикторов, — громче, чем кажется удобным. Правила и перевод — по желанию, не вместо слушания.' },
  { img: 'img/onboarding-4.webp', pos: '50% 25%', h: 'Три часа в день', p: 'День засчитан, только если было три часа чистого времени: слушание и проговаривание вместе. Время складывается из отрезков не короче 20 минут: час утром, час в обед, час вечером — всё идёт в одно кольцо. Лучший час — первый после пробуждения, до соцсетей. Первые диалоги самые долгие, дальше быстрее: поздние проходят за 3–5 дней.' }
];

const nb = t => t.replace(/ ([^ ]{1,3}) /g, ' $1\u00a0').replace(/([^ ]+) ([^ ]+) ([^ ]+)$/, '$1\u00a0$2\u00a0$3')   // без висячих коротких слов и вдов
  .replace(/(\d)–(\d)/g, '$1\u2060–\u2060$2').replace(/(\p{L})-(\p{L})/gu, '$1\u2060-\u2060$2');   // ranges «2–3», «неделю-две» never break (AD 10.12); after the short-word pass so «2–3» still counts as short
const nbH = t => t.replace(/ ([^ ]+)$/, '\u00a0$1');   // titles: glue only the last two words (3.12: three glued words + typo() left «Три часа — цель, не порог» with no break point)
register('onboarding', app => {
  let i = 0;
  const done = () => update(s => { s.onboarded = true; (s.news || (s.news = {})).w1 = true; });   // a new user never gets «Что нового» w1 (HOW-TO SPEC §2)
  const draw = () => {
    const s = SLIDES[i], last = i === SLIDES.length - 1;
    app.innerHTML =
      '<div class="ob"><div class="top"><span class="t"></span>' + (last ? '' : '<button class="skip" id="skip">Пропустить</button>') + '</div>' +
      '<div class="ob-art">' + '<img src="' + s.img + '" alt="" width="640" height="640"' + (s.pos ? ' style="object-position:' + s.pos + '"' : '') + '>' + '</div>' +
      '<h1 class="h1">' + nbH(s.h) + '</h1><p class="ob-p">' + nb(s.p) + '</p>' +
      '<div class="ob-foot"><div class="dots" aria-hidden="true">' + SLIDES.map((_, k) => '<i class="' + (k === i ? 'on' : '') + '"></i>').join('') + '</div>' +
      '<button class="btn" id="next">' + (last ? 'Начать' : 'Дальше') + '</button></div></div>';
    app.querySelector('#next').onclick = () => { if(last){ done(); back(); } else { i++; draw(); } };
    const sk = app.querySelector('#skip'); if(sk) sk.onclick = () => { done(); back(); };
  };
  document.documentElement.classList.add('is-ob');
  draw();
  return () => { document.documentElement.classList.remove('is-ob'); done(); };     // выход любым способом (в т.ч. кнопка «Назад» Telegram) считается просмотром
});
