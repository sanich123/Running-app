import { lazy } from 'react';

export const LazyActivitiesList = lazy(() => import('@Routes/activities-list/activities-list'));
export const LazyActivityRecordsPage = lazy(
  () => import('@Routes/records/activity-records-page/activity-records-page'),
);
export const LazyActivity = lazy(() => import('@Routes/activity/activity'));
export const LazyActivityDetailsPage = lazy(() => import('@Routes/activity-details/activity-details'));
export const LazyAddTrackPage = lazy(() => import('@Routes/maps-page/add-track-page/add-track-page'));
export const LazyActivityStatisticsPage = lazy(
  () => import('@Routes/activity-details/activity-statistics-page/activity-statistics-page'),
);
export const LazyCreateGroupPage = lazy(() => import('@Routes/groups/create-group-page/create-group-page'));
export const LazyCreateOfflineMapPage = lazy(
  () => import('@Routes/maps-page/create-offline-map-page/create-offline-map-page'),
);
export const LazyOfflineMapPage = lazy(() => import('@Routes/maps-page/offline-map-page/offline-map-page'));
export const LazyGroupDetailPage = lazy(() => import('@Routes/groups/group-detail-page/group-detail-page'));
export const LazyGroupMembersPage = lazy(
  () => import('@Routes/groups/group-detail-page/group-members-page/group-members-page'),
);
export const LazyGroupEventsPage = lazy(
  () => import('@Routes/groups/group-detail-page/group-events-page/group-events-page'),
);
export const LazyGroupEventDetailsPage = lazy(
  () => import('@Routes/groups/group-detail-page/group-event-details-page/group-event-details-page'),
);
export const LazyGroupEventMapPage = lazy(
  () => import('@Routes/groups/group-detail-page/group-event-details-page/group-event-map-page/group-event-map-page'),
);
export const LazyGroupEventAttendeesPage = lazy(
  () =>
    import('@Routes/groups/group-detail-page/group-event-details-page/group-event-attendees-page/group-event-attendees-page'),
);
export const LazyCreateGroupContentPage = lazy(
  () => import('@Routes/groups/create-group-content-page/create-group-content-page'),
);
export const LazyEditGroupPage = lazy(() => import('@Routes/groups/edit-group-page/edit-group-page'));
export const LazyEquipmentPage = lazy(() => import('@Routes/equipment/equipment-page/equipment-page'));
export const LazyEquipmentFormPage = lazy(() => import('@Routes/equipment/equipment-form-page/equipment-form-page'));
export const LazyEquipmentDetailPage = lazy(
  () => import('@Routes/equipment/equipment-detail-page/equipment-detail-page'),
);
export const LazyGroupRequestsPage = lazy(() => import('@Routes/groups/group-requests-page/group-requests-page'));
export const LazyGroupsPage = lazy(() => import('@Routes/groups/groups-page/groups-page'));
export const LazyGroupsSearchPage = lazy(() => import('@Routes/groups/groups-search-page/groups-search-page'));
export const LazyMapsPage = lazy(() => import('@Routes/maps-page/maps-page'));
export const LazyProfileAvatarEditor = lazy(
  () => import('@Routes/profile/profile-settings/profile-avatar-editor/profile-avatar-editor'),
);
export const LazyUserProfileAvatar = lazy(() => import('@S/avatar/user-profile-avatar/user-profile-avatar'));
export const LazyGenderBtns = lazy(() => import('@Routes/profile/profile-settings/gender-btns/gender-btns'));
export const LazyInputBio = lazy(() => import('@Routes/profile/profile-settings/input-bio/input-bio'));
export const LazyInputsNameSurname = lazy(
  () => import('@Routes/profile/profile-settings/inputs-name-surname/inputs-name-surname'),
);
export const LazyInputsWeightCity = lazy(
  () => import('@Routes/profile/profile-settings/inputs-weight-city/inputs-weight-city'),
);
export const LazyInputsHeightAge = lazy(
  () => import('@Routes/profile/profile-settings/inputs-height-age/inputs-height-age'),
);
export const LazyInputsHeartRate = lazy(
  () => import('@Routes/profile/profile-settings/inputs-heart-rate/inputs-heart-rate'),
);
export const LazyLegalInformation = lazy(
  () => import('@Routes/legal-information/legal-information-page/legal-information-page'),
);
export const LazyLegalDocumentPage = lazy(
  () => import('@Routes/legal-documents/legal-document-page/legal-document-page'),
);
export const LazyLegalIndexPage = lazy(() => import('@Routes/legal-documents/legal-index-page/legal-index-page'));
export const LazyChangePassword = lazy(() => import('@Routes/sign-in/change-password/change-password'));
export const LazyConfirmEmailCodePage = lazy(() => import('@Routes/confirm-email-code-page/confirm-email-code-page'));
export const LazyFeedbackPage = lazy(() => import('@Routes/feedback/feedback-page/feedback-page'));
export const LazyDashboard = lazy(() => import('@Routes/statistic/dashboard/dashboard'));
export const LazyLikesList = lazy(() => import('@Routes/likes-list/likes-list'));
export const LazyListOfFollowers = lazy(() => import('@Routes/followers-page/list-of-followers/list-of-followers'));
export const LazyListOfFollowing = lazy(() => import('@Routes/followings-page/list-of-following/list-of-following'));
export const LazyListOfUsers = lazy(() => import('@Routes/users-page/list-of-users/list-of-users'));
export const LazyMaintenance = lazy(() => import('@Routes/maintenance/maintenance-page/maintenance-page'));
export const LazyMapPage = lazy(() => import('@Routes/map-page/map-page'));
export const LazyMediaGrid = lazy(() => import('@Routes/media-grid/media-grid'));
export const LazyMigrationFromStrava = lazy(() => import('@Routes/migration-from-strava/migration-from-strava'));
export const LazyMonthStatistics = lazy(() => import('@Routes/statistic/month-statistics/month-statistics'));
export const LazyPhotoViewer = lazy(() => import('@Routes/photo-viewer/photo-viewer'));
export const LazyProfileEditBtn = lazy(() => import('@Routes/profile/edit-btn/edit-btn'));
export const LazyProfilePage = lazy(() => import('@Routes/profile/profile-page/profile-page'));
export const LazyProfilePrivacySettingsPage = lazy(
  () => import('@Routes/profile/privacy-settings/profile-privacy-settings-page/profile-privacy-settings-page'),
);
export const LazyProfilePrivacyPreviewsPage = lazy(
  () => import('@Routes/profile/privacy-settings/profile-privacy-previews-page/profile-privacy-previews-page'),
);
export const LazyAdminDashboard = lazy(() => import('@Routes/admin/admin-dashboard'));
export const LazyNotificationsPage = lazy(() => import('@Routes/notifications/notifications-page/notifications-page'));
export const LazyUpdateAppPage = lazy(() => import('@Routes/update-app/update-app-page/update-app-page'));
export const LazyWatchImportPage = lazy(() => import('@Routes/watch-import/watch-import-page/watch-import-page'));
export const LazyNotificationSettingsPage = lazy(
  () => import('@Routes/notifications/notification-settings-page/notification-settings-page'),
);
export const LazySaveResult = lazy(() => import('@Routes/save-activity-page/save-result/save-result'));
export const LazySettingsPage = lazy(() => import('@Routes/settings-page/settings-page'));
export const LazyUsersSettingsIcons = lazy(() => import('@S/users-settings-icons/users-settings-icons'));
