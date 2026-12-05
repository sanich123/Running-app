import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentType, PropsWithChildren } from 'react';
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FullWindowOverlay } from 'react-native-screens';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Checkbox, Text, useTheme } from 'react-native-paper';
import { useGetFollowersByUserIdQuery } from '@R/services/followers/followers';
import { useGetGroupMembersQuery, useInviteGroupMembersMutation } from '@R/services/groups/groups';
import { useAppSelector } from '@R/typed-hooks';
import UserAvatar from '@S/avatar/user-avatar/user-avatar';
import { errorToast } from '@S/error-toast/error-toast';
import { successToast } from '@S/success-toast/success-toast';
import { GROUP_INVITATION_LIMIT, GROUPS_COPY } from '../../const';
import type { GroupInviteDialogProps } from './types';

export default function GroupInviteDialog({ groupId, groupName, visible, onDismiss }: GroupInviteDialogProps) {
  const { colors } = useTheme();
  const { bottom: bottomInset, top: topInset } = useSafeAreaInsets();
  const sheetRef = useRef<BottomSheetModal>(null);
  const isSheetPresentedRef = useRef(false);
  const { userId } = useAppSelector(({ auth }) => auth);
  const { language } = useAppSelector(({ settings }) => settings);
  const copy = GROUPS_COPY[language];
  // Gorhom supplies the child container even though FullWindowOverlay types it as required.
  const overlayContainer = Platform.OS === 'ios' ? (FullWindowOverlay as ComponentType<PropsWithChildren>) : undefined;
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const {
    data: followers = [],
    isError: isFollowersError,
    isLoading: isFollowersLoading,
    refetch: refetchFollowers,
  } = useGetFollowersByUserIdQuery(userId ?? '', { skip: !visible || !userId });
  const {
    data: members = [],
    isError: isMembersError,
    isLoading: isMembersLoading,
    refetch: refetchMembers,
  } = useGetGroupMembersQuery({ groupId, status: 'active' }, { skip: !visible });
  const [inviteMembers, { isLoading: isInviting }] = useInviteGroupMembersMutation();
  const activeMemberIds = new Set(members.map(({ userId: memberId }) => memberId));
  const availableFollowers = followers.filter(({ userId: followerId }) => !activeMemberIds.has(followerId));

  useEffect(() => {
    if (visible && !isSheetPresentedRef.current) {
      isSheetPresentedRef.current = true;
      sheetRef.current?.present();
    } else if (!visible && isSheetPresentedRef.current) {
      isSheetPresentedRef.current = false;
      sheetRef.current?.dismiss();
    }
  }, [visible]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior={isInviting ? 'none' : 'close'}
      />
    ),
    [isInviting],
  );

  const handleDismiss = () => {
    isSheetPresentedRef.current = false;
    setSelectedUserIds([]);
    onDismiss();
  };

  const sendInvitations = async () => {
    if (!selectedUserIds.length) return;
    try {
      const { sentCount } = await inviteMembers({ groupId, inviteeUserIds: selectedUserIds }).unwrap();
      successToast(sentCount ? copy.inviteSent.replace('{count}', String(sentCount)) : copy.inviteNoneSent);
      setSelectedUserIds([]);
      if (sheetRef.current) sheetRef.current.dismiss();
      else handleDismiss();
    } catch (error) {
      errorToast(copy.inviteError, error);
    }
  };

  const isLoading = isFollowersLoading || isMembersLoading;
  const isError = isFollowersError || isMembersError;

  if (!visible) return null;

  return (
    <BottomSheetModal
      ref={sheetRef}
      index={0}
      snapPoints={['75%', '94%']}
      enableDynamicSizing={false}
      enablePanDownToClose={!isInviting}
      topInset={topInset + 8}
      bottomInset={0}
      containerComponent={overlayContainer}
      style={styles.modal}
      backdropComponent={renderBackdrop}
      onDismiss={handleDismiss}
      handleStyle={[styles.handle, { backgroundColor: colors.surface }]}
      backgroundStyle={{ backgroundColor: colors.surface }}
      handleIndicatorStyle={{ backgroundColor: colors.outline }}>
      <View testID="group-invite-dialog" style={[styles.sheet, { backgroundColor: colors.surface }]}>
        <Text variant="headlineSmall" style={styles.title}>
          {copy.inviteDialogTitle.replace('{group}', groupName)}
        </Text>
        <View style={styles.sendAction}>
          <Button
            testID="group-invite-send"
            mode="contained"
            onPress={() => void sendInvitations()}
            loading={isInviting}
            disabled={isInviting || isLoading || isError || selectedUserIds.length === 0}>
            {isInviting ? copy.inviteSending : copy.inviteSend}
          </Button>
        </View>
      </View>
      {isError ? (
        <View style={[styles.stateContainer, { backgroundColor: colors.surface }]}>
          <Text>{copy.inviteLoadError}</Text>
          <Button
            onPress={() => {
              void refetchFollowers();
              void refetchMembers();
            }}>
            {copy.inviteRetry}
          </Button>
        </View>
      ) : isLoading ? (
        <View style={[styles.stateContainer, { backgroundColor: colors.surface }]}>
          <ActivityIndicator />
        </View>
      ) : availableFollowers.length === 0 ? (
        <View style={[styles.stateContainer, { backgroundColor: colors.surface }]}>
          <Text>{copy.inviteNoFollowers}</Text>
        </View>
      ) : (
        <BottomSheetScrollView
          testID="group-invite-followers-list"
          style={[styles.followers, { backgroundColor: colors.surface }]}
          contentContainerStyle={[
            styles.followerList,
            { paddingBottom: Math.max(bottomInset, 12), paddingHorizontal: 20 },
          ]}>
          {availableFollowers.map(({ userId: followerId, user }) => {
            const profile = user.profile;
            const name = [profile?.name, profile?.surname].filter(Boolean).join(' ').trim() || copy.inviteUserFallback;
            const isSelected = selectedUserIds.includes(followerId);
            return (
              <Pressable
                key={followerId}
                accessibilityRole="checkbox"
                accessibilityLabel={name}
                accessibilityState={{ checked: isSelected }}
                disabled={!isSelected && selectedUserIds.length >= GROUP_INVITATION_LIMIT}
                testID={`group-invite-follower-${followerId}`}
                onPress={() =>
                  setSelectedUserIds((current) =>
                    isSelected ? current.filter((selectedId) => selectedId !== followerId) : [...current, followerId],
                  )
                }
                style={styles.follower}>
                <UserAvatar
                  testID={`group-invite-avatar-${followerId}`}
                  size={42}
                  profilePhoto={profile?.profilePhoto}
                  placeholder={profile?.profilePhotoBlurhash}
                  name={profile?.name}
                  surname={profile?.surname}
                  cachePolicy="memory-disk"
                  recyclingKey={followerId}
                  transition={0}
                />
                <Text variant="bodyLarge" numberOfLines={1} style={styles.followerName}>
                  {name}
                </Text>
                <Checkbox status={isSelected ? 'checked' : 'unchecked'} color={colors.primary} />
              </Pressable>
            );
          })}
          {selectedUserIds.length >= GROUP_INVITATION_LIMIT ? (
            <Text testID="group-invite-selection-limit" variant="bodySmall" style={styles.limitMessage}>
              {copy.inviteSelectionLimit}
            </Text>
          ) : null}
        </BottomSheetScrollView>
      )}
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  modal: { marginLeft: 'auto', marginRight: 'auto', maxWidth: 600, width: '100%' },
  handle: { borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  sheet: { paddingHorizontal: 20, paddingTop: 10 },
  title: { fontWeight: '700', paddingBottom: 12, paddingTop: 4 },
  sendAction: { alignItems: 'flex-end', paddingBottom: 12 },
  stateContainer: {
    alignItems: 'center',
    flex: 1,
    gap: 8,
    justifyContent: 'center',
    minHeight: 0,
    paddingHorizontal: 20,
  },
  followers: { flex: 1, minHeight: 0 },
  followerList: { paddingBottom: 12 },
  follower: { alignItems: 'center', flexDirection: 'row', gap: 12, minHeight: 60, paddingHorizontal: 2 },
  followerName: { flex: 1 },
  limitMessage: { marginTop: 8 },
});
