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
    clearChat: string;
    chatYou: string;
    chatCoach: string;
    timerTitle: string;
    timerStart: string;
    timerPause: string;
    timerSave: string;
    timerReset: string;
    timerSaved: string;
    timerStitchesLabel: string;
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
    verdictTitle: string;
    verdictFrog: string;
    verdictKeep: string;
    verdictHybrid: string;
    effortLabel: string;
    followupTitle: string;
    followupPlaceholder: string;
    followupSend: string;
    followupThinking: string;
    followupQuick: string[];
  };
  patterns: {
    title: string;
    subtitle: string;
    tabs: {
      library: string;
      idea: string;
      media: string;
      youtube: string;
      estimator: string;
    };
    librarySubtitle: string;
    openInTracker: string;
    startBtn: string;
    continueTracking: string;
    startOver: string;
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
    generateAndStartCta: string;
    readyToStartBanner: string;
    estimateFromPattern: string;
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
    editBtn: string;
    saveChangesBtn: string;
    addRowBtn: string;
    removeRowBtn: string;
    scaleBtn: string;
    scaleTitle: string;
    scaleSubtitle: string;
    sizePresetLabel: string;
    sizeExactSource: string;
    sizeEstimatedSource: string;
    baseGaugeLabel: string;
    newGaugeLabel: string;
    scaleStitchesPer10: string;
    scaleRowsPer10: string;
    scaleRowCountToggle: string;
    scalePreviewLabel: string;
    applyScaleBtn: string;
    saveScaledCopyBtn: string;
    exportBtn: string;
    exportTitle: string;
    printPdfBtn: string;
    downloadMdBtn: string;
    copyMdBtn: string;
    copiedNotice: string;
    rowInstructionLabel: string;
    rowRecoveryLabel: string;
    scaledCopySuffix: string;
    auditBtn: string;
    auditTitle: string;
    auditSubtitle: string;
    auditRunAiBtn: string;
    auditRunning: string;
    auditStatusReady: string;
    auditStatusCheck: string;
    auditStatusFix: string;
    auditScoreLabel: string;
    auditNoIssues: string;
    auditIssuesSummary: string;
    correctedChangesLabel: string;
    auditMathTag: string;
    auditAiTag: string;
    auditSuggestionLabel: string;
    auditRowTag: string;
    saveCorrectedCopyBtn: string;
    referencePhotoLabel: string;
    finishedPhotoLabel: string;
    referenceMediaLoading: string;
    referenceMediaError: string;
    explainBtn: string;
    explainTitle: string;
    explainLoading: string;
    explainSummaryLabel: string;
    explainStepsLabel: string;
    explainCountLabel: string;
    explainWatchOutLabel: string;
    explainExpectedTotal: string;
    explainCustomTitle: string;
    explainCustomPlaceholder: string;
    explainCustomBtn: string;
    scaleModePreset: string;
    scaleModeCustom: string;
    baseWidthLabel: string;
    targetWidthLabel: string;
    baseLengthLabel: string;
    targetLengthLabel: string;
    shapingAdjustedLabel: string;
    sizeWarningTitle: string;
    warnLargeScale: string;
    warnShapingRisk: string;
    warnAspectDrift: string;
    warnSymmetryShift: string;
    journalBtn: string;
    journalTitle: string;
    journalSubtitle: string;
    journalSaveBtn: string;
    journalAddPhoto: string;
    journalPhotoAttached: string;
    journalGaugeLabel: string;
    journalGaugePlaceholder: string;
    journalNoteLabel: string;
    journalNotePlaceholder: string;
    journalRestoreBtn: string;
    journalEmpty: string;
    journalRestoredNotice: string;
    journalEvents: {
      created: string;
      edited: string;
      scaled: string;
      rescued: string;
      milestone: string;
      manual: string;
      restored: string;
    };
  };
  estimator: {
    title: string;
    subtitle: string;
    presetsLabel: string;
    presets: {
      scarf: string;
      beanie: string;
      tote: string;
      babyBlanket: string;
      throw: string;
      cardigan: string;
    };
    unitCm: string;
    unitIn: string;
    unitMeters: string;
    unitYards: string;
    unitGrams: string;
    dimensionsTitle: string;
    width: string;
    length: string;
    pieces: string;
    gaugeTitle: string;
    swatchWidth: string;
    swatchHeight: string;
    swatchStitches: string;
    swatchRows: string;
    measuredSwatchLabel: string;
    measuredSwatchHint: string;
    measuredSwatchPlaceholder: string;
    exactModeTag: string;
    estimatedModeTag: string;
    yarnTitle: string;
    stitchType: string;
    stitchTypes: {
      sc: string;
      hdc: string;
      dc: string;
      tr: string;
      shell: string;
    };
    yarnWeight: string;
    yarnWeights: {
      lace: string;
      sport: string;
      dk: string;
      worsted: string;
      bulky: string;
    };
    metersPerBall: string;
    gramsPerBall: string;
    bufferPercent: string;
    totalRequired: string;
    ballsNeeded: string;
    ballsUnit: string;
    estimatedWeight: string;
    totalStitches: string;
    totalRows: string;
    stitchesPerRow: string;
    areaLabel: string;
    per10cm: string;
    sizeQuickLabel: string;
    recalcDeltaHint: string;
    materialsTitle: string;
    materials: {
      hook: string;
      markers: string;
      tapestryNeedle: string;
      scissors: string;
      tapeMeasure: string;
      blockingMats: string;
      bagLining: string;
      buttons: string;
      pomPom: string;
    };
    baseMeterage: string;
    bufferMeterage: string;
    formulaNoteExact: string;
    formulaNoteEstimated: string;
    createProjectTitle: string;
    createProjectNameLabel: string;
    createProjectBtn: string;
    defaultProjectName: string;
    resetBtn: string;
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
    paceChartTitle: string;
    paceChartEmpty: string;
    totalTimeLabel: string;
    avgPaceLabel: string;
    bestPaceLabel: string;
    sessionsCountLabel: string;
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
      clearChat: 'Очистить чат',
      chatYou: 'Вы',
      chatCoach: 'HookSync',
      timerTitle: 'Таймер сессии',
      timerStart: 'Старт',
      timerPause: 'Пауза',
      timerSave: 'Сохранить',
      timerReset: 'Сброс',
      timerSaved: 'Сессия сохранена',
      timerStitchesLabel: 'п. за сессию',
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
      verdictTitle: 'Вердикт: распускать или оставить',
      verdictFrog: 'Лучше распустить',
      verdictKeep: 'Оставить и обыграть',
      verdictHybrid: 'Частичный фикс',
      effortLabel: 'Усилие',
      followupTitle: 'Уточняющие вопросы по спасению',
      followupPlaceholder: 'Напр.: «Распустила 2 ряда, осталось 15 петель вместо 16 — как выровнять?»',
      followupSend: 'Спросить',
      followupThinking: 'Думаю над решением...',
      followupQuick: [
        'Как закрепить петли при роспуске?',
        'Что делать, если после отката не хватает 1 петли?',
        'Какой из вариантов декора самый быстрый?',
      ],
    },
    patterns: {
      title: 'Студия схем',
      subtitle: 'Готовые уроки, генерация схем по идее и удобный разбор из фото, PDF, текста или ссылки на YouTube.',
      tabs: {
        library: 'Библиотека',
        idea: 'Идея / AI',
        media: 'Фото / PDF',
        youtube: 'YouTube / Текст',
        estimator: 'Расчёт пряжи',
      },
      librarySubtitle: 'Нажмите на схему, чтобы открыть пошаговый урок или запустить голосовой счётчик.',
      openInTracker: 'В трекер',
      startBtn: 'Начать',
      continueTracking: 'Продолжить',
      startOver: 'Начать заново',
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
      youtubePlaceholder: 'https://www.youtube.com/watch?v=…',
      textPasteLabel: 'Или вставьте сырой текст / описание схемы',
      textPastePlaceholder: '1 ряд: 6 сбн в КА (6)\n2 ряд: 6 пр (12)…',
      generateCta: 'Создать пошаговый урок',
      generateAndStartCta: 'Создать и начать',
      readyToStartBanner: 'Схема готова — можно сразу начинать вязать с 1-го ряда.',
      estimateFromPattern: 'Рассчитать пряжу',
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
      editBtn: 'Редактировать',
      saveChangesBtn: 'Сохранить правки',
      addRowBtn: 'Добавить ряд',
      removeRowBtn: 'Удалить ряд',
      scaleBtn: 'Размеры',
      scaleTitle: 'Масштабирование под ваш образец и размер',
      scaleSubtitle: 'Сравните плотность исходной схемы с вашим образцом на 10×10 см и выберите нужный размер.',
      sizePresetLabel: 'Размер',
      sizeExactSource: 'Точные значения размера взяты из исходной схемы.',
      sizeEstimatedSource: 'В исходной схеме этого размера нет — показана оценка по плотности.',
      baseGaugeLabel: 'Плотность схемы (10 см)',
      newGaugeLabel: 'Ваш образец (10 см)',
      scaleStitchesPer10: 'Петель',
      scaleRowsPer10: 'Рядов',
      scaleRowCountToggle: 'Также пересчитать количество рядов',
      scalePreviewLabel: 'Предпросмотр',
      applyScaleBtn: 'Применить к схеме',
      saveScaledCopyBtn: 'Сохранить копией',
      exportBtn: 'Экспорт / PDF',
      exportTitle: 'Экспорт и печать схемы',
      printPdfBtn: 'Печать / Сохранить PDF',
      downloadMdBtn: 'Скачать Markdown (.md)',
      copyMdBtn: 'Скопировать текст',
      copiedNotice: 'Скопировано!',
      rowInstructionLabel: 'Инструкция ряда',
      rowRecoveryLabel: 'Подсказка для спасения',
      scaledCopySuffix: 'размер',
      auditBtn: 'Проверить схему',
      auditTitle: 'Предварительная проверка схемы',
      auditSubtitle: 'Математический контроль петель, прибавок и убавок + глубокая проверка AI на возможные ошибки автора.',
      auditRunAiBtn: 'Глубокая проверка AI',
      auditRunning: 'Проверяю схему…',
      auditStatusReady: 'Готово к вязанию',
      auditStatusCheck: 'Есть нюансы',
      auditStatusFix: 'Нужно исправить',
      auditScoreLabel: 'Надёжность',
      auditNoIssues: 'Противоречий в подсчётах и переходах между рядами не найдено.',
      auditIssuesSummary: 'Потенциальных ошибок: {count}.',
      correctedChangesLabel: 'Предлагаемые исправления',
      auditMathTag: 'Математика рядов',
      auditAiTag: 'Проверка AI',
      auditSuggestionLabel: 'Что проверить',
      auditRowTag: 'Ряд',
      saveCorrectedCopyBtn: 'Сохранить исправленную копию',
      referencePhotoLabel: 'Фото процесса',
      finishedPhotoLabel: 'Фото готового изделия',
      referenceMediaLoading: 'Загружаю изображение…',
      referenceMediaError: 'Не удалось загрузить исходное изображение в этом браузере.',
      explainBtn: 'Объясни',
      explainTitle: 'Разбор ряда простыми словами',
      explainLoading: 'Разбираю строчку…',
      explainSummaryLabel: 'Что это даст в изделии',
      explainStepsLabel: 'Последовательность действий',
      explainCountLabel: 'Пример подсчёта петель',
      explainWatchOutLabel: 'На что обратить внимание',
      explainExpectedTotal: 'Ожидается петель',
      explainCustomTitle: 'Объяснить непонятную строчку из PDF или схемы',
      explainCustomPlaceholder: 'Вставьте любую строчку: напр., *2 сбн, приб, 1 ссн в заднюю петлю* повт. 6 раз (30)',
      explainCustomBtn: 'Объяснить строчку',
      scaleModePreset: 'По размеру (XS–XL)',
      scaleModeCustom: 'Свои мерки (см)',
      baseWidthLabel: 'Ширина схемы (см)',
      targetWidthLabel: 'Нужная ширина (см)',
      baseLengthLabel: 'Длина схемы (см)',
      targetLengthLabel: 'Нужная длина (см)',
      shapingAdjustedLabel: 'Скорректировано рядов с приб./уб.',
      sizeWarningTitle: 'Предупреждение о геометрии изделия',
      warnLargeScale: 'Масштаб изменился на ~{pct}%. Одного умножения может быть мало: перепроверьте глубину проймы, горловину и посадку.',
      warnShapingRisk: 'Обнаружены формирующие ряды ({count}). Проверьте распределение прибавок/убавок и линии скоса.',
      warnAspectDrift: 'Соотношение плотности ширины и высоты сместилось на {pct}% — форма изделия может вытянуться или расшириться.',
      warnSymmetryShift: 'Чётность петель изменилась в {count} рядах — убедитесь, что раппорт узора остаётся симметричным.',
      journalBtn: 'История',
      journalTitle: 'История проекта и журнал изменений',
      journalSubtitle: 'Сохраняйте фото прогресса, крючок, пряжу, плотность и заметки. Любой момент можно вернуть назад.',
      journalSaveBtn: 'Сохранить точку',
      journalAddPhoto: 'Фото прогресса',
      journalPhotoAttached: 'Фото прикреплено',
      journalGaugeLabel: 'Плотность (необяз.)',
      journalGaugePlaceholder: 'Напр., 16×18 / 10 см',
      journalNoteLabel: 'Заметка / исправления',
      journalNotePlaceholder: 'Напр., перешла на крючок 4.5 мм, переделала край',
      journalRestoreBtn: 'Вернуться сюда',
      journalEmpty: 'Снимков пока нет — сохраните первую контрольную точку.',
      journalRestoredNotice: 'Проект возвращён к выбранному состоянию (текущее сохранено в журнал).',
      journalEvents: {
        created: 'Создан',
        edited: 'Изменён',
        scaled: 'Масштаб',
        rescued: 'Спасение',
        milestone: 'Прогресс',
        manual: 'Снимок',
        restored: 'Откат',
      },
    },
    estimator: {
      title: 'Калькулятор пряжи',
      subtitle: 'Рассчитайте точный метраж, вес и количество мотков по вашему образцу плотности и размерам изделия.',
      presetsLabel: 'Быстрые шаблоны',
      presets: {
        scarf: 'Шарф',
        beanie: 'Шапка',
        tote: 'Шопер',
        babyBlanket: 'Детский плед',
        throw: 'Плед',
        cardigan: 'Кардиган',
      },
      unitCm: 'см',
      unitIn: 'дюймы',
      unitMeters: 'м',
      unitYards: 'ярд',
      unitGrams: 'г',
      dimensionsTitle: 'Размеры изделия',
      width: 'Ширина',
      length: 'Длина',
      pieces: 'Деталей',
      gaugeTitle: 'Образец плотности',
      swatchWidth: 'Ширина образца',
      swatchHeight: 'Высота образца',
      swatchStitches: 'Петель в образце',
      swatchRows: 'Рядов в образце',
      measuredSwatchLabel: 'Точный метраж на образец (опц.)',
      measuredSwatchHint: 'Если распустите или взвесите связанный образец и укажете метраж, расчёт станет точным.',
      measuredSwatchPlaceholder: 'Напр., 14.5',
      exactModeTag: 'По вашему образцу',
      estimatedModeTag: 'По геометрии петли',
      yarnTitle: 'Узор, пряжа и моток',
      stitchType: 'Основной узор',
      stitchTypes: {
        sc: 'СБН (плотный)',
        hdc: 'ПСН (полустолбик)',
        dc: 'ССН (с накидом)',
        tr: 'СС2Н (высокий)',
        shell: 'Ракушки / ажур',
      },
      yarnWeight: 'Толщина пряжи',
      yarnWeights: {
        lace: 'Lace / ирис',
        sport: 'Sport / тонкая',
        dk: 'DK / средняя',
        worsted: 'Worsted / Aran',
        bulky: 'Bulky / толстая',
      },
      metersPerBall: 'Метров в мотке',
      gramsPerBall: 'Граммов в мотке',
      bufferPercent: 'Запас на хвостики и узлы',
      totalRequired: 'Нужно пряжи',
      ballsNeeded: 'Мотков',
      ballsUnit: 'шт',
      estimatedWeight: 'Вес пряжи',
      totalStitches: 'Всего петель',
      totalRows: 'Всего рядов',
      stitchesPerRow: 'Петель в ряду',
      areaLabel: 'Площадь',
      per10cm: 'На 10×10 см',
      sizeQuickLabel: 'Быстрый размер',
      recalcDeltaHint: 'При смене размера или пряжи пересчёт выполняется мгновенно.',
      materialsTitle: 'Чек-лист материалов',
      materials: {
        hook: 'Крючок',
        markers: 'Маркеры петель',
        tapestryNeedle: 'Игла для пряжи',
        scissors: 'Ножницы',
        tapeMeasure: 'Сантиметровая лента',
        blockingMats: 'Коврики для блокировки',
        bagLining: 'Ткань для подкладки',
        buttons: 'Пуговицы',
        pomPom: 'Помпон',
      },
      baseMeterage: 'Основное полотно',
      bufferMeterage: 'Запас',
      formulaNoteExact: 'Точный пересчёт по площади на основе измеренного вами метража образца.',
      formulaNoteEstimated: 'Оценка по размеру петли, типу узора и толщине пряжи. Для идеала укажите точный метраж образца.',
      createProjectTitle: 'Начать проект по этому расчёту',
      createProjectNameLabel: 'Название проекта',
      createProjectBtn: 'Создать и начать проект',
      defaultProjectName: 'Проект по расчёту пряжи',
      resetBtn: 'Сброс',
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
      paceChartTitle: 'Темп и длительность сессий',
      paceChartEmpty: 'Запустите таймер сессии в трекере и сохраните первую тренировку — здесь появится график вашего темпа.',
      totalTimeLabel: 'Время в работе',
      avgPaceLabel: 'Средний темп',
      bestPaceLabel: 'Рекорд',
      sessionsCountLabel: 'Сессий',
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
      clearChat: 'Очистити чат',
      chatYou: 'Ви',
      chatCoach: 'HookSync',
      timerTitle: 'Таймер сесії',
      timerStart: 'Старт',
      timerPause: 'Пауза',
      timerSave: 'Зберегти',
      timerReset: 'Скинути',
      timerSaved: 'Сесію збережено',
      timerStitchesLabel: 'п. за сесію',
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
      verdictTitle: 'Вердикт: розпускати чи залишити',
      verdictFrog: 'Краще розпустити',
      verdictKeep: 'Залишити й обіграти',
      verdictHybrid: 'Частковий фікс',
      effortLabel: 'Зусилля',
      followupTitle: 'Уточнювальні запитання щодо порятунку',
      followupPlaceholder: 'Напр.: «Розпустила 2 ряди, залишилось 15 петель замість 16 — як вирівняти?»',
      followupSend: 'Запитати',
      followupThinking: 'Готую пораду...',
      followupQuick: [
        'Як закріпити петлі під час розпуску?',
        'Що робити, якщо після відкату бракує 1 петлі?',
        'Який варіант декору найшвидший?',
      ],
    },
    patterns: {
      title: 'Студія схем',
      subtitle: 'Готові уроки, генерація схем за ідеєю та зручний розбір із фото, PDF, тексту чи посилання YouTube.',
      tabs: {
        library: 'Бібліотека',
        idea: 'Ідея / AI',
        media: 'Фото / PDF',
        youtube: 'YouTube / Текст',
        estimator: 'Розрахунок пряжі',
      },
      librarySubtitle: 'Натисніть на схему, щоб відкрити покроковий урок або запустити голосовий лічильник.',
      openInTracker: 'У трекер',
      startBtn: 'Почати',
      continueTracking: 'Продовжити',
      startOver: 'Почати спочатку',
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
      youtubePlaceholder: 'https://www.youtube.com/watch?v=…',
      textPasteLabel: 'Або вставте текст / опис схеми',
      textPastePlaceholder: '1 ряд: 6 ст б/н у Кільце (6)\n2 ряд: 6 пр (12)…',
      generateCta: 'Створити покроковий урок',
      generateAndStartCta: 'Створити й почати',
      readyToStartBanner: 'Схема готова — можна одразу починати в’язати з 1-го ряду.',
      estimateFromPattern: 'Розрахувати пряжу',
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
      editBtn: 'Редагувати',
      saveChangesBtn: 'Зберегти зміни',
      addRowBtn: 'Додати ряд',
      removeRowBtn: 'Видалити ряд',
      scaleBtn: 'Розміри',
      scaleTitle: 'Масштабування під ваш зразок і розмір',
      scaleSubtitle: 'Порівняйте щільність вихідної схеми зі своїм зразком 10×10 см і виберіть потрібний розмір.',
      sizePresetLabel: 'Розмір',
      sizeExactSource: 'Точні значення розміру взято з вихідної схеми.',
      sizeEstimatedSource: 'У вихідній схемі немає цього розміру — показано оцінку за щільністю.',
      baseGaugeLabel: 'Щільність схеми (10 см)',
      newGaugeLabel: 'Ваш зразок (10 см)',
      scaleStitchesPer10: 'Петель',
      scaleRowsPer10: 'Рядів',
      scaleRowCountToggle: 'Також перерахувати кількість рядів',
      scalePreviewLabel: 'Попередній перегляд',
      applyScaleBtn: 'Застосувати до схеми',
      saveScaledCopyBtn: 'Зберегти копією',
      exportBtn: 'Експорт / PDF',
      exportTitle: 'Експорт і друк схеми',
      printPdfBtn: 'Друк / Зберегти PDF',
      downloadMdBtn: 'Завантажити Markdown (.md)',
      copyMdBtn: 'Скопіювати текст',
      copiedNotice: 'Скопійовано!',
      rowInstructionLabel: 'Інструкція ряду',
      rowRecoveryLabel: 'Підказка для порятунку',
      scaledCopySuffix: 'розмір',
      auditBtn: 'Перевірити схему',
      auditTitle: 'Попередня перевірка схеми',
      auditSubtitle: 'Математичний контроль петель, прибавок і убавок + глибока перевірка AI на можливі помилки автора.',
      auditRunAiBtn: 'Глибока перевірка AI',
      auditRunning: 'Перевіряю схему…',
      auditStatusReady: 'Готово до в’язання',
      auditStatusCheck: 'Є нюанси',
      auditStatusFix: 'Потрібно виправити',
      auditScoreLabel: 'Надійність',
      auditNoIssues: 'Суперечностей у підрахунках і переходах між рядами не знайдено.',
      auditIssuesSummary: 'Потенційних помилок: {count}.',
      correctedChangesLabel: 'Запропоновані виправлення',
      auditMathTag: 'Математика рядів',
      auditAiTag: 'Перевірка AI',
      auditSuggestionLabel: 'Що перевірити',
      auditRowTag: 'Ряд',
      saveCorrectedCopyBtn: 'Зберегти виправлену копію',
      referencePhotoLabel: 'Фото процесу',
      finishedPhotoLabel: 'Фото готового виробу',
      referenceMediaLoading: 'Завантажую зображення…',
      referenceMediaError: 'Не вдалося завантажити вихідне зображення в цьому браузері.',
      explainBtn: 'Поясни',
      explainTitle: 'Розбір ряду простими словами',
      explainLoading: 'Розбираю рядок…',
      explainSummaryLabel: 'Що це дасть у виробі',
      explainStepsLabel: 'Послідовність дій',
      explainCountLabel: 'Приклад підрахунку петель',
      explainWatchOutLabel: 'На що звернути увагу',
      explainExpectedTotal: 'Очікується петель',
      explainCustomTitle: 'Пояснити незрозумілий рядок із PDF або схеми',
      explainCustomPlaceholder: 'Вставте будь-який рядок: напр., *2 сбн, приб, 1 ссн за задню стінку* повт. 6 разів (30)',
      explainCustomBtn: 'Пояснити рядок',
      scaleModePreset: 'За розміром (XS–XL)',
      scaleModeCustom: 'Свої мірки (см)',
      baseWidthLabel: 'Ширина схеми (см)',
      targetWidthLabel: 'Потрібна ширина (см)',
      baseLengthLabel: 'Довжина схеми (см)',
      targetLengthLabel: 'Потрібна довжина (см)',
      shapingAdjustedLabel: 'Скориговано рядів із приб./уб.',
      sizeWarningTitle: 'Попередження про геометрію виробу',
      warnLargeScale: 'Масштаб змінився на ~{pct}%. Простого множення може бути замало: перевірте пройму, горловину та посадку.',
      warnShapingRisk: 'Виявлено формувальні ряди ({count}). Перевірте розподіл прибавок/убавок і скоси.',
      warnAspectDrift: 'Співвідношення щільності ширини й висоти змістилося на {pct}% — виріб може витягнутися або розширитися.',
      warnSymmetryShift: 'Парність петель змінилася у {count} рядах — переконайтеся, що рапорт залишається симетричним.',
      journalBtn: 'Історія',
      journalTitle: 'Історія проєкту та журнал змін',
      journalSubtitle: 'Зберігайте фото прогресу, гачок, пряжу, щільність і нотатки. Будь-який стан можна повернути.',
      journalSaveBtn: 'Зберегти точку',
      journalAddPhoto: 'Фото прогресу',
      journalPhotoAttached: 'Фото додано',
      journalGaugeLabel: 'Щільність (необов’язково)',
      journalGaugePlaceholder: 'Напр., 16×18 / 10 см',
      journalNoteLabel: 'Нотатка / виправлення',
      journalNotePlaceholder: 'Напр., перейшла на гачок 4.5 мм, переробила край',
      journalRestoreBtn: 'Повернутися сюди',
      journalEmpty: 'Знімків ще немає — збережіть першу контрольну точку.',
      journalRestoredNotice: 'Проєкт повернуто до обраного стану (поточний збережено в журнал).',
      journalEvents: {
        created: 'Створено',
        edited: 'Змінено',
        scaled: 'Масштаб',
        rescued: 'Порятунок',
        milestone: 'Прогрес',
        manual: 'Знімок',
        restored: 'Відкат',
      },
    },
    estimator: {
      title: 'Калькулятор пряжі',
      subtitle: 'Розрахуйте точний метраж, вагу та кількість мотків за вашим зразком щільності та розмірами виробу.',
      presetsLabel: 'Швидкі шаблони',
      presets: {
        scarf: 'Шарф',
        beanie: 'Шапка',
        tote: 'Шопер',
        babyBlanket: 'Дитячий плед',
        throw: 'Плед',
        cardigan: 'Кардиган',
      },
      unitCm: 'см',
      unitIn: 'дюйми',
      unitMeters: 'м',
      unitYards: 'ярд',
      unitGrams: 'г',
      dimensionsTitle: 'Розміри виробу',
      width: 'Ширина',
      length: 'Довжина',
      pieces: 'Деталей',
      gaugeTitle: 'Зразок щільності',
      swatchWidth: 'Ширина зразка',
      swatchHeight: 'Висота зразка',
      swatchStitches: 'Петель у зразку',
      swatchRows: 'Рядів у зразку',
      measuredSwatchLabel: 'Точний метраж на зразок (опц.)',
      measuredSwatchHint: 'Якщо розпустите або зважите зразок і вкажете метраж, розрахунок стане точним.',
      measuredSwatchPlaceholder: 'Напр., 14.5',
      exactModeTag: 'За вашим зразком',
      estimatedModeTag: 'За геометрією петлі',
      yarnTitle: 'Візерунок, пряжа та моток',
      stitchType: 'Основний візерунок',
      stitchTypes: {
        sc: 'СБН (щільний)',
        hdc: 'ПСН (напівстовпчик)',
        dc: 'ССН (з накидом)',
        tr: 'СС2Н (високий)',
        shell: 'Мушлі / ажур',
      },
      yarnWeight: 'Товщина пряжі',
      yarnWeights: {
        lace: 'Lace / ірис',
        sport: 'Sport / тонка',
        dk: 'DK / середня',
        worsted: 'Worsted / Aran',
        bulky: 'Bulky / товста',
      },
      metersPerBall: 'Метрів у мотку',
      gramsPerBall: 'Грамів у мотку',
      bufferPercent: 'Запас на хвостики та вузли',
      totalRequired: 'Потрібно пряжі',
      ballsNeeded: 'Мотків',
      ballsUnit: 'шт',
      estimatedWeight: 'Вага пряжі',
      totalStitches: 'Усього петель',
      totalRows: 'Усього рядів',
      stitchesPerRow: 'Петель у ряду',
      areaLabel: 'Площа',
      per10cm: 'На 10×10 см',
      sizeQuickLabel: 'Швидкий розмір',
      recalcDeltaHint: 'При зміні розміру або пряжі перерахунок виконується миттєво.',
      materialsTitle: 'Чек-ліст матеріалів',
      materials: {
        hook: 'Гачок',
        markers: 'Маркери петель',
        tapestryNeedle: 'Голка для пряжі',
        scissors: 'Ножиці',
        tapeMeasure: 'Сантиметрова стрічка',
        blockingMats: 'Килимки для блокування',
        bagLining: 'Тканина для підкладки',
        buttons: 'Ґудзики',
        pomPom: 'Помпон',
      },
      baseMeterage: 'Основне полотно',
      bufferMeterage: 'Запас',
      formulaNoteExact: 'Точний перерахунок за площею на основі виміряного вами метражу зразка.',
      formulaNoteEstimated: 'Оцінка за розміром петлі, типом візерунка й товщиною пряжі. Для точності вкажіть метраж зразка.',
      createProjectTitle: 'Почати проєкт за цим розрахунком',
      createProjectNameLabel: 'Назва проєкту',
      createProjectBtn: 'Створити й почати проєкт',
      defaultProjectName: 'Проєкт за розрахунком пряжі',
      resetBtn: 'Скинути',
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
      paceChartTitle: 'Темп і тривалість сесій',
      paceChartEmpty: 'Запустіть таймер сесії в трекері та збережіть перше тренування — тут з’явиться графік темпу.',
      totalTimeLabel: 'Час у роботі',
      avgPaceLabel: 'Середній темп',
      bestPaceLabel: 'Рекорд',
      sessionsCountLabel: 'Сесій',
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
      clearChat: 'Clear chat',
      chatYou: 'You',
      chatCoach: 'HookSync',
      timerTitle: 'Session Timer',
      timerStart: 'Start',
      timerPause: 'Pause',
      timerSave: 'Save',
      timerReset: 'Reset',
      timerSaved: 'Session saved',
      timerStitchesLabel: 'stitches this session',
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
      verdictTitle: 'Frog vs. Keep Verdict',
      verdictFrog: 'Recommended: Frog It',
      verdictKeep: 'Recommended: Keep & Twist',
      verdictHybrid: 'Quick Partial Fix',
      effortLabel: 'Effort',
      followupTitle: 'Follow-Up Rescue Q&A',
      followupPlaceholder: 'e.g., “I frogged 2 rows and have 15 stitches instead of 16 — how do I fix it?”',
      followupSend: 'Ask',
      followupThinking: 'Working out the fix...',
      followupQuick: [
        'How do I secure live loops while frogging?',
        'What if I am 1 stitch short after unraveling?',
        'Which design twist is fastest to add?',
      ],
    },
    patterns: {
      title: 'Pattern Studio',
      subtitle: 'Starter tutorials, AI pattern generation, and clean step-by-step breakdowns from photos, PDFs, text, or YouTube links.',
      tabs: {
        library: 'Library',
        idea: 'Idea / AI',
        media: 'Photo / PDF',
        youtube: 'YouTube / Text',
        estimator: 'Yarn Estimator',
      },
      librarySubtitle: 'Open any pattern for a cozy row-by-row tutorial or jump right into voice tracking.',
      openInTracker: 'Track',
      startBtn: 'Start',
      continueTracking: 'Continue',
      startOver: 'Start Over',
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
      youtubePlaceholder: 'https://www.youtube.com/watch?v=…',
      textPasteLabel: 'Or paste raw pattern text',
      textPastePlaceholder: 'R1: 6 sc in magic ring (6)\nR2: inc around (12)…',
      generateCta: 'Build Step-by-Step Tutorial',
      generateAndStartCta: 'Build & Start',
      readyToStartBanner: 'Pattern ready — jump right into Row 1 with voice tracking.',
      estimateFromPattern: 'Estimate Yarn',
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
      editBtn: 'Edit',
      saveChangesBtn: 'Save Changes',
      addRowBtn: 'Add Row',
      removeRowBtn: 'Delete Row',
      scaleBtn: 'Scale Sizes',
      scaleTitle: 'Multi-Size & Gauge Scaler',
      scaleSubtitle: 'Compare the original gauge with your 10×10 cm swatch and pick a target size.',
      sizePresetLabel: 'Size',
      sizeExactSource: 'Exact size values are taken from the imported pattern.',
      sizeEstimatedSource: 'This size is not in the original pattern; the preview is a gauge-based estimate.',
      baseGaugeLabel: 'Pattern gauge (10 cm)',
      newGaugeLabel: 'Your swatch (10 cm)',
      scaleStitchesPer10: 'Stitches',
      scaleRowsPer10: 'Rows',
      scaleRowCountToggle: 'Also rescale total row count',
      scalePreviewLabel: 'Preview',
      applyScaleBtn: 'Apply to Pattern',
      saveScaledCopyBtn: 'Save as Copy',
      exportBtn: 'Export / PDF',
      exportTitle: 'Export & Print Pattern',
      printPdfBtn: 'Print / Save PDF',
      downloadMdBtn: 'Download Markdown (.md)',
      copyMdBtn: 'Copy Text',
      copiedNotice: 'Copied!',
      rowInstructionLabel: 'Row instruction',
      rowRecoveryLabel: 'Recovery tip',
      scaledCopySuffix: 'size',
      auditBtn: 'Check Pattern',
      auditTitle: 'Pre-Flight Pattern Audit',
      auditSubtitle: 'Instant stitch math verification plus deep AI review for suspicious jumps and likely author typos.',
      auditRunAiBtn: 'Deep AI Check',
      auditRunning: 'Auditing pattern…',
      auditStatusReady: 'Ready to Crochet',
      auditStatusCheck: 'Check Details',
      auditStatusFix: 'Needs Fix',
      auditScoreLabel: 'Confidence',
      auditNoIssues: 'No stitch count or row-transition contradictions found.',
      auditIssuesSummary: 'Potential issues found: {count}.',
      correctedChangesLabel: 'Proposed Corrections',
      auditMathTag: 'Row Math',
      auditAiTag: 'AI Review',
      auditSuggestionLabel: 'Suggested check',
      auditRowTag: 'Row',
      saveCorrectedCopyBtn: 'Save Corrected Copy',
      referencePhotoLabel: 'Process Reference',
      finishedPhotoLabel: 'Finished Product Photo',
      referenceMediaLoading: 'Loading reference…',
      referenceMediaError: 'Could not load the original reference in this browser.',
      explainBtn: 'Explain',
      explainTitle: 'Plain-Language Row Breakdown',
      explainLoading: 'Breaking down this line…',
      explainSummaryLabel: 'What it shapes in the piece',
      explainStepsLabel: 'Step-by-step actions',
      explainCountLabel: 'Stitch count example',
      explainWatchOutLabel: 'Watch out for',
      explainExpectedTotal: 'Expected stitches',
      explainCustomTitle: 'Explain any confusing PDF or pattern line',
      explainCustomPlaceholder: 'Paste a line: e.g., *2 sc, inc, 1 dc in BLO* rep 6 times (30)',
      explainCustomBtn: 'Explain Line',
      scaleModePreset: 'By Size (XS–XL)',
      scaleModeCustom: 'Custom Measurements (cm)',
      baseWidthLabel: 'Pattern width (cm)',
      targetWidthLabel: 'Target width (cm)',
      baseLengthLabel: 'Pattern length (cm)',
      targetLengthLabel: 'Target length (cm)',
      shapingAdjustedLabel: 'Shaping rows adjusted',
      sizeWarningTitle: 'Garment Geometry Notice',
      warnLargeScale: 'Scale changed by ~{pct}%. Simple multiplication may distort armholes, neckline, or fit.',
      warnShapingRisk: 'Found {count} shaping row(s). Review increase/decrease placement and slopes carefully.',
      warnAspectDrift: 'Width-to-height gauge ratio drifted by {pct}% — finished proportions may stretch or flatten.',
      warnSymmetryShift: 'Stitch parity flipped in {count} row(s) — verify repeat symmetry before starting.',
      journalBtn: 'History',
      journalTitle: 'Project History & Changelog',
      journalSubtitle: 'Track progress photos, hook, yarn, gauge, fixes, and notes. Roll back to any saved state anytime.',
      journalSaveBtn: 'Save Snapshot',
      journalAddPhoto: 'Progress Photo',
      journalPhotoAttached: 'Photo attached',
      journalGaugeLabel: 'Gauge (opt.)',
      journalGaugePlaceholder: 'e.g., 16×18 / 10 cm',
      journalNoteLabel: 'Note / fixes',
      journalNotePlaceholder: 'e.g., switched to 4.5 mm hook, redid edging',
      journalRestoreBtn: 'Restore State',
      journalEmpty: 'No snapshots yet — save your first checkpoint.',
      journalRestoredNotice: 'Project restored to selected snapshot (current state saved safely).',
      journalEvents: {
        created: 'Created',
        edited: 'Edited',
        scaled: 'Scaled',
        rescued: 'Rescue',
        milestone: 'Progress',
        manual: 'Snapshot',
        restored: 'Rollback',
      },
    },
    estimator: {
      title: 'Yarn Estimator',
      subtitle: 'Calculate required yarn meterage, weight, and skeins from your gauge swatch and project dimensions.',
      presetsLabel: 'Quick presets',
      presets: {
        scarf: 'Scarf',
        beanie: 'Beanie',
        tote: 'Tote Bag',
        babyBlanket: 'Baby Blanket',
        throw: 'Throw',
        cardigan: 'Cardigan',
      },
      unitCm: 'cm',
      unitIn: 'in',
      unitMeters: 'm',
      unitYards: 'yd',
      unitGrams: 'g',
      dimensionsTitle: 'Project Dimensions',
      width: 'Width',
      length: 'Length',
      pieces: 'Pieces',
      gaugeTitle: 'Gauge Swatch',
      swatchWidth: 'Swatch width',
      swatchHeight: 'Swatch height',
      swatchStitches: 'Stitches in swatch',
      swatchRows: 'Rows in swatch',
      measuredSwatchLabel: 'Exact swatch meterage (opt.)',
      measuredSwatchHint: 'Measure or weigh your swatch yarn to scale consumption with exact precision.',
      measuredSwatchPlaceholder: 'e.g., 14.5',
      exactModeTag: 'Exact swatch ratio',
      estimatedModeTag: 'Loop geometry estimate',
      yarnTitle: 'Stitch, Yarn & Skein',
      stitchType: 'Primary stitch',
      stitchTypes: {
        sc: 'Single Crochet (SC)',
        hdc: 'Half Double (HDC)',
        dc: 'Double Crochet (DC)',
        tr: 'Treble (TR)',
        shell: 'Shell / Lace',
      },
      yarnWeight: 'Yarn weight',
      yarnWeights: {
        lace: 'Lace / Thread',
        sport: 'Sport / Fine',
        dk: 'DK / Light',
        worsted: 'Worsted / Aran',
        bulky: 'Bulky / Chunky',
      },
      metersPerBall: 'Meters per skein',
      gramsPerBall: 'Grams per skein',
      bufferPercent: 'Safety buffer for tails & joins',
      totalRequired: 'Total Yarn Needed',
      ballsNeeded: 'Skeins',
      ballsUnit: 'balls',
      estimatedWeight: 'Est. Weight',
      totalStitches: 'Total stitches',
      totalRows: 'Total rows',
      stitchesPerRow: 'Stitches / row',
      areaLabel: 'Total area',
      per10cm: 'Per 10×10 cm',
      sizeQuickLabel: 'Quick garment size',
      recalcDeltaHint: 'Totals recalculate instantly whenever size or yarn changes.',
      materialsTitle: 'Materials Checklist',
      materials: {
        hook: 'Crochet hook',
        markers: 'Stitch markers',
        tapestryNeedle: 'Tapestry needle',
        scissors: 'Scissors',
        tapeMeasure: 'Measuring tape',
        blockingMats: 'Blocking mats',
        bagLining: 'Lining fabric',
        buttons: 'Buttons',
        pomPom: 'Pom-pom',
      },
      baseMeterage: 'Fabric base',
      bufferMeterage: 'Safety buffer',
      formulaNoteExact: 'Scaled directly from your measured swatch area and yarn length.',
      formulaNoteEstimated: 'Estimated from stitch cell geometry, stitch type, and yarn weight. Enter measured swatch meters for exact scaling.',
      createProjectTitle: 'Start a Project from This Estimate',
      createProjectNameLabel: 'Project name',
      createProjectBtn: 'Create & Start Project',
      defaultProjectName: 'Estimated Yarn Project',
      resetBtn: 'Reset',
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
      paceChartTitle: 'Session Pace & Duration',
      paceChartEmpty: 'Start the session timer in Tracker and save your first run to see your pace chart here.',
      totalTimeLabel: 'Total Time',
      avgPaceLabel: 'Avg Pace',
      bestPaceLabel: 'Best Pace',
      sessionsCountLabel: 'Sessions',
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
