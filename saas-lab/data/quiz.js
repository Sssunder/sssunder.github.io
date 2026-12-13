(() => {
  'use strict';

  // Без запросов в сеть. Значения из localStorage всегда считаем непроверенными.
  const dimensions = {
    recurring: 'Регулярные платежи',
    noCalls: 'Работа без созвонов',
    avitoFit: 'Продажа через Авито',
    parserLove: 'Работа с большими данными',
    zeroAntibot: 'Независимость от чужих сайтов',
    fastCash: 'Быстрый первый платёж',
    b2bBudget: 'Бюджет бизнеса',
    previewSpeed: 'Скорость сборки превью',
    cleanLegal: 'Ясные права на данные',
    assetValue: 'Повторное использование кода'
  };

  const archetypes = [
    {id:'scout', name:'Снайпер-Парсер', description:'Тебя цепляет момент, когда одна строка в ленте стоит денег. Покажи, что изменилось, когда и для кого. Сначала проверь доступ к данным.'},
    {id:'b2b', name:'Тихий B2B-Инженер', description:'Твой лучший бриф помещается в две таблицы и один вопрос от закупщика. Дай сверить результат руками на пяти строках.'},
    {id:'sales', name:'Авито-Автоматизатор', description:'Ты любишь короткий путь от входящего вопроса до понятной заявки. Покажи покупателю один диалог целиком, включая отказ.'},
    {id:'motion', name:'Визуальный Код-Режиссёр', description:'Клиенту проще выбрать между двумя роликами, чем читать ТЗ. Собери одну сцену так, чтобы второй товар не пришлось анимировать вручную.'},
    {id:'ops', name:'DevSecOps-Архитектор', description:'Тебе интересно поймать сбой и доказать, что его устранили. Покажи два состояния одного стенда и объясни, чего этот тест не проверяет.'}
  ];

  // Метки описывают работу. У каждого варианта суммарный вес критериев равен шести.
  const option = (id, text, feedback, weights, interests = [], styles = []) =>
    ({id,text,feedback,weights,interests,styles});
  const questions = [
    {
      id:'q1', prompt:'Утро. Какое сообщение хочется увидеть первым?',
      options:[
        option('a','«Готов внести 15 000 ₽ за пилот. Что прислать?»','Кофе можно брать большой.',{fastCash:3,avitoFit:2,previewSpeed:1}),
        option('b','«Продлеваем ещё на месяц. Счёт тот же?»','Приятная привычка.',{recurring:4,noCalls:1,assetValue:1}),
        option('c','«Если сойдутся цифры, подключим ещё пять точек».','Первую точку всё равно проверим.',{b2bBudget:3,assetValue:2,recurring:1})
      ]
    },
    {
      id:'q2', prompt:'В архиве 78 000 товаров. Что первым покажешь другу?',
      options:[
        option('a','Как поймал скидку, перед которой цену подняли.','Ценник помнит всё.',{parserLove:3,assetValue:2,recurring:1},['history','feed'],['scout']),
        option('b','Как один болт с тремя названиями нашёлся у двух поставщиков.','Теперь бы ещё сверить фасовку.',{parserLove:3,b2bBudget:2,cleanLegal:1},['match','files'],['b2b']),
        option('c','Как из одной фотки собрал ролик под бит.','Дай глянуть второй кадр.',{previewSpeed:3,avitoFit:1,assetValue:2},['video','design'],['motion']),
        option('d','Как узнал, что импорт завис, хотя сайт был зелёным.','У зелёной лампочки есть алиби.',{recurring:2,assetValue:3,cleanLegal:1},['health','audit'],['ops'])
      ]
    },
    {
      id:'q3', prompt:'Кто реально может дать материал для пробы на этой неделе?',
      options:[
        option('a','Закупщик. У него две выгрузки и несходящиеся цены.','Забираем обезличенный кусок.',{b2bBudget:3,fastCash:2,zeroAntibot:1},['match','files'],['b2b']),
        option('b','Мастер или преподаватель. Покажет, где теряет заявки или оплаты.','У одного клиента уже два сюжета.',{fastCash:2,avitoFit:3,noCalls:1},['intake','ledger'],['sales']),
        option('c','Продавец. Даст свои фото и покажет витрину.','Сразу спроси, что берём для сравнения.',{avitoFit:2,previewSpeed:2,fastCash:2},['video','history'],['motion','scout']),
        option('d','Разработчик. Даст демостенд или правила для агента.','Секреты остаются у владельца.',{cleanLegal:3,assetValue:2,b2bBudget:1},['health','audit'],['ops'])
      ]
    },
    {
      id:'q4', prompt:'Клиент пишет: «Надо созвониться». Твоя реакция?',
      options:[
        option('a','Пусть сначала пришлёт пример. Голосом файл не передашь.','Таблица не перебивает.',{noCalls:4,zeroAntibot:1,previewSpeed:1}),
        option('b','Десять минут, если уже есть задача и бюджет.','Таймер пошёл.',{fastCash:2,avitoFit:2,b2bBudget:2}),
        option('c','С крупным заказчиком сяду и разберу процесс.','Сначала выясни, кто принимает работу.',{b2bBudget:4,recurring:1,assetValue:1})
      ]
    },
    {
      id:'q5', prompt:'Чужой сайт поменял правила доступа. С чем готов жить?',
      options:[
        option('a','Только файлы клиента. Даже кнопка «Войти» мне лишняя.','У CSV хотя бы нет капчи.',{zeroAntibot:3,cleanLegal:2,noCalls:1},['files','match'],['b2b']),
        option('b','Официальная лента с квотой. Учту задержки и пропуски.','Ставим время последнего обновления.',{parserLove:3,recurring:2,assetValue:1},['feed','notice'],['scout']),
        option('c','Бот с разрешением владельца. Без чтения чужих переписок.','Доступ проверяем до продажи.',{cleanLegal:2,recurring:2,avitoFit:2},['chat','inquiries'],['sales']),
        option('d','Контент или стенд свои. В чужую систему не лезу.','Меньше внезапных сюрпризов.',{zeroAntibot:3,cleanLegal:2,assetValue:1},['design','audit'],['motion','ops'])
      ]
    },
    {
      id:'q6', prompt:'На превью два часа. Что будет видно на экране?',
      options:[
        option('a','Лот появился в ленте. В Telegram уже карточка с ценой.','Без пяти дублей, пожалуйста.',{parserLove:3,noCalls:2,previewSpeed:1},['notice','lots'],['scout']),
        option('b','Покупатель назвал бюджет и район. Мастер получил короткий бриф.','Одним «Здравствуйте» меньше.',{avitoFit:3,fastCash:2,previewSpeed:1},['intake','chat'],['sales']),
        option('c','Два ролика из одних фото. Разный темп, один товар.','Можно выбирать без созвона.',{previewSpeed:3,fastCash:2,assetValue:1},['video','design'],['motion']),
        option('d','Проверка нашла проблему. После правки тот же тест проходит.','Вот теперь верю.',{cleanLegal:2,assetValue:2,recurring:2},['health','audit'],['ops'])
      ]
    },
    {
      id:'q7', prompt:'За какую ошибку клиенту особенно обидно платить?',
      options:[
        option('a','Купил пачку по цене коробки. Единицы разные.','А обе строки назывались «шт».',{b2bBudget:3,parserLove:2,fastCash:1},['match','history'],['b2b','scout']),
        option('b','Пропустил в чате запрос, пока листал чужую рекламу.','Сама лента помощи не предложит.',{noCalls:2,recurring:2,parserLove:2},['inquiries','chat'],['sales','scout']),
        option('c','Поздно заметил штрафной пункт в документации.','Нужна страница с условием.',{b2bBudget:3,cleanLegal:1,parserLove:2},['terms','audit'],['b2b','ops']),
        option('d','Форма молчит с пятницы. Узнал от клиента в понедельник.','Звонок вместо мониторинга.',{recurring:3,assetValue:2,noCalls:1},['health','notice'],['ops'])
      ]
    },
    {
      id:'q8', prompt:'Какую поддержку терпишь по вечерам?',
      options:[
        option('a','Сверять переносы занятий, остатки и продления.','Главное, не списать урок дважды.',{noCalls:2,recurring:3,zeroAntibot:1},['ledger','chat'],['sales']),
        option('b','Разбирать спорные совпадения и PDF на полсотни страниц.','Одна строка, три трактовки.',{b2bBudget:3,parserLove:2,cleanLegal:1},['terms','files'],['b2b']),
        option('c','Настраивать пороги и убирать ложные тревоги.','Чтобы телефон не орал на каждый чих.',{recurring:2,assetValue:2,noCalls:2},['health','notice'],['ops','scout']),
        option('d','Один раунд правок. Цвет, крупность, звук. И всё.','Второй раунд отдельно.',{fastCash:2,previewSpeed:2,avitoFit:2},['video','design'],['motion'])
      ]
    },
    {
      id:'q9', prompt:'Что должно остаться после первого заказа?',
      options:[
        option('a','Архив с датами, по которому видно, когда брать товар.','Память длиннее акции.',{assetValue:3,parserLove:2,recurring:1},['history','feed'],['scout']),
        option('b','Бот, где новому клиенту достаточно заменить настройки.','Следующий запуск уже короче.',{assetValue:2,previewSpeed:2,noCalls:2},['intake','ledger'],['sales']),
        option('c','Сцена, в которую подставлю следующие десять товаров.','Монтаж по шаблону без ночной смены.',{assetValue:3,fastCash:2,zeroAntibot:1},['video','design'],['motion']),
        option('d','Набор проверок, которые команда запускает перед выпуском.','Люблю повторяемый результат.',{assetValue:3,cleanLegal:2,b2bBudget:1},['audit','terms'],['ops'])
      ]
    },
    {
      id:'q10', prompt:'На что потратишь первый свободный час сегодня?',
      options:[
        option('a','Настрою одно точное уведомление по разрешённой ленте.','Покажи время и источник.',{parserLove:3,noCalls:2,recurring:1},['notice','feed'],['scout']),
        option('b','Покажу, где в двух файлах теряются деньги.','Одна спорная строка уже годится.',{b2bBudget:2,fastCash:2,zeroAntibot:2},['match','files'],['b2b']),
        option('c','Запишу экран: от вопроса на Авито до готовой заявки.','Оставь в кадре только тестовые данные.',{avitoFit:3,previewSpeed:2,fastCash:1},['intake','chat'],['sales']),
        option('d','Сниму короткое «до и после» на своём проекте.','Два кадра, одна проверяемая разница.',{assetValue:2,previewSpeed:2,cleanLegal:2},['design','audit'],['motion','ops'])
      ]
    }
  ];

  // Каждая тема подходит нескольким проектам. Тематический блок измеряет
  // интерес к типу работы, а баллы бизнес-критериев приходят из чертежей.
  const themes = {
    lots:'новые лоты', inquiries:'запросы в чате', history:'история цен', feed:'разрешённые ленты', notice:'точечные уведомления',
    match:'сверка позиций', files:'файлы заказчика', terms:'разбор документов',
    intake:'отбор заявок', chat:'диалоги в Telegram', ledger:'учёт операций',
    video:'товарное видео', design:'визуальное превью', health:'контроль доступности',
    audit:'проверка рисков'
  };
  const features = {
    'price-archive-saas':['history','feed','match','notice'],
    'b2b-pricelist-matcher':['match','files','ledger'],
    'listing-sniper-radar':['notice','feed','history','lots'],
    'avito-lead-qualifier':['intake','chat','inquiries'],
    'tg-chat-lead-radar':['notice','chat','inquiries','feed'],
    'tender-ai-triage':['terms','files','audit','feed'],
    'tutor-master-crm-bot':['ledger','chat','notice'],
    'motion-by-code-factory':['video','design','files'],
    'mini-uptime-guard':['health','notice','audit'],
    'vibeshield-agency-pro':['audit','files','design']
  };

  const angles = {
    'price-archive-saas':'Сравни две даты по одному артикулу и покажи разницу до скидки.',
    'b2b-pricelist-matcher':'Проверь пять строк из двух прайсов с разной фасовкой.',
    'listing-sniper-radar':'Покажи новый лот и его цену в разрешённой ленте.',
    'avito-lead-qualifier':'Проведи одну заявку от вопроса до брифа с бюджетом и районом.',
    'tg-chat-lead-radar':'Покажи, как бот с разрешения админа выделяет запрос среди рекламы.',
    'tender-ai-triage':'Найди спорный пункт и дай ссылку на его страницу.',
    'tutor-master-crm-bot':'Проверь, что перенос занятия не списывает вторую оплату.',
    'motion-by-code-factory':'Смонтируй два варианта из одних фото и покажи их рядом.',
    'mini-uptime-guard':'На своём стенде поймай отказ формы и сообщи о восстановлении.',
    'vibeshield-agency-pro':'Сравни две версии правил агента на локальных примерах.'
  };

  const method = '55% оценки дают десять критериев: в каждом ответе шесть баллов распределены между приоритетами. 45% даёт доля совпавших тематических меток. Архетип выбирается по голосам за стиль работы, при равенстве помогают приоритеты. Пропуски не учитываются. Если тематических ответов нет, считаются только критерии. Проценты округлены. При точном равенстве выше идея с меньшим номером. Это оценка совместимости, не вероятность продажи.';
  const criteria = Object.keys(dimensions);
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);

  function score(answers, blueprints = window.SAAS_BLUEPRINTS) {
    // Идентификаторы вместо индексов: изменение порядка показа не меняет результат.
    const votes = Object.fromEntries(criteria.map(k => [k,0]));
    const work = Object.fromEntries(Object.keys(themes).map(k => [k,0]));
    const styles = new Map(archetypes.map(a => [a.id,0]));
    let answered = 0;
    for (const q of questions) {
      if (!answers || !own(answers,q.id)) continue;
      const chosen = q.options.find(o => o.id === answers[q.id]);
      if (!chosen) continue;
      ++answered;
      for (const [k,v] of Object.entries(chosen.weights)) votes[k] += v;
      for (const k of chosen.interests) ++work[k];
      for (const k of chosen.styles) styles.set(k,styles.get(k)+2/chosen.styles.length);
    }
    const empty = {archetype:null,ranked:[],preferences:[],answered:0,tie:false};
    if (!answered) return empty;
    if (!Array.isArray(blueprints)) throw new TypeError('Не найдены чертежи.');
    const total = Object.values(votes).reduce((a,b) => a+b,0);
    const interests = Object.keys(work).filter(k => work[k]).sort((a,b) => work[b]-work[a]);
    const count = Object.values(work).reduce((a,b) => a+b,0);
    const priorities = criteria.filter(k => votes[k]).sort((a,b) => votes[b]-votes[a]);
    const preferences = priorities.slice(0,3).map(k => dimensions[k]);
    if (interests.length) preferences.splice(2,1,themes[interests[0]]);

    // Обе дроби приводим к одному целому знаменателю. Рейтинг и равенство
    // сравниваем по числителю до округления для интерфейса.
    const denominator = 9*total*(count || 1);
    const results = blueprints.map(b => {
      if (!b || !own(features,b.id) || !b.scores ||
          criteria.some(k => !Number.isInteger(b.scores[k]) || b.scores[k]<1 || b.scores[k]>10)) {
        throw new TypeError('Проверь идентификатор и оценки идеи.');
      }
      const s = b.scores;
      const utility = priorities.reduce((sum,k) => sum + votes[k]*(s[k]-1),0);
      const shared = interests.filter(k => features[b.id].includes(k));
      const overlap = shared.reduce((sum,k) => sum+work[k],0);
      const numerator = count ? 55*utility*count + 45*overlap*9*total : 100*utility;
      const match = Math.round(numerator / denominator);
      const strongest = [...priorities].sort((a,b) => votes[b]*(s[b]-1)-votes[a]*(s[a]-1));
      const reasons = [];
      const k = strongest[0];
      if (shared.length) reasons.push('Совпало: '+shared.slice(0,2).map(t => themes[t]).join(', ')+'. '+dimensions[k]+': '+s[k]+'/10.');
      else reasons.push(dimensions[k]+': '+s[k]+'/10. '+(count?'По типу работы совпадений нет.':'Оценка только по условиям запуска.'));
      reasons.push(angles[b.id]);
      return {id:b.id,num:b.num,match,reasons,numerator};
    }).sort((a,b) => b.numerator-a.numerator || a.num-b.num);
    const ranked = results.map(({id,match,reasons}) => ({id,match,reasons}));
    const tie = results.length>1 && results[0].numerator===results[1].numerator;
    const fallback = {
      scout:votes.parserLove+votes.noCalls, b2b:votes.b2bBudget+votes.zeroAntibot,
      sales:votes.avitoFit+votes.fastCash, motion:votes.previewSpeed+votes.assetValue,
      ops:votes.cleanLegal+votes.recurring
    };
    const archetype = [...archetypes].sort((a,b) =>
      styles.get(b.id)-styles.get(a.id) || fallback[b.id]-fallback[a.id])[0];
    return {archetype,ranked,preferences,answered,tie};
  }

  // Контрольные наборы нужны только для проверки. Алгоритм их не читает.
  function sample(name, choices, expectedWinner, expectedArchetype) {
    return {name,answers:Object.fromEntries(questions.map((q,i) => [q.id,choices[i]])),expectedWinner,expectedArchetype};
  }
  const personas = [
    sample('Охота за сменой цены','baccbaacab','price-archive-saas','scout'),
    sample('Сверка закупки без созвонов','cbaaababbb','b2b-pricelist-matcher','b2b'),
    sample('Меньше пустых заявок','abbbcbbabc','avito-lead-qualifier','sales'),
    sample('Короткие ролики из фото','accadccdcd','motion-by-code-factory','motion'),
    sample('Сбои на стенде','bddadddcdd','mini-uptime-guard','ops')
  ];

  window.SAAS_QUIZ = {dimensions,archetypes,questions,score,method,personas};
})();

