// «Почему так» (design-review/2026-12-01-hub/GRAMMAR-FORMAT.md): explanations prepared per dialog line + word.
// Owner-approved pilot 1.12 (dialogs 01–03, 20 entries). source "ai" until the owner/course author reviews → «Пояснение от ИИ».
// Key: dialog id → entries { line: index in DIALOGS[].lines, word: head word as in the line, span?: whole construction }.
export const GRAMMAR = {
  "01nor": [
    {"line":0,"word":"våken","form":"прилагательное","why":"Норвежцы говорят не «я проснулся», а «я бодрствующий»: er + прилагательное. Слово не меняется, пока подлежащее в единственном числе.","example":["Hun er våken.","Она не спит."],"source":"ai"},
    {"line":1,"word":"Vær","form":"приказ","why":"Чтобы отдать приказ, берут основу глагола: være → vær. Никаких окончаний.","example":["Kom hit!","Иди сюда!"],"source":"ai"},
    {"line":1,"word":"sover","form":"настоящее время","why":"В настоящем времени глагол один на всех лиц: jeg sover, mamma sover, de sover. Просто добавь -er к основе.","example":["Vi sover.","Мы спим."],"source":"ai"},
    {"line":2,"word":"skal","span":"skal jeg hjelpe","form":"намерение","why":"Skal тут значит «сейчас сделаю, не волнуйся»: обещание. Глагол стоит перед «jeg», потому что фраза началась со «så»: глагол всегда на втором месте.","example":["Så skal jeg gå.","Тогда я пойду."],"source":"ai"},
    {"line":3,"word":"deg","form":"возвратное местоимение","why":"Vaske deg буквально «мыть тебя»: по-норвежски умываются, «моя себя». Меняется по лицу: meg, deg, seg.","example":["Jeg vasker meg.","Я умываюсь."],"source":"ai"},
    {"line":4,"word":"må","form":"долженствование","why":"После må глагол идёт в начальной форме и без å: må kle, må lage.","example":["Du må sove.","Тебе нужно спать."],"source":"ai"},
    {"line":7,"word":"pleier","form":"«обычно»","why":"Pleie å + глагол значит «обычно делать». Здесь å нужно, в отличие от kan и må.","example":["Jeg pleier å stå opp tidlig.","Я обычно встаю рано."],"source":"ai"},
  ],
  "02nor": [
    {"line":1,"word":"Skal","span":"Skal du kjøpe","form":"вопрос без вопросительного слова","why":"Чтобы спросить «да или нет», поставь глагол на первое место: Du skal → Skal du? Интонации тут недостаточно.","example":["Skal du bli med?","Ты пойдёшь с нами?"],"source":"ai"},
    {"line":2,"word":"må","span":"må ha","form":"«нужно купить»","why":"Må ha буквально «нужно иметь», а в магазине это значит «нужно купить». Ha после må без å.","example":["Jeg må ha melk.","Мне нужно молоко."],"source":"ai"},
    {"line":4,"word":"Lager","form":"вопрос","why":"Тот же приём: глагол первым, и вопрос готов. Lager du mat? значит «Готовишь?».","example":["Spiser du fisk?","Ты ешь рыбу?"],"source":"ai"},
    {"line":5,"word":"råd","span":"har ikke råd til å spise","form":"устойчивый оборот","why":"Ha råd til å значит «позволить себе». Ikke стоит после глагола: har ikke råd.","example":["Jeg har ikke råd til å kjøpe det.","Я не могу себе это позволить."],"source":"ai"},
    {"line":7,"word":"Tomatene","form":"определённая форма","why":"Артикль в норвежском приклеивается к концу слова: tomater (помидоры) → tomatene («те самые помидоры»).","example":["Eplene er billige.","Яблоки дешёвые."],"source":"ai"},
    {"line":9,"word":"Den","form":"мужской род","why":"Salat мужского рода (en salat), поэтому «он» это den. Для слов среднего рода будет det.","example":["Den er billig.","Он дешёвый (о салате)."],"source":"ai"},
  ],
  "03nor": [
    {"line":1,"word":"lyst","span":"har lyst på","form":"«хочется чего-то»","why":"Ha lyst på + существительное значит «хочется чего-то». С глаголом будет ha lyst til å.","example":["Jeg har lyst på kaffe.","Хочу кофе."],"source":"ai"},
    {"line":2,"word":"bli","span":"bli med","form":"глагол с частицей","why":"Bli med значит «пойти за компанию». Частица меняет смысл: bli это «становиться», bli med это «пойти вместе».","example":["Vil du bli med?","Пойдёшь с нами?"],"source":"ai"},
    {"line":3,"word":"skal","span":"i dag skal jeg","form":"глагол на втором месте","why":"Фраза началась с «сегодня», и глагол встал сразу за ним, а подлежащее после: i dag skal jeg. Это главное правило норвежского порядка слов.","example":["I morgen skal vi reise.","Завтра мы уезжаем."],"source":"ai"},
    {"line":4,"word":"gleder","span":"gleder meg til å","form":"возвратный глагол","why":"Glede seg til значит «ждать с радостью». Meg меняется по лицу: jeg gleder meg, du gleder deg. После til идёт å.","example":["Jeg gleder meg til å se deg.","Жду встречи с тобой."],"source":"ai"},
    {"line":4,"word":"norske","form":"множественное число","why":"Прилагательное во множественном числе получает -e: norsk → norske. «De er norske»: «они норвежцы».","example":["Vi er glade.","Мы рады."],"source":"ai"},
    {"line":7,"word":"spiser","span":"Hjemme spiser vi","form":"глагол на втором месте","why":"То же правило: начали с «дома», и глагол сразу следом, потом «мы».","example":["Her bor vi.","Здесь мы живём."],"source":"ai"},
    {"line":8,"word":"noen","form":"«несколько»","why":"Noen + множественное число значит «какие-нибудь, несколько»: noen blomster.","example":["Jeg tar noen epler.","Я возьму несколько яблок."],"source":"ai"},
  ],
};
