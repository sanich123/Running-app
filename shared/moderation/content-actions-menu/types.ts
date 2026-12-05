interface ContentActionsMenuItem {
  label: string;
  testID: string;
  leadingIcon: string;
  systemImage: 'pencil' | 'trash' | 'eye.slash' | 'arrow.uturn.backward';
  onPress: () => void;
  destructive?: boolean;
  disabled?: boolean;
}

export interface ContentActionsMenuProps {
  accessibilityLabel: string;
  iconColor?: string;
  triggerBackgroundColor?: string;
  testID: string;
  reportLabel?: string;
  reportTestID?: string;
  onReport?: () => void;
  showReport?: boolean;
  additionalActions?: ContentActionsMenuItem[];
  blockLabel?: string;
  blockTestID?: string;
  onBlock?: () => void;
}
