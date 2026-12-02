// «Как пользоваться» guide (HOW-TO SPEC §3, AD 2.12): a list of cards, one per screen. v1 = list only, no detail screens.
// Thumbnails: top crop of the live light frames (img/g/*.webp, 192×228 = 3× of 64×76); the same image in both themes.
import { register, back } from '../core/router.js?v=1e1513ab1b';
import { L } from '../core/i18n.js?v=1e1513ab1b';
import { icon } from '../core/icons.js?v=1e1513ab1b';
import { typo } from '../core/typo.js?v=1e1513ab1b';

const CARDS = [
  ['listen', 'Слушать', 'Listen', 'Диалог по кругу, без текста. Экран можно заблокировать — звук не прервётся.', 'The dialogue on repeat, no text. You can lock the screen — sound keeps playing.'],
  ['follow', 'Следить', 'Follow', 'Подсвечивается звучащее слово. Нажми слово — перевод и карточка. Перевод фразы — кнопка внизу.', 'The word being spoken lights up. Tap a word for translation and a card. Phrase translation — the button at the bottom.'],
  ['speak', 'Говорить', 'Speak', 'Говоришь ты, диктор молчит. Нажми «Я говорю» — время идёт в кольцо. Строка по нажатию звучит один раз.', 'You speak, the narrator is silent. Tap «I am speaking» and the time goes into the ring. A tapped line plays once.'],
  ['cards', 'Мои карточки', 'My Cards', 'Сюда попадают нажатые слова. «Повторить» — короткая тренировка.', 'Words you tapped land here. «Review» is a short practice.'],
  ['ring', 'Кольцо дня', 'Daily ring', 'Растёт, только пока звучит диалог или идёт проговаривание. Цель — 3 часа.', 'Grows only while a dialogue plays or you are speaking. Goal: 3 hours.'],
  ['path', 'Весь путь', 'Full path', 'Все диалоги по порядку. Текущий отмечен на линии.', 'All dialogues in order. The current one is marked on the line.'],
  ['breaks', 'Перерывы', 'Breaks', 'Приложение само предлагает перерыв. Крестик сворачивает окно, перерыв продолжится.', 'The app offers breaks itself. ✕ folds the window, the break keeps going.'],
];

const BACK = icon('chevron-left');

register('guide', app => {
  app.innerHTML =
    '<div class="top"><button class="hb round" id="bk" aria-label="' + L('Назад', 'Back') + '">' + BACK + '</button></div>' +
    '<h1 class="h1 pg-t gd-t">' + L('Как пользоваться', 'How to use') + '</h1>' +
    '<ul class="gd">' + CARDS.map(([k, tr, te, br, be]) =>
      '<li class="gd-c" data-k="' + k + '"><img src="img/g/' + k + '.webp" alt="" width="64" height="76" loading="lazy" decoding="async">' +
      '<span class="gd-x"><b>' + L(tr, te) + '</b><small>' + L(br, be) + '</small></span></li>').join('') + '</ul>';
  typo(app);
  app.querySelector('#bk').onclick = back;
});
