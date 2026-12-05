import { Modal } from 'react-native';
import GroupEventLocationPickerContent from './group-event-location-picker-content/group-event-location-picker-content';
import type { GroupEventLocationPickerProps } from './types';

export default function GroupEventLocationPicker({
  visible,
  initialCoordinate,
  copy,
  onDismiss,
  onConfirm,
}: GroupEventLocationPickerProps) {
  return (
    <Modal animationType="slide" onRequestClose={onDismiss} statusBarTranslucent visible={visible}>
      {visible ? (
        <GroupEventLocationPickerContent
          initialCoordinate={initialCoordinate}
          copy={copy}
          onDismiss={onDismiss}
          onConfirm={onConfirm}
        />
      ) : null}
    </Modal>
  );
}
