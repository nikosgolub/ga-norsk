// «Как пользоваться» guide (HOW-TO SPEC §3, AD 2.12): a list of cards, one per screen. v1 = list only, no detail screens.
// Each card leads with a 40 circle + 20 glyph, the «Что нового» icon language (AD 2.12: screen-crop thumbs didn't read at 64×76).
import { register, back } from '../core/router.js?v=a373c60cd9';
import { L } from '../core/i18n.js?v=a373c60cd9';
import { icon } from '../core/icons.js?v=a373c60cd9';
import { ringSVG } from '../core/ring.js?v=a373c60cd9';
import { typo } from '../core/typo.js?v=a373c60cd9';

const CARDS = [
  ['listen', 'headphones', 'Слушать', 'Listen', 'Диалог по кругу, без текста. Экран можно заблокировать — звук не прервётся.', 'The dialogue on repeat, no text. You can lock the screen — sound keeps playing.'],
  ['follow', 'eye', 'Следить', 'Follow', 'Подсвечивается звучащее слово. Нажми слово — перевод и карточка. Перевод фразы — кнопка внизу.', 'The word being spoken lights up. Tap a word for translation and a card. Phrase translation — the button at the bottom.'],
  ['speak', 'mic', 'Говорить', 'Speak', 'Говоришь ты, диктор молчит. Нажми «Я говорю» — время идёт в кольцо. Строка по нажатию звучит один раз.', 'You speak, the narrator is silent. Tap «I am speaking» and the time goes into the ring. A tapped line plays once.'],
  ['cards', 'gallery-vertical-end', 'Мои карточки', 'My Cards', 'Сюда попадают нажатые слова. «Повторить» — короткая тренировка.', 'Words you tapped land here. «Review» is a short practice.'],
  ['ring', 'RING', 'Кольцо дня', 'Daily ring', 'Растёт, только пока звучит диалог или идёт проговаривание. Цель — 3 часа.', 'Grows only while a dialogue plays or you are speaking. Goal: 3 hours.'],
  ['path', 'route', 'Весь путь', 'Full path', 'Все диалоги по порядку. Текущий отмечен на линии.', 'All dialogues in order. The current one is marked on the line.'],
  ['breaks', 'coffee', 'Перерывы', 'Breaks', 'Приложение само предлагает перерыв. Крестик сворачивает окно, перерыв продолжится.', 'The app offers breaks itself. ✕ folds the window, the break keeps going.'],
];

const BACK = icon('chevron-left');

register('guide', app => {
  app.innerHTML =
    '<div class="top"><button class="hb round" id="bk" aria-label="' + L('Назад', 'Back') + '">' + BACK + '</button></div>' +
    '<h1 class="h1 pg-t gd-t">' + L('Как пользоваться', 'How to use') + '</h1>' +
    '<ul class="gd">' + CARDS.map(([k, g, tr, te, br, be]) =>
      '<li class="gd-c" data-k="' + k + '"><span class="gd-i" aria-hidden="true">' + (g === 'RING' ? ringSVG(20, 2, 1 / 3) : icon(g, 20)) + '</span>' +
      '<span class="gd-x"><b>' + L(tr, te) + '</b><small>' + L(br, be) + '</small></span></li>').join('') + '</ul>';
  typo(app);
  app.querySelector('#bk').onclick = back;
});
