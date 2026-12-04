import { LANGUAGES } from '@const/enums';

export const ACTIVITY_START_BTN_TEST_ID = 'startButton';
export const STOP_ICON = 'stopIcon';

export const ACTIVITY_START_BTN = {
  [LANGUAGES.english]: {
    start: 'Start',
    pause: 'Pause',
    finish: 'Finish',
  },
  [LANGUAGES.russian]: {
    start: 'Старт',
    pause: 'Пауза',
    finish: 'Завершить',
  },
} as const;
