import { useRef } from 'react';
import { IconButton } from 'react-native-paper';
import { setSport as setActivitySport } from '@R/slices/activity/activity';
import { useAppDispatch, useAppSelector } from '@R/typed-hooks';
import ChooseSportModal from '@S/choose-sport-modal/choose-sport-modal';
import { getIconNameByTypeOfSport } from '@U/icon-utils';
import { useActivitySportParams, useSetActivitySportParams } from '../activity-params';
import type { SPORTS_BTNS_VALUES } from '@const/sports';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';

export default function IconChooseSport({ disabled = false }: { disabled?: boolean }) {
  const chooseSportModal = useRef<BottomSheetModal>(null);
  const dispatch = useAppDispatch();
  const { language } = useAppSelector(({ settings }) => settings);
  const { sport } = useActivitySportParams();
  const { setSport } = useSetActivitySportParams();

  return (
    <>
      <IconButton
        testID="choose-activity-sport"
        icon={getIconNameByTypeOfSport(sport)}
        size={24}
        disabled={disabled}
        accessibilityLabel={language === 'russian' ? 'Выбрать вид тренировки' : 'Choose activity type'}
        style={styles.button}
        onPress={() => chooseSportModal.current?.present()}
        mode="outlined"
      />
      <ChooseSportModal
        chooseSportModalRef={chooseSportModal}
        selectedSport={sport}
        onSportChange={(value) => {
          setSport(value);
          dispatch(setActivitySport(value as SPORTS_BTNS_VALUES));
        }}
      />
    </>
  );
}

const styles = {
  button: { borderRadius: 28, height: 56, margin: 0, width: 56 },
};
