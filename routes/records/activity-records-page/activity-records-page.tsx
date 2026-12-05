import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, IconButton, Menu, useTheme } from 'react-native-paper';
import { LANGUAGES, ROUTES } from '@const/enums';
import { useGetActivityRecordsQuery } from '@R/services/activity/activity';
import { useAppSelector } from '@R/typed-hooks';
import ErrorComponent from '@S/error-component/error-component';
import { IOS_HEADER_ITEM_WIDTH_PROPS } from '@S/header-toolbar-const';
import ActivityRecordList from './activity-record-list/activity-record-list';
import { ACTIVITY_RECORD_CATEGORIES, ACTIVITY_RECORDS_COPY, getActivityRecordCategoryLabel } from './const';
import RecordCategoryList from './record-category-list/record-category-list';
import { getSingleParam } from './utils';

export default function ActivityRecordsPage() {
  const { colors } = useTheme();
  const router = useRouter();
  const { userId: currentUserId } = useAppSelector(({ auth }) => auth);
  const { language } = useAppSelector(({ settings }) => settings);
  const params = useLocalSearchParams<{ userId?: string | string[]; category?: string | string[] }>();
  const userId = getSingleParam(params.userId) ?? currentUserId ?? '';
  const requestedCategory = getSingleParam(params.category);
  const category = ACTIVITY_RECORD_CATEGORIES.find((item) => item === requestedCategory);
  const isOwner = userId === currentUserId;
  const [showExcluded, setShowExcluded] = useState(false);
  const [isHeaderMenuVisible, setIsHeaderMenuVisible] = useState(false);
  const copy = ACTIVITY_RECORDS_COPY[language === LANGUAGES.english ? LANGUAGES.english : LANGUAGES.russian];
  const recordsQuery = useGetActivityRecordsQuery(
    { userId, category, includeExcluded: showExcluded },
    { skip: !userId || (!category && showExcluded) },
  );
  const overviewQuery = useGetActivityRecordsQuery({ userId }, { skip: !userId || Boolean(category) });
  const activeQuery = category ? recordsQuery : overviewQuery;

  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: category ? getActivityRecordCategoryLabel(category, language) : copy.records,
          headerRight:
            Platform.OS !== 'ios' && isOwner && category
              ? () => (
                  <Menu
                    visible={isHeaderMenuVisible}
                    onDismiss={() => setIsHeaderMenuVisible(false)}
                    anchorPosition="bottom"
                    statusBarHeight={0}
                    anchor={
                      <IconButton
                        icon="dots-vertical"
                        accessibilityLabel={copy.recordActions}
                        testID="records-header-menu-trigger"
                        onPress={() => setIsHeaderMenuVisible(true)}
                      />
                    }>
                    <Menu.Item
                      title={showExcluded ? copy.hideExcluded : copy.showExcluded}
                      leadingIcon={showExcluded ? 'eye-outline' : 'eye-off-outline'}
                      testID="records-header-toggle-excluded"
                      onPress={() => {
                        setIsHeaderMenuVisible(false);
                        setShowExcluded((visible) => !visible);
                      }}
                    />
                  </Menu>
                )
              : undefined,
        }}
      />
      {Platform.OS === 'ios' && isOwner && category ? (
        <Stack.Toolbar placement="right">
          <Stack.Toolbar.Menu
            {...IOS_HEADER_ITEM_WIDTH_PROPS}
            icon="ellipsis"
            accessibilityLabel={copy.recordActions}
            tintColor={colors.onSurface}>
            <Stack.Toolbar.MenuAction
              icon={showExcluded ? 'eye' : 'eye.slash'}
              onPress={() => setShowExcluded((visible) => !visible)}>
              {showExcluded ? copy.hideExcluded : copy.showExcluded}
            </Stack.Toolbar.MenuAction>
          </Stack.Toolbar.Menu>
        </Stack.Toolbar>
      ) : null}
      {activeQuery.isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" />
        </View>
      ) : activeQuery.isError && activeQuery.error ? (
        <ErrorComponent error={activeQuery.error} refetch={activeQuery.refetch} />
      ) : category ? (
        <ActivityRecordList
          copy={copy}
          failedAnalysisCount={recordsQuery.data?.failedAnalysisCount ?? 0}
          isOwner={isOwner}
          language={language}
          onOpenActivity={(record) =>
            router.push(
              `/${ROUTES.activity}/${record.activityId}?recordCategory=${encodeURIComponent(record.category)}` as never,
            )
          }
          pendingAnalysisCount={recordsQuery.data?.pendingAnalysisCount ?? 0}
          records={recordsQuery.data?.records ?? []}
          showExcluded={showExcluded}
        />
      ) : (
        <RecordCategoryList
          categories={overviewQuery.data?.categories ?? []}
          copy={copy}
          language={language}
          onSelectCategory={(nextCategory) =>
            router.push({ pathname: `/${ROUTES.records}`, params: { userId, category: nextCategory } } as never)
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  centered: { alignItems: 'center', flex: 1, justifyContent: 'center' },
});
