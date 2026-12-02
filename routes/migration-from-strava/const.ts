import { LANGUAGES } from '@const/enums';
import { MIGRATION_SOURCES } from '@U/migration-strava/sources';

export const SOURCE_SELECTOR_COPY = {
  [LANGUAGES.russian]: { label: 'Сервис, из которого переносим', placeholder: 'Выберите сервис' },
  [LANGUAGES.english]: { label: 'Service to transfer from', placeholder: 'Choose a service' },
};

export const MIGRATION_SOURCE_INSTRUCTIONS = {
  [LANGUAGES.russian]: {
    [MIGRATION_SOURCES.strava]: {
      moreInfo: 'Открыть подробную инструкцию по экспорту',
      requestArchive: 'В настройках Strava запросите полный архив данных. Ссылка для скачивания придёт на почту.',
      prepareArchive: 'Скачайте ZIP-архив и выберите его ниже.',
    },
    [MIGRATION_SOURCES.garminConnect]: {
      moreInfo: 'Как запросить архив Garmin Connect',
      requestArchive:
        'В Garmin Connect откройте Account Settings → Data Management → Export Your Data и запросите архив.',
      prepareArchive: 'Когда Garmin пришлёт ссылку, скачайте ZIP-архив и выберите его ниже.',
    },
    [MIGRATION_SOURCES.coros]: {
      moreInfo: 'Как экспортировать историю COROS',
      requestArchive: 'В Training Hub на компьютере откройте Activity List → Export Data и закажите файлы FIT или TCX.',
      prepareArchive:
        'Скачайте экспорт. Если COROS прислал несколько файлов, соберите их в ZIP-архив и выберите его ниже.',
    },
    [MIGRATION_SOURCES.runkeeper]: {
      moreInfo: 'Как экспортировать данные Runkeeper',
      requestArchive:
        'На Runkeeper.com откройте Settings → Account Settings → Export Data, укажите даты и запустите экспорт.',
      prepareArchive:
        'Нажмите Download Now и выберите полученный ZIP-архив ниже. В нём должны быть cardioActivities.csv и файлы GPX.',
    },
    [MIGRATION_SOURCES.adidasRunning]: {
      moreInfo: 'Как запросить архив adidas Running',
      requestArchive: 'На Runtastic.com откройте Home → Account & Data → Export Data и запросите архив аккаунта.',
      prepareArchive: 'Когда письмо будет готово, скачайте ZIP-архив и выберите его ниже.',
    },
  },
  [LANGUAGES.english]: {
    [MIGRATION_SOURCES.strava]: {
      moreInfo: 'Open the detailed export instructions',
      requestArchive: 'In Strava settings, request a full data archive. The download link will arrive by email.',
      prepareArchive: 'Download the ZIP archive and choose it below.',
    },
    [MIGRATION_SOURCES.garminConnect]: {
      moreInfo: 'How to request a Garmin Connect archive',
      requestArchive:
        'In Garmin Connect, open Account Settings → Data Management → Export Your Data and request an archive.',
      prepareArchive: 'When Garmin emails the link, download the ZIP archive and choose it below.',
    },
    [MIGRATION_SOURCES.coros]: {
      moreInfo: 'How to export your COROS history',
      requestArchive: 'In Training Hub on desktop, open Activity List → Export Data and request FIT or TCX files.',
      prepareArchive:
        'Download the export. If COROS sends multiple files, put them in a ZIP archive and choose it below.',
    },
    [MIGRATION_SOURCES.runkeeper]: {
      moreInfo: 'How to export your Runkeeper data',
      requestArchive:
        'On Runkeeper.com, open Settings → Account Settings → Export Data, choose a date range, and request the export.',
      prepareArchive:
        'Choose Download Now and select the ZIP archive below. It should contain cardioActivities.csv and GPX files.',
    },
    [MIGRATION_SOURCES.adidasRunning]: {
      moreInfo: 'How to request an adidas Running archive',
      requestArchive: 'On Runtastic.com, open Home → Account & Data → Export Data and request your account archive.',
      prepareArchive: 'When the email arrives, download the ZIP archive and choose it below.',
    },
  },
} as const;

export const STRAVA_EXPORT_URL =
  'https://support.strava.com/hc/en-us/articles/216918437-Exporting-your-Data-and-Bulk-Export#h_01GG58HC4F1BGQ9PQZZVANN6WF';

export const MIGRATION_STATES = {
  [LANGUAGES.russian]: {
    title: 'Перенос истории активности',
    howItWorks: 'Как это работает',
    ableToTransfer: 'Перенесите историю тренировок из другого сервиса в Runich.',
    moreInfo: 'Подробная инструкция по экспорту данных',
    archiveToEmail: 'Запросите архив у сервиса',
    whereToUpload: 'Скачайте и выберите ZIP-архив ниже',
    removeMedia: 'Фото и видео будут удалены из архива, чтобы уменьшить его размер.',
    processUnZipping: 'Распаковка и повторная упаковка архива могут занять некоторое время.',
    wifiConnection: 'Для загрузки нужен стабильный интернет, желательно быстрый Wi‑Fi.',
    serverResponseTime:
      'После подготовки архив загружается в фоновом режиме. Можно свернуть приложение, перейти к тренировке или вернуться на эту страницу позже — здесь будет актуальный прогресс.',
    archiveLimit: 'Размер архива не должен превышать 150 МБ. Если нужно загрузить архив большего размера, ',
    feedbackLink: 'напишите в обратную связь',
    unzipping: 'Распаковываем архив',
    remove: 'Удаляем медиа',
    zipping: 'Собираем архив',
    transfer: 'Загружаем архив на сервер',
    waitingForServer: 'Ожидаем ответа сервера',
    uploading: 'Загружаем архив в фоне',
    queued: 'Архив принят в обработку',
    queueAhead: (count: number, position: number, total: number) =>
      `Ваша задача в очереди: ${position} из ${total}. Перед вами: ${count}.`,
    queueNext: (position: number, total: number) =>
      `Ваша задача следующая: ${position} из ${total}. Начнём сразу после текущей обработки.`,
    processing: 'Обрабатываем архив',
    cleaning: 'Удаляем временные файлы',
    successSending: 'Архив обработан.',
    duplicatesSkipped: 'При повторной загрузке уже импортированные активности будут пропущены.',
    failed: 'Не удалось обработать архив',
    cancelled: 'Загрузка архива отменена',
    statusError: 'Не удалось получить статус обработки. Повторяем попытку...',
    progress: 'Обработано активностей',
    processed: 'Обработано',
    imported: 'Импортировано',
    skipped: 'Пропущено',
    chooseArchive: 'Выбрать ZIP-архив',
    unzip: 'Распаковываем...',
    removing: 'Удаляем медиа...',
    zip: 'Запаковываем...',
    sending: 'Загружаем...',
    waiting: 'Ожидаем ответа сервера...',
    clean: 'Удаляем временные файлы...',
    success: 'Успешно!',
    uploadProgress: 'Прогресс загрузки архива',
    cancel: 'Отменить загрузку',
    errorTitle: 'Ошибка переноса',
    closeError: 'Закрыть сообщение об ошибке',
    error: 'Ошибка',
    stravaTested:
      'Перенос из Strava проверялся на реальных архивах. Для остальных сервисов обработка реализована по документации и опубликованным примерам; структура отдельных архивов может отличаться, поэтому возможны ошибки импорта.',
    docsOnly:
      'Для этого сервиса обработка реализована по документации и опубликованным примерам, но не проверялась на реальном архиве. Структура вашего архива может отличаться, поэтому возможны ошибки импорта.',
    profileTitle: 'Данные профиля для импорта',
    profileHint:
      'Подставили данные из профиля. Возраст или пульс покоя и максимальный пульс нужны для расчёта пульсовых зон. Вес, рост и пол помогают точнее оценить калории.',
    ageLabel: 'Возраст',
    weightLabel: 'Вес, кг',
    heightLabel: 'Рост, см',
    restingHeartRateLabel: 'Пульс в покое',
    maxHeartRateLabel: 'Максимальный пульс',
    genderLabel: 'Пол',
    maleLabel: 'Мужчина',
    femaleLabel: 'Женщина',
    saveProfile: 'Сохранить данные и продолжить',
    saveProfileError: 'Не удалось сохранить данные профиля',
    chooseServiceFirst: 'Сначала выберите сервис',
  },
  [LANGUAGES.english]: {
    title: 'Transfer activity history',
    howItWorks: 'How it works',
    ableToTransfer: 'Bring your workout history from another service to Runich.',
    moreInfo: 'Read the detailed export instructions',
    archiveToEmail: 'Request an archive from the service',
    whereToUpload: 'Download and choose the ZIP archive below',
    removeMedia: 'Photos and videos will be removed from the archive to reduce its size.',
    processUnZipping: 'Unpacking and repacking the archive may take some time.',
    wifiConnection: 'A stable internet connection is required, preferably fast Wi‑Fi.',
    serverResponseTime:
      'After preparation, the archive uploads in the background. You can minimize the app, record a workout, or return to this page later to see the current progress.',
    archiveLimit: 'The archive size must not exceed 150 MB. If you need to upload a larger archive, ',
    feedbackLink: 'contact us through feedback',
    unzipping: 'Unzipping',
    remove: 'Remove media',
    zipping: 'Repacking the archive',
    transfer: 'Uploading archive to the server',
    waitingForServer: 'Waiting for the server response',
    uploading: 'Uploading the archive in the background',
    queued: 'Archive accepted for processing',
    queueAhead: (count: number, position: number, total: number) =>
      `Your task is ${position} of ${total} in the queue. There are ${count} tasks ahead of yours.`,
    queueNext: (position: number, total: number) =>
      `Your task is next: ${position} of ${total}. It will start as soon as the current task finishes.`,
    processing: 'Processing the archive',
    cleaning: 'Removing temporary files',
    successSending: 'Archive processed.',
    duplicatesSkipped: 'Activities already imported will be skipped if you upload the archive again.',
    failed: 'The archive could not be processed',
    cancelled: 'Archive upload cancelled',
    statusError: 'Could not load the processing status. Retrying...',
    progress: 'Activities processed',
    processed: 'Processed',
    imported: 'Imported',
    skipped: 'Skipped',
    chooseArchive: 'Choose a ZIP archive',
    unzip: 'Unzipping...',
    removing: 'Removing media...',
    zip: 'Zipping...',
    sending: 'Uploading...',
    waiting: 'Waiting for the server response...',
    clean: 'Removing temporary files...',
    success: 'Success!',
    uploadProgress: 'Archive upload progress',
    cancel: 'Cancel upload',
    errorTitle: 'Transfer error',
    closeError: 'Close error message',
    error: 'Error',
    stravaTested:
      'Strava import has been checked against real archives. Imports from other services follow their documentation and published examples; archive structures may vary, so import errors are possible.',
    docsOnly:
      'This importer follows the service documentation and published examples but has not been checked against a real archive. Your archive may have a different structure, so import errors are possible.',
    profileTitle: 'Profile data for the import',
    profileHint:
      'Your profile values are prefilled. Age or resting and maximum heart rate are used to calculate heart rate zones. Weight, height, and gender help estimate calories.',
    ageLabel: 'Age',
    weightLabel: 'Weight, kg',
    heightLabel: 'Height, cm',
    restingHeartRateLabel: 'Resting heart rate',
    maxHeartRateLabel: 'Maximum heart rate',
    genderLabel: 'Gender',
    maleLabel: 'Male',
    femaleLabel: 'Female',
    saveProfile: 'Save profile data and continue',
    saveProfileError: 'Could not save your profile data',
    chooseServiceFirst: 'Choose a service first',
  },
};

export type MigrationCopy = (typeof MIGRATION_STATES)[LANGUAGES.english];
