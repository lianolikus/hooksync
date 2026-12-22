import type { Language } from '../types/hooksync';

export const LANGUAGE_LABELS: Record<Language, string> = {
  ru: 'Русский',
  uk: 'Українська',
  en: 'English',
};

export const LANGUAGE_CODES: Record<Language, string> = {
  ru: 'RU',
  uk: 'UK',
  en: 'EN',
};

export const SPEECH_LOCALES: Record<Language, string> = {
  ru: 'ru-RU',
  uk: 'uk-UA',
  en: 'en-US',
};

export interface Translations {
  brand: string;
  nav: {
    tracker: string;
    rescue: string;
    patterns: string;
    progress: string;
  };
  hero: {
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
  };
  tracker: {
    activeProject: string;
    changeProject: string;
    row: string;
    of: string;
    stitches: string;
    left: string;
    rowDone: string;
    projectDone: string;
    plusStitch: string;
    minusStitch: string;
    nextRow: string;
    prevRow: string;
    undo: string;
    simulateClick: string;
    audioTitle: string;
    audioSubtitle: string;
    micStart: string;
    micStop: string;
    micUnsupported: string;
    micError: string;
    calibrateStart: string;
    calibrateProgress: string;
    calibrated: string;
    notCalibrated: string;
    sensitivity: string;
    paceLabel: string;
    spmUnit: string;
    energyLabel: string;
    voiceTitle: string;
    voiceSubtitle: string;
    voiceListen: string;
    voiceStop: string;
    voicePlaceholder: string;
    voiceSend: string;
    voiceReadRow: string;
    voiceSpeedLabel: string;
    voiceLastHeard: string;
    voiceReply: string;
    voiceThinking: string;
    quickCommandsLabel: string;
    currentStepTitle: string;
    recoveryTipLabel: string;
    quickCommands: string[];
    spokenRemaining: (left: number, row: number) => string;
    spokenRowStart: (row: number, instruction: string) => string;
    spokenNoProject: string;
    spokenPaused: string;
    spokenResumed: string;
    spokenFaster: string;
    spokenSlower: string;
    spokenUndo: string;
    spokenNextRow: (row: number) => string;
    spokenRowComplete: (row: number) => string;
  };
  rescue: {
    title: string;
    subtitle: string;
    uploadTitle: string;
    uploadHint: string;
    takePhoto: string;
    useSample: string;
    noteLabel: string;
    notePlaceholder: string;
    projectLinkLabel: string;
    noProjectOption: string;
    analyzeCta: string;
    analyzing: string;
    resultTitle: string;
    emptyTitle: string;
    emptyBody: string;
    errorsTitle: string;
    unravelTitle: string;
    rowsToUndo: string;
    stitchesToUndo: string;
    markerLabel: string;
    twistsTitle: string;
    twistsSubtitle: string;
    preventionTitle: string;
    saveToHistory: string;
    savedToast: string;
    historyTitle: string;
    historyEmpty: string;
    deleteBtn: string;
    severityLabels: {
      low: string;
      medium: string;
      high: string;
    };
    difficultyLabels: {
      easy: string;
      medium: string;
      bold: string;
    };
    errorImageRequired: string;
  };
  patterns: {
    title: string;
    subtitle: string;
    tabs: {
      library: string;
      idea: string;
      media: string;
      youtube: string;
    };
    librarySubtitle: string;
    openInTracker: string;
    viewTutorial: string;
    rowsCount: string;
    sourceLabels: {
      starter: string;
      'ai-idea': string;
      photo: string;
      pdf: string;
      youtube: string;
      text: string;
      custom: string;
    };
    skillLabels: {
      beginner: string;
      intermediate: string;
      advanced: string;
    };
    ideaLabel: string;
    ideaPlaceholder: string;
    skillLabel: string;
    hookLabel: string;
    yarnLabel: string;
    mediaLabel: string;
    mediaHint: string;
    mediaChoose: string;
    mediaNoteLabel: string;
    mediaNotePlaceholder: string;
    youtubeLabel: string;
    youtubePlaceholder: string;
    textPasteLabel: string;
    textPastePlaceholder: string;
    generateCta: string;
    generating: string;
    errorInputRequired: string;
    tutorialBack: string;
    materialsTitle: string;
    glossaryTitle: string;
    stepsTitle: string;
    markDone: string;
    readStep: string;
    startTracking: string;
    deletePattern: string;
  };
  progress: {
    title: string;
    subtitle: string;
    kpis: {
      stitches: string;
      rows: string;
      rescues: string;
      projects: string;
    };
    projectsTitle: string;
    emptyProjects: string;
    openBtn: string;
    deleteBtn: string;
    newProjectTitle: string;
    newProjectName: string;
    newProjectRows: string;
    newProjectStitches: string;
    createProjectBtn: string;
    syncTitle: string;
    syncSignedOut: string;
    syncSignedIn: string;
    signInBtn: string;
    signOutBtn: string;
    syncing: string;
    syncError: string;
    installTitle: string;
    installBody: string;
    installBtn: string;
    installIosBtn: string;
    installIosTitle: string;
    installIosStep1: string;
    installIosStep2: string;
    installInstalled: string;
    closeBtn: string;
    offlineBanner: string;
  };
  common: {
    errorGeneric: string;
    retry: string;
    loading: string;
    cancel: string;
    close: string;
    language: string;
    hook: string;
    yarn: string;
    localMode: string;
    cloudMode: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  ru: {
    brand: 'HookSync',
    nav: {
      tracker: 'Трекер',
      rescue: 'Спасение',
      patterns: 'Схемы',
      progress: 'Прогресс',
    },
    hero: {
      title: 'Не распускай всё. Спасай и вяжи в ритме.',
      subtitle: 'Умный помощник по спасению ошибок по фото, голосовой счётчик петель по звуку крючка и пошаговые схемы из фото, PDF и YouTube.',
      primaryCta: 'Открыть счётчик',
      secondaryCta: 'Спасти ошибку',
    },
    tracker: {
      activeProject: 'Активный проект',
      changeProject: 'Сменить проект',
      row: 'Ряд',
      of: 'из',
      stitches: 'петель',
      left: 'осталось',
      rowDone: 'Ряд завершён',
      projectDone: 'Проект завершён',
      plusStitch: '+1 петля',
      minusStitch: '-1',
      nextRow: 'След. ряд',
      prevRow: 'Пред. ряд',
      undo: 'Отменить',
      simulateClick: 'Тест клика',
      audioTitle: 'Акустический счётчик',
      audioSubtitle: 'Распознаёт ритмичный «шурх» и «щелчок» вашего крючка через микрофон',
      micStart: 'Включить микрофон',
      micStop: 'Пауза микрофона',
      micUnsupported: 'Микрофон недоступен в этом браузере. Используйте кнопку теста или +1 петля.',
      micError: 'Нет доступа к микрофону. Разрешите доступ в настройках браузера.',
      calibrateStart: 'Калибровка (5 петель)',
      calibrateProgress: 'Сделайте ещё петель для калибровки:',
      calibrated: 'Профиль крючка настроен',
      notCalibrated: 'Стандартный профиль',
      sensitivity: 'Чувствительность',
      paceLabel: 'Темп вязания',
      spmUnit: 'пет/мин',
      energyLabel: 'Уровень сигнала',
      voiceTitle: 'Голосовой наставник',
      voiceSubtitle: 'Слушает команды и читает схему вслух со скоростью вашего вязания',
      voiceListen: 'Слушать команду',
      voiceStop: 'Остановить голос',
      voicePlaceholder: 'Например: «ХакСинк, начни ряд 3» или «сколько петель осталось?»',
      voiceSend: 'Выполнить',
      voiceReadRow: 'Озвучить ряд',
      voiceSpeedLabel: 'Скорость речи',
      voiceLastHeard: 'Последняя команда',
      voiceReply: 'Ответ HookSync',
      voiceThinking: 'Думаю над ответом...',
      quickCommandsLabel: 'Быстрые команды',
      currentStepTitle: 'Текущий шаг',
      recoveryTipLabel: 'Если сбились в этом ряду',
      quickCommands: [
        'ХакСинк, сколько петель осталось?',
        'ХакСинк, начни ряд 2',
        'Следующий ряд',
        'Повтори инструкцию',
      ],
      spokenRemaining: (left, row) => {
        const mod10 = left % 10;
        const mod100 = left % 100;
        const word =
          mod10 === 1 && mod100 !== 11
            ? 'петля'
            : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
            ? 'петли'
            : 'петель';
        return `В ряду ${row} осталось ${left} ${word}.`;
      },
      spokenRowStart: (row, instruction) => `Начинаем ряд ${row}. ${instruction}`,
      spokenNoProject: 'Сначала выберите или создайте проект.',
      spokenPaused: 'Счётчик на паузе.',
      spokenResumed: 'Продолжаем вязание.',
      spokenFaster: 'Читаю чуть быстрее.',
      spokenSlower: 'Читаю помедленнее.',
      spokenUndo: 'Последнее действие отменено.',
      spokenNextRow: (row) => `Переходим на ряд ${row}.`,
      spokenRowComplete: (row) => `Отлично! Ряд ${row} завершён.`,
    },
    rescue: {
      title: 'Лаборатория спасения',
      subtitle: 'Загрузите фото ошибки: HookSync найдёт пропущенные петли, лишние прибавки и предложит, как исправить минимум — или превратить брак в декор.',
      uploadTitle: 'Фото проблемного участка',
      uploadHint: 'Нажмите, чтобы выбрать фото или снять камерой (JPG, PNG, WEBP)',
      takePhoto: 'Выбрать фото',
      useSample: 'Пример ошибки',
      noteLabel: 'Контекст (по желанию)',
      notePlaceholder: 'Например: 6 ряд, хлопок, крючок 4 мм, тянет край вправо',
      projectLinkLabel: 'Привязать к проекту',
      noProjectOption: 'Без привязки к проекту',
      analyzeCta: 'Найти ошибку и спасти',
      analyzing: 'Изучаю петли и ищу минимальный откат...',
      resultTitle: 'План спасения',
      emptyTitle: 'Покажите участок с ошибкой',
      emptyBody: 'Загрузите своё фото или нажмите «Пример ошибки», чтобы получить разбор ошибок, минимальный роспуск и творческие идеи дизайна.',
      errorsTitle: 'Что обнаружено',
      unravelTitle: 'Минимальный откат',
      rowsToUndo: 'рядов распустить',
      stitchesToUndo: 'петель откатить',
      markerLabel: 'Куда поставить маркер',
      twistsTitle: 'Превратить ошибку в фишку',
      twistsSubtitle: 'Если не хотите распускать — вот как сделать дефект намеренным акцентом',
      preventionTitle: 'Как избежать в будущем',
      saveToHistory: 'Сохранить в журнал спасений',
      savedToast: 'Сохранено в журнал спасений',
      historyTitle: 'Журнал спасений',
      historyEmpty: 'Здесь появятся ваши спасённые проекты и советы.',
      deleteBtn: 'Удалить',
      severityLabels: {
        low: 'Незначительно',
        medium: 'Средняя',
        high: 'Критично',
      },
      difficultyLabels: {
        easy: 'Легко',
        medium: 'Средне',
        bold: 'Смело',
      },
      errorImageRequired: 'Сначала выберите фото или нажмите «Пример ошибки».',
    },
    patterns: {
      title: 'Студия схем',
      subtitle: 'Готовые уроки, генерация схем по идее и удобный разбор из фото, PDF, текста или ссылки на YouTube.',
      tabs: {
        library: 'Библиотека',
        idea: 'Идея / AI',
        media: 'Фото / PDF',
        youtube: 'YouTube / Текст',
      },
      librarySubtitle: 'Нажмите на схему, чтобы открыть пошаговый урок или запустить голосовой счётчик.',
      openInTracker: 'В трекер',
      viewTutorial: 'Открыть урок',
      rowsCount: 'рядов',
      sourceLabels: {
        starter: 'Базовый набор',
        'ai-idea': 'Создано AI',
        photo: 'Из фото',
        pdf: 'Из PDF',
        youtube: 'Из YouTube',
        text: 'Из текста',
        custom: 'Свой проект',
      },
      skillLabels: {
        beginner: 'Новичок',
        intermediate: 'Средний',
        advanced: 'Опытный',
      },
      ideaLabel: 'Опишите, что хотите связать',
      ideaPlaceholder: 'Например: розовая косметичка на молнии плотным узором с бантиком, 12 рядов',
      skillLabel: 'Уровень',
      hookLabel: 'Крючок',
      yarnLabel: 'Пряжа',
      mediaLabel: 'Загрузите фото схемы, изделия или PDF-описание',
      mediaHint: 'Поддерживаются изображения (JPG, PNG, WEBP) и PDF до 12 МБ',
      mediaChoose: 'Выбрать файл',
      mediaNoteLabel: 'Уточнение (по желанию)',
      mediaNotePlaceholder: 'Например: адаптировать на размер S, объяснить простыми словами',
      youtubeLabel: 'Ссылка на YouTube-видео или страницу со схемой',
      youtubePlaceholder: 'https://www.youtube.com/watch?v=...',
      textPasteLabel: 'Или вставьте сырой текст / описание схемы',
      textPastePlaceholder: '1 ряд: 6 сбн в КА (6)\n2 ряд: 6 пр (12)...',
      generateCta: 'Создать пошаговый урок',
      generating: 'Разбираю схему по рядам...',
      errorInputRequired: 'Заполните описание, прикрепите файл или вставьте ссылку/текст.',
      tutorialBack: 'Назад к схемам',
      materialsTitle: 'Материалы',
      glossaryTitle: 'Сокращения',
      stepsTitle: 'Пошаговая инструкция по рядам',
      markDone: 'Готово',
      readStep: 'Озвучить',
      startTracking: 'Запустить голосовой счётчик',
      deletePattern: 'Удалить схему',
    },
    progress: {
      title: 'Прогресс и синхронизация',
      subtitle: 'Следите за своими проектами, спасёнными ошибками и синхронизируйте между телефоном и компьютером.',
      kpis: {
        stitches: 'Петель связано',
        rows: 'Рядов готово',
        rescues: 'Ошибок спасено',
        projects: 'Проектов',
      },
      projectsTitle: 'Мои проекты',
      emptyProjects: 'Пока нет проектов. Создайте свой или выберите из «Схем».',
      openBtn: 'Открыть',
      deleteBtn: 'Удалить',
      newProjectTitle: 'Быстрый пустой счётчик',
      newProjectName: 'Название проекта',
      newProjectRows: 'Рядов',
      newProjectStitches: 'Петель в ряду',
      createProjectBtn: 'Добавить проект',
      syncTitle: 'Синхронизация между устройствами',
      syncSignedOut: 'Сейчас данные хранятся локально. Войдите через Google, чтобы синхронизировать телефон и веб-версию.',
      syncSignedIn: 'Облачная синхронизация активна для аккаунта',
      signInBtn: 'Войти через Google',
      signOutBtn: 'Выйти',
      syncing: 'Синхронизация...',
      syncError: 'Не удалось выполнить вход. Проверьте, разрешены ли всплывающие окна.',
      installTitle: 'Мобильное приложение',
      installBody: 'Установите HookSync на экран телефона или компьютера для работы офлайн с чистым экраном без волокон пряжи.',
      installBtn: 'Установить приложение',
      installIosBtn: 'Как установить на iPhone',
      installIosTitle: 'Установка HookSync на iPhone / iPad',
      installIosStep1: 'Нажмите кнопку «Поделиться» в нижней панели Safari.',
      installIosStep2: 'Прокрутите вниз и выберите «На экран “Домой”».',
      installInstalled: 'HookSync уже установлен как приложение.',
      closeBtn: 'Закрыть',
      offlineBanner: 'Офлайн-режим — изменения сохраняются на устройстве',
    },
    common: {
      errorGeneric: 'Произошла ошибка. Попробуйте ещё раз.',
      retry: 'Повторить',
      loading: 'Загрузка...',
      cancel: 'Отмена',
      close: 'Закрыть',
      language: 'Язык',
      hook: 'Крючок',
      yarn: 'Пряжа',
      localMode: 'Локально',
      cloudMode: 'В облаке',
    },
  },

  uk: {
    brand: 'HookSync',
    nav: {
      tracker: 'Трекер',
      rescue: 'Порятунок',
      patterns: 'Схеми',
      progress: 'Прогрес',
    },
    hero: {
      title: 'Не розпускай усе. Рятуй і в’яжи в ритмі.',
      subtitle: 'Розумний помічник порятунку помилок за фото, голосовий лічильник петель за звуком гачка та покрокові схеми з фото, PDF і YouTube.',
      primaryCta: 'Відкрити лічильник',
      secondaryCta: 'Врятувати помилку',
    },
    tracker: {
      activeProject: 'Активний проєкт',
      changeProject: 'Змінити проєкт',
      row: 'Ряд',
      of: 'з',
      stitches: 'петель',
      left: 'залишилось',
      rowDone: 'Ряд завершено',
      projectDone: 'Проєкт завершено',
      plusStitch: '+1 петля',
      minusStitch: '-1',
      nextRow: 'Наст. ряд',
      prevRow: 'Попер. ряд',
      undo: 'Скасувати',
      simulateClick: 'Тест кліку',
      audioTitle: 'Акустичний лічильник',
      audioSubtitle: 'Розпізнає ритмічний «шурхіт» і «клацання» вашого гачка через мікрофон',
      micStart: 'Увімкнути мікрофон',
      micStop: 'Пауза мікрофона',
      micUnsupported: 'Мікрофон недоступний у цьому браузері. Використовуйте кнопку тесту або +1 петля.',
      micError: 'Немає доступу до мікрофона. Дозвольте доступ у налаштуваннях браузера.',
      calibrateStart: 'Калібрування (5 петель)',
      calibrateProgress: 'Зробіть ще петель для калібрування:',
      calibrated: 'Профіль гачка налаштовано',
      notCalibrated: 'Стандартний профіль',
      sensitivity: 'Чутливість',
      paceLabel: 'Темп в’язання',
      spmUnit: 'пет/хв',
      energyLabel: 'Рівень сигналу',
      voiceTitle: 'Голосовий наставник',
      voiceSubtitle: 'Слухає команди й читає схему вголос зі швидкістю вашого в’язання',
      voiceListen: 'Слухати команду',
      voiceStop: 'Зупинити голос',
      voicePlaceholder: 'Наприклад: «ХакСінк, почни ряд 3» або «скільки петель залишилось?»',
      voiceSend: 'Виконати',
      voiceReadRow: 'Озвучити ряд',
      voiceSpeedLabel: 'Швидкість мовлення',
      voiceLastHeard: 'Остання команда',
      voiceReply: 'Відповідь HookSync',
      voiceThinking: 'Готую відповідь...',
      quickCommandsLabel: 'Швидкі команди',
      currentStepTitle: 'Поточний крок',
      recoveryTipLabel: 'Якщо збилися у цьому ряді',
      quickCommands: [
        'ХакСінк, скільки петель залишилось?',
        'ХакСінк, почни ряд 2',
        'Наступний ряд',
        'Повтори інструкцію',
      ],
      spokenRemaining: (left, row) => {
        const mod10 = left % 10;
        const mod100 = left % 100;
        const word =
          mod10 === 1 && mod100 !== 11
            ? 'петля'
            : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
            ? 'петлі'
            : 'петель';
        return `У ряді ${row} залишилось ${left} ${word}.`;
      },
      spokenRowStart: (row, instruction) => `Починаємо ряд ${row}. ${instruction}`,
      spokenNoProject: 'Спочатку виберіть або створіть проєкт.',
      spokenPaused: 'Лічильник на паузі.',
      spokenResumed: 'Продовжуємо в’язання.',
      spokenFaster: 'Читаю трохи швидше.',
      spokenSlower: 'Читаю повільніше.',
      spokenUndo: 'Останню дію скасовано.',
      spokenNextRow: (row) => `Переходимо до ряду ${row}.`,
      spokenRowComplete: (row) => `Чудово! Ряд ${row} завершено.`,
    },
    rescue: {
      title: 'Лабораторія порятунку',
      subtitle: 'Завантажте фото помилки: HookSync знайде пропущені петлі, зайві прибавки та підкаже, як виправити мінімум — або зробити з дефекту декор.',
      uploadTitle: 'Фото проблемної ділянки',
      uploadHint: 'Натисніть, щоб вибрати фото або зняти камерою (JPG, PNG, WEBP)',
      takePhoto: 'Вибрати фото',
      useSample: 'Приклад помилки',
      noteLabel: 'Контекст (необов’язково)',
      notePlaceholder: 'Наприклад: 6 ряд, бавовна, гачок 4 мм, тягне край вправо',
      projectLinkLabel: 'Прив’язати до проєкту',
      noProjectOption: 'Без прив’язки до проєкту',
      analyzeCta: 'Знайти помилку та врятувати',
      analyzing: 'Вивчаю петлі та шукаю мінімальний відкат...',
      resultTitle: 'План порятунку',
      emptyTitle: 'Покажіть ділянку з помилкою',
      emptyBody: 'Завантажте власне фото або натисніть «Приклад помилки», щоб отримати розбір, план мінімального розпуску та творчі ідеї.',
      errorsTitle: 'Що виявлено',
      unravelTitle: 'Мінімальний відкат',
      rowsToUndo: 'рядів розпустити',
      stitchesToUndo: 'петель відкотити',
      markerLabel: 'Де поставити маркер',
      twistsTitle: 'Перетворити помилку на акцент',
      twistsSubtitle: 'Якщо не хочете розпускати — ось як зробити це навмисним елементом дизайну',
      preventionTitle: 'Як уникнути надалі',
      saveToHistory: 'Зберегти у журнал порятунку',
      savedToast: 'Збережено у журнал порятунку',
      historyTitle: 'Журнал порятунку',
      historyEmpty: 'Тут з’являться ваші врятовані проєкти та поради.',
      deleteBtn: 'Видалити',
      severityLabels: {
        low: 'Незначно',
        medium: 'Середня',
        high: 'Критично',
      },
      difficultyLabels: {
        easy: 'Легко',
        medium: 'Середньо',
        bold: 'Сміливо',
      },
      errorImageRequired: 'Спочатку виберіть фото або натисніть «Приклад помилки».',
    },
    patterns: {
      title: 'Студія схем',
      subtitle: 'Готові уроки, генерація схем за ідеєю та зручний розбір із фото, PDF, тексту чи посилання YouTube.',
      tabs: {
        library: 'Бібліотека',
        idea: 'Ідея / AI',
        media: 'Фото / PDF',
        youtube: 'YouTube / Текст',
      },
      librarySubtitle: 'Натисніть на схему, щоб відкрити покроковий урок або запустити голосовий лічильник.',
      openInTracker: 'У трекер',
      viewTutorial: 'Відкрити урок',
      rowsCount: 'рядів',
      sourceLabels: {
        starter: 'Базовий набір',
        'ai-idea': 'Створено AI',
        photo: 'З фото',
        pdf: 'З PDF',
        youtube: 'З YouTube',
        text: 'З тексту',
        custom: 'Власний проєкт',
      },
      skillLabels: {
        beginner: 'Початківець',
        intermediate: 'Середній',
        advanced: 'Досвідчений',
      },
      ideaLabel: 'Опишіть, що хочете зв’язати',
      ideaPlaceholder: 'Наприклад: рожева косметичка на блискавці щільним візерунком, 12 рядів',
      skillLabel: 'Рівень',
      hookLabel: 'Гачок',
      yarnLabel: 'Пряжа',
      mediaLabel: 'Завантажте фото схеми, виробу або PDF-опис',
      mediaHint: 'Підтримуються зображення (JPG, PNG, WEBP) та PDF до 12 МБ',
      mediaChoose: 'Вибрати файл',
      mediaNoteLabel: 'Уточнення (необов’язково)',
      mediaNotePlaceholder: 'Наприклад: адаптувати під розмір S, пояснити просто',
      youtubeLabel: 'Посилання на YouTube-відео або сторінку зі схемою',
      youtubePlaceholder: 'https://www.youtube.com/watch?v=...',
      textPasteLabel: 'Або вставте текст / опис схеми',
      textPastePlaceholder: '1 ряд: 6 ст б/н у Кільце (6)\n2 ряд: 6 пр (12)...',
      generateCta: 'Створити покроковий урок',
      generating: 'Розбираю схему по рядах...',
      errorInputRequired: 'Заповніть опис, прикріпіть файл або вставте посилання/текст.',
      tutorialBack: 'Назад до схем',
      materialsTitle: 'Матеріали',
      glossaryTitle: 'Скорочення',
      stepsTitle: 'Покрокова інструкція по рядах',
      markDone: 'Готово',
      readStep: 'Озвучити',
      startTracking: 'Запустити голосовий лічильник',
      deletePattern: 'Видалити схему',
    },
    progress: {
      title: 'Прогрес і синхронізація',
      subtitle: 'Відстежуйте свої проєкти, врятовані помилки та синхронізуйте між телефоном і комп’ютером.',
      kpis: {
        stitches: 'Петель зв’язано',
        rows: 'Рядів готово',
        rescues: 'Помилок врятовано',
        projects: 'Проєктів',
      },
      projectsTitle: 'Мої проєкти',
      emptyProjects: 'Ще немає проєктів. Створіть свій або виберіть зі «Схем».',
      openBtn: 'Відкрити',
      deleteBtn: 'Видалити',
      newProjectTitle: 'Швидкий порожній лічильник',
      newProjectName: 'Назва проєкту',
      newProjectRows: 'Рядів',
      newProjectStitches: 'Петель у ряді',
      createProjectBtn: 'Додати проєкт',
      syncTitle: 'Синхронізація між пристроями',
      syncSignedOut: 'Зараз дані зберігаються локально. Увійдіть через Google, щоб синхронізувати телефон та веб-версію.',
      syncSignedIn: 'Хмарна синхронізація активна для акаунта',
      signInBtn: 'Увійти через Google',
      signOutBtn: 'Вийти',
      syncing: 'Синхронізація...',
      syncError: 'Не вдалося увійти. Перевірте, чи дозволені спливаючі вікна.',
      installTitle: 'Мобільний додаток',
      installBody: 'Встановіть HookSync на екран телефону чи комп’ютера для роботи офлайн без зайвих дотиків до екрана.',
      installBtn: 'Встановити додаток',
      installIosBtn: 'Як встановити на iPhone',
      installIosTitle: 'Встановлення HookSync на iPhone / iPad',
      installIosStep1: 'Натисніть кнопку «Поділитися» на панелі Safari.',
      installIosStep2: 'Прокрутіть вниз і виберіть «На початковий екран».',
      installInstalled: 'HookSync уже встановлено як додаток.',
      closeBtn: 'Закрити',
      offlineBanner: 'Офлайн-режим — зміни зберігаються на пристрої',
    },
    common: {
      errorGeneric: 'Сталася помилка. Спробуйте ще раз.',
      retry: 'Повторити',
      loading: 'Завантаження...',
      cancel: 'Скасувати',
      close: 'Закрити',
      language: 'Мова',
      hook: 'Гачок',
      yarn: 'Пряжа',
      localMode: 'Локально',
      cloudMode: 'У хмарі',
    },
  },

  en: {
    brand: 'HookSync',
    nav: {
      tracker: 'Tracker',
      rescue: 'Rescue',
      patterns: 'Patterns',
      progress: 'Progress',
    },
    hero: {
      title: 'Don’t frog it all. Rescue & crochet in rhythm.',
      subtitle: 'AI mistake recovery from a quick photo, hands-free sound-activated stitch counting, and step-by-step tutorials from photos, PDFs, and YouTube.',
      primaryCta: 'Open Tracker',
      secondaryCta: 'Rescue Mistake',
    },
    tracker: {
      activeProject: 'Active Project',
      changeProject: 'Switch project',
      row: 'Row',
      of: 'of',
      stitches: 'stitches',
      left: 'left',
      rowDone: 'Row Complete',
      projectDone: 'Project Complete',
      plusStitch: '+1 stitch',
      minusStitch: '-1',
      nextRow: 'Next Row',
      prevRow: 'Prev Row',
      undo: 'Undo',
      simulateClick: 'Test hook click',
      audioTitle: 'Acoustic Counter',
      audioSubtitle: 'Detects the soft “swish” and “click” of your crochet hook via microphone',
      micStart: 'Start Microphone',
      micStop: 'Pause Mic',
      micUnsupported: 'Microphone is unavailable in this browser. Use Test hook click or +1 stitch.',
      micError: 'Microphone permission denied. Enable access in your browser settings.',
      calibrateStart: 'Calibrate (5 stitches)',
      calibrateProgress: 'Work more stitches to calibrate:',
      calibrated: 'Hook profile calibrated',
      notCalibrated: 'Standard profile',
      sensitivity: 'Sensitivity',
      paceLabel: 'Stitch Pace',
      spmUnit: 'spm',
      energyLabel: 'Signal Level',
      voiceTitle: 'Voice Coach',
      voiceSubtitle: 'Takes voice commands and reads rows aloud tuned to your stitching pace',
      voiceListen: 'Listen Command',
      voiceStop: 'Stop Voice',
      voicePlaceholder: 'Try: “HookSync, start row 3” or “how many stitches left?”',
      voiceSend: 'Run',
      voiceReadRow: 'Read Row',
      voiceSpeedLabel: 'Speech speed',
      voiceLastHeard: 'Last command',
      voiceReply: 'HookSync reply',
      voiceThinking: 'Checking pattern...',
      quickCommandsLabel: 'Quick commands',
      currentStepTitle: 'Current Step',
      recoveryTipLabel: 'If you lose track here',
      quickCommands: [
        'HookSync, how many stitches left?',
        'HookSync, start row 2',
        'Next row',
        'Repeat instruction',
      ],
      spokenRemaining: (left, row) => `You have ${left} stitches left in row ${row}.`,
      spokenRowStart: (row, instruction) => `Starting row ${row}. ${instruction}`,
      spokenNoProject: 'Select or create a project first.',
      spokenPaused: 'Counter paused.',
      spokenResumed: 'Resuming your stitch session.',
      spokenFaster: 'Reading a bit faster.',
      spokenSlower: 'Reading a bit slower.',
      spokenUndo: 'Last stitch action undone.',
      spokenNextRow: (row) => `Moving to row ${row}.`,
      spokenRowComplete: (row) => `Nice! Row ${row} complete.`,
    },
    rescue: {
      title: 'Mistake Rescue Lab',
      subtitle: 'Snap a messy section: HookSync spots skipped stitches or extra increases, plans the smallest unravel, and suggests bold design twists.',
      uploadTitle: 'Photo of the mistake',
      uploadHint: 'Tap to upload or capture with your camera (JPG, PNG, WEBP)',
      takePhoto: 'Choose photo',
      useSample: 'Try sample photo',
      noteLabel: 'Context (optional)',
      notePlaceholder: 'e.g., Row 6, cotton yarn, 4mm hook, right edge curling',
      projectLinkLabel: 'Link to project',
      noProjectOption: 'Not linked to a project',
      analyzeCta: 'Analyze & Rescue',
      analyzing: 'Inspecting stitches & planning the smallest fix...',
      resultTitle: 'Rescue Plan',
      emptyTitle: 'Show a confusing section',
      emptyBody: 'Upload a photo or tap “Try sample photo” to get error diagnosis, minimal unravel steps, and creative design twists.',
      errorsTitle: 'Likely Issues',
      unravelTitle: 'Smallest Safe Unravel',
      rowsToUndo: 'rows to unravel',
      stitchesToUndo: 'stitches to undo',
      markerLabel: 'Where to place stitch marker',
      twistsTitle: 'Turn Mistake Into Design',
      twistsSubtitle: 'Skip unraveling—style this quirk as an intentional detail',
      preventionTitle: 'Prevent Next Time',
      saveToHistory: 'Save to Rescue Log',
      savedToast: 'Saved to Rescue Log',
      historyTitle: 'Rescue Log',
      historyEmpty: 'Your rescued projects and recovery notes will appear here.',
      deleteBtn: 'Delete',
      severityLabels: {
        low: 'Minor',
        medium: 'Moderate',
        high: 'Major',
      },
      difficultyLabels: {
        easy: 'Easy',
        medium: 'Medium',
        bold: 'Bold',
      },
      errorImageRequired: 'Please upload a photo or click “Try sample photo” first.',
    },
    patterns: {
      title: 'Pattern Studio',
      subtitle: 'Starter tutorials, AI pattern generation, and clean step-by-step breakdowns from photos, PDFs, text, or YouTube links.',
      tabs: {
        library: 'Library',
        idea: 'Idea / AI',
        media: 'Photo / PDF',
        youtube: 'YouTube / Text',
      },
      librarySubtitle: 'Open any pattern for a cozy row-by-row tutorial or jump right into voice tracking.',
      openInTracker: 'Track',
      viewTutorial: 'Tutorial',
      rowsCount: 'rows',
      sourceLabels: {
        starter: 'Starter',
        'ai-idea': 'AI Generated',
        photo: 'From Photo',
        pdf: 'From PDF',
        youtube: 'From YouTube',
        text: 'From Text',
        custom: 'Custom',
      },
      skillLabels: {
        beginner: 'Beginner',
        intermediate: 'Intermediate',
        advanced: 'Advanced',
      },
      ideaLabel: 'Describe what you want to crochet',
      ideaPlaceholder: 'e.g., chunky pink ribbed mug cozy with a button loop, 10 rows',
      skillLabel: 'Skill level',
      hookLabel: 'Hook size',
      yarnLabel: 'Yarn weight',
      mediaLabel: 'Upload a pattern photo, finished item photo, or PDF',
      mediaHint: 'Supports images (JPG, PNG, WEBP) and PDF files up to 12 MB',
      mediaChoose: 'Choose file',
      mediaNoteLabel: 'Extra notes (optional)',
      mediaNotePlaceholder: 'e.g., simplify abbreviations, keep rows short for beginners',
      youtubeLabel: 'YouTube video URL or pattern web link',
      youtubePlaceholder: 'https://www.youtube.com/watch?v=...',
      textPasteLabel: 'Or paste raw pattern text',
      textPastePlaceholder: 'R1: 6 sc in magic ring (6)\nR2: inc around (12)...',
      generateCta: 'Build Step-by-Step Tutorial',
      generating: 'Structuring rows & recovery tips...',
      errorInputRequired: 'Enter an idea, upload a file, or paste a link/pattern text.',
      tutorialBack: 'Back to studio',
      materialsTitle: 'Materials',
      glossaryTitle: 'Abbreviations',
      stepsTitle: 'Row-by-Row Tutorial',
      markDone: 'Done',
      readStep: 'Read',
      startTracking: 'Start Hands-Free Tracking',
      deletePattern: 'Delete pattern',
    },
    progress: {
      title: 'Progress & Sync',
      subtitle: 'Review your stitched milestones, rescued mistakes, and sync seamlessly between web and mobile.',
      kpis: {
        stitches: 'Stitches Logged',
        rows: 'Rows Finished',
        rescues: 'Mistakes Rescued',
        projects: 'Projects',
      },
      projectsTitle: 'My Projects',
      emptyProjects: 'No projects yet. Create a custom counter or pick one from Patterns.',
      openBtn: 'Open',
      deleteBtn: 'Delete',
      newProjectTitle: 'Quick Blank Counter',
      newProjectName: 'Project title',
      newProjectRows: 'Rows',
      newProjectStitches: 'Stitches per row',
      createProjectBtn: 'Add project',
      syncTitle: 'Cross-Device Sync',
      syncSignedOut: 'Saved locally on this device. Sign in with Google to sync web and mobile.',
      syncSignedIn: 'Cloud sync active for',
      signInBtn: 'Sign in with Google',
      signOutBtn: 'Sign out',
      syncing: 'Syncing...',
      syncError: 'Sign-in failed. Make sure popups are allowed in your browser.',
      installTitle: 'Mobile App',
      installBody: 'Install HookSync on your phone or desktop for hands-free offline sessions with zero screen smudges.',
      installBtn: 'Install App',
      installIosBtn: 'Install on iPhone',
      installIosTitle: 'Install HookSync on iPhone / iPad',
      installIosStep1: 'Tap the Share button in the Safari toolbar.',
      installIosStep2: 'Scroll down and choose Add to Home Screen.',
      installInstalled: 'HookSync is already installed as an app.',
      closeBtn: 'Close',
      offlineBanner: 'Offline mode — changes are stored locally',
    },
    common: {
      errorGeneric: 'Something went wrong. Please try again.',
      retry: 'Retry',
      loading: 'Loading...',
      cancel: 'Cancel',
      close: 'Close',
      language: 'Language',
      hook: 'Hook',
      yarn: 'Yarn',
      localMode: 'Local',
      cloudMode: 'Cloud Sync',
    },
  },
};
