import { Pressable, StyleSheet, View } from 'react-native';
import { Button, Chip, Icon, Surface, Text } from 'react-native-paper';
import UserAvatar from '@S/avatar/user-avatar/user-avatar';
import { getGroupFriendCountLabel } from '../../const';
import GroupPhoto from '../../group-photo/group-photo';
import useGroupInfoCard from './use-group-info-card';
import type { GroupInfoCardProps } from './types';

export default function GroupInfoCard({ group, isRefreshing = false, onInvite }: GroupInfoCardProps) {
  const {
    name,
    description,
    sports: groupSports,
    categoryTags: groupCategoryTags,
    photoUrl,
    photoPreviewUrl,
    photoBlurhash,
    photoReviewStatus,
    photoPending,
    privacy,
    locationName,
  } = group;
  const categoryTags = groupCategoryTags ?? [];
  const {
    categoryLabels,
    colors,
    copy,
    friends,
    members,
    isActiveMember,
    isJoining,
    isLeaving,
    memberCountLabel,
    isOwner,
    isPending,
    language,
    onJoin,
    onLeave,
    openMembers,
    sportLabels,
  } = useGroupInfoCard(group, isRefreshing);
  const { open, closed, pending, join, request, leave, invite, viewAllMembers } = copy;
  const activities = groupSports.map((sport) => sportLabels[sport]).join(' · ');
  const friendsCountLabel = getGroupFriendCountLabel(language, friends.length);
  const metadata = [
    activities,
    locationName,
    memberCountLabel,
    friends.length ? friendsCountLabel : undefined,
    privacy === 'open' ? open : closed,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Surface style={[styles.hero, { backgroundColor: colors.surface }]} elevation={1}>
      <GroupPhoto
        photoUrl={photoUrl}
        photoPreviewUrl={photoPreviewUrl}
        photoBlurhash={photoBlurhash}
        photoReviewStatus={photoReviewStatus}
        photoPending={photoPending}
        isOwner={isOwner}
        style={[styles.groupPhoto, { backgroundColor: colors.primaryContainer }]}
        iconSize={34}
        testID="group-detail-photo"
      />
      <Text variant="titleLarge" numberOfLines={2} style={styles.title}>
        {name}
      </Text>
      <Text
        variant="bodySmall"
        numberOfLines={2}
        style={[styles.metadata, { color: colors.onSurfaceVariant }]}
        accessibilityLabel={metadata}>
        {metadata}
      </Text>
      {description ? (
        <Text variant="bodyMedium" numberOfLines={4} style={styles.description}>
          {description}
        </Text>
      ) : null}
      {categoryTags.length ? (
        <View style={styles.categories}>
          {categoryTags.map((tag) => (
            <Chip key={tag} compact>
              {categoryLabels[tag]}
            </Chip>
          ))}
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${viewAllMembers}: ${memberCountLabel}`}
        onPress={openMembers}
        style={styles.membersPreview}
        testID="group-member-preview-button">
        {members.length ? (
          <View style={styles.avatarStack}>
            {members.slice(0, 5).map(({ userId, profile }, index) => (
              <View
                key={userId}
                style={[
                  styles.memberAvatar,
                  { backgroundColor: colors.surface, borderColor: colors.surface, zIndex: index },
                  index > 0 && styles.memberAvatarOverlap,
                ]}>
                <UserAvatar
                  size={34}
                  profilePhoto={profile?.profilePhoto}
                  name={profile?.name}
                  surname={profile?.surname}
                  testID={`group-member-avatar-${userId}`}
                />
              </View>
            ))}
          </View>
        ) : (
          <Icon source="account-group-outline" size={24} color={colors.primary} />
        )}
        <Text variant="bodyMedium" style={[styles.memberCount, { color: colors.primary }]}>
          {memberCountLabel}
        </Text>
        <Icon source="chevron-right" size={18} color={colors.primary} />
      </Pressable>
      {!isOwner && !isActiveMember ? (
        <Button
          mode="contained"
          onPress={onJoin}
          loading={isJoining}
          disabled={isJoining || isPending}
          style={styles.actionButton}>
          {isPending ? pending : privacy === 'open' ? join : request}
        </Button>
      ) : null}
      {isActiveMember && !isOwner ? (
        <Button mode="outlined" onPress={onLeave} loading={isLeaving} disabled={isLeaving} style={styles.actionButton}>
          {leave}
        </Button>
      ) : null}
      {onInvite && isActiveMember ? (
        <Button
          icon="account-plus-outline"
          mode="contained-tonal"
          onPress={onInvite}
          style={styles.actionButton}
          testID="group-invite-button">
          {invite}
        </Button>
      ) : null}
    </Surface>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', borderRadius: 18, gap: 8, padding: 16 },
  groupPhoto: { borderRadius: 24, height: 88, width: 88 },
  title: { fontWeight: '800', lineHeight: 28, textAlign: 'center' },
  metadata: { textAlign: 'center' },
  description: { lineHeight: 20, textAlign: 'center' },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  membersPreview: { alignItems: 'center', flexDirection: 'row', gap: 8, justifyContent: 'center', minHeight: 40 },
  avatarStack: { alignItems: 'center', flexDirection: 'row' },
  memberAvatar: { borderRadius: 18, borderWidth: 2, height: 36, overflow: 'hidden', width: 36 },
  memberAvatarOverlap: { marginLeft: -10 },
  memberCount: { fontWeight: '600' },
  actionButton: { alignSelf: 'stretch', marginTop: 0 },
});
