// Онбординг «Как это работает» — 4 экрана (тексты утверждены владельцем 28.11, пока только русский).
import { register, back } from '../core/router.js?v=f977751a85';
import { update } from '../core/store.js?v=f977751a85';

const SLIDES = [
  { img: 'img/onboarding-3.webp', pos: '50% 0%', h: 'Язык учат ушами и ртом', p: 'Как с велосипедом: правила не помогают, помогает практика. Уши учатся различать звуки, речь — произносить. Это метод Николая Замяткина: сначала очень много слушать, потом очень громко проговаривать.' },
  { img: 'img/onboarding-1.webp', h: 'Сначала слушай', p: 'Диалог по кругу, без текста, пока губы сами не начнут повторять. На первых диалогах это часы, на поздних больше. Кажется, что ничего не происходит. Происходит: мозг учится делить кашу звуков на слова. Это и есть прогресс, просто невидимый. Слушай в наушниках — экран можно блокировать, звук не прервётся.' },
  { img: 'img/onboarding-2.webp', pos: '50% 20%', h: 'Потом следи и говори', p: 'Смотри в текст, пока слышишь каждое слово. Потом проговаривай вслух, подражая интонации дикторов, — громче, чем кажется удобным. Правила и перевод — по желанию, не вместо слушания.' },
  { img: 'img/onboarding-4.webp', pos: '50% 25%', h: 'Три часа в день', p: 'Цель — три часа в день, минимум — полтора. Одно кольцо: оно растёт, пока играет диалог или идёшь проговаривание. Первые пять диалогов самые важные, на каждый уходит около двух недель. К тексту переходишь ты сам, когда слышишь все звуки.' }
];

const nb = t => t.replace(/ ([^ ]{1,3}) /g, ' $1\u00a0').replace(/([^ ]+) ([^ ]+) ([^ ]+)$/, '$1\u00a0$2\u00a0$3');   // без висячих коротких слов и вдов
register('onboarding', app => {
  let i = 0;
  const done = () => update(s => { s.onboarded = true; (s.news || (s.news = {})).w1 = true; });   // a new user never gets «Что нового» w1 (HOW-TO SPEC §2)
  const draw = () => {
    const s = SLIDES[i], last = i === SLIDES.length - 1;
    app.innerHTML =
      '<div class="ob"><div class="top"><span class="t"></span>' + (last ? '' : '<button class="skip" id="skip">Пропустить</button>') + '</div>' +
      '<div class="ob-art">' + '<img src="' + s.img + '" alt="" width="640" height="640"' + (s.pos ? ' style="object-position:' + s.pos + '"' : '') + '>' + '</div>' +
      '<h1 class="h1">' + nb(s.h) + '</h1><p class="ob-p">' + nb(s.p) + '</p>' +
      '<div class="ob-foot"><div class="dots" aria-hidden="true">' + SLIDES.map((_, k) => '<i class="' + (k === i ? 'on' : '') + '"></i>').join('') + '</div>' +
      '<button class="btn" id="next">' + (last ? 'Начать' : 'Дальше') + '</button></div></div>';
    app.querySelector('#next').onclick = () => { if(last){ done(); back(); } else { i++; draw(); } };
    const sk = app.querySelector('#skip'); if(sk) sk.onclick = () => { done(); back(); };
  };
  document.documentElement.classList.add('is-ob');
  draw();
  return () => { document.documentElement.classList.remove('is-ob'); done(); };     // выход любым способом (в т.ч. кнопка «Назад» Telegram) считается просмотром
});
