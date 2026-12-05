import { fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { Mutex } from 'async-mutex';
import { fetch as nitroFetch } from 'react-native-nitro-fetch';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import { ROUTES } from '@const/enums';
import { resetAuthSlice, setAuthTokens } from '@R/slices/auth/auth';
import { flushAuthPersistence } from '@R/slices/auth/persistence';
import { deviceId, deviceName, deviceMetadata, platform } from '@U/device/device-id';
import type { ApiState, AuthResponse } from './auth-types';
import type { BaseQueryApi, FetchArgs } from '@reduxjs/toolkit/query/react';

export enum Tags {
  activities = 'activities',
  statistics = 'statistics',
  profile = 'profile',
  comments = 'comments',
  commentCounts = 'commentCounts',
  commentLikes = 'commentLikes',
  likes = 'likes',
  friends = 'friends',
  users = 'users',
  subscription = 'subscription',
  notifications = 'notifications',
  moderationReports = 'moderationReports',
  moderationReport = 'moderationReport',
  moderationAppeals = 'moderationAppeals',
  adminAccess = 'adminAccess',
  adminFeedback = 'adminFeedback',
  adminFeedbackItem = 'adminFeedbackItem',
  adminUsers = 'adminUsers',
  adminAccessAudit = 'adminAccessAudit',
  groups = 'groups',
  equipment = 'equipment',
}

export enum Methods {
  post = 'POST',
  put = 'PUT',
  delete = 'DELETE',
  patch = 'PATCH',
}

export enum Routes {
  user = 'user',
  profile = 'profile',
  activity = 'activity',
  friend = 'friend',
  comment = 'comment',
  commentLike = 'commentLike',
  like = 'like',
  auth = 'auth',
  activityId = 'activityId',
  favorites = 'favorites',
  withRoutes = 'with-routes',
  favorite = 'favorite',
  all = 'all',
  photos = 'photos',
  followers = 'followers',
  statistics = 'statistics',
  email = 'email',
  notification = 'notification',
  moderation = 'moderation',
  admin = 'admin',
  groups = 'groups',
  equipment = 'equipment',
}

export const API_NAME = 'runnichApi';
const LIMIT_OF_REQUEST = 25000;
export const MEDIA_UPLOAD_REQUEST_TIMEOUT = 60_000;

export const PUBLIC_AUTH_ENDPOINTS = new Set([
  'registerUser',
  'loginUser',
  'loginWithYandexNative',
  'loginWithVkNative',
  'requestEmailLink',
  'refreshToken',
  'verifyConfig',
  'confirmSignUpCodeByEmail',
  'getEmailCodeForPassword',
  'verifyPasswordChangeCode',
  'changePassword',
]);

const baseQuery = fetchBaseQuery({
  baseUrl: process.env.EXPO_PUBLIC_BASE_URL ?? 'http://localhost:3000',
  timeout: LIMIT_OF_REQUEST,
  fetchFn: nitroFetch,
  prepareHeaders: (headers, { endpoint, getState }) => {
    const accessToken = (getState() as ApiState).auth.accessToken;
    if (accessToken && !PUBLIC_AUTH_ENDPOINTS.has(endpoint)) {
      headers.set('authorization', `Bearer ${accessToken}`);
    }
    headers.set('x-device-id', deviceId);
    headers.set('x-device-name', deviceName);
    const platformHeader =
      endpoint === 'loginWithVkNative' && (Platform.OS === 'ios' || Platform.OS === 'android') ? Platform.OS : platform;
    headers.set('x-platform', platformHeader);
    const deviceHeaders = {
      'x-device-model': deviceMetadata.model,
      'x-device-manufacturer': deviceMetadata.manufacturer,
      'x-device-os-name': deviceMetadata.osName,
      'x-device-os-version': deviceMetadata.osVersion,
      'x-device-type': deviceMetadata.deviceType,
      'x-app-version': deviceMetadata.appVersion,
      'x-app-build': deviceMetadata.appBuild,
    };
    Object.entries(deviceHeaders).forEach(([name, value]) => {
      if (value) headers.set(name, value);
    });
    return headers;
  },
});

const mutex = new Mutex();

async function showErrorToast(message: string, error?: unknown) {
  try {
    const { errorToast } = await import('@S/error-toast/error-toast');
    errorToast(message, error);
  } catch {
    // Error reporting must not turn the original API error into an unhandled exception.
  }
}

async function handleAuthFailure(api: BaseQueryApi) {
  api.dispatch(resetAuthSlice());
  await flushAuthPersistence();
  router.replace(`/${ROUTES.signIn}`);
  await showErrorToast('Не удалось обновить авторизационные данные. Пожалуйста, авторизуйтесь повторно');
}

export async function baseQueryWithReauth(args: string | FetchArgs, api: BaseQueryApi, extraOptions: object) {
  await mutex.waitForUnlock();
  let result = await baseQuery(args, api, extraOptions);
  const { refreshToken } = (api.getState() as ApiState).auth;

  if (result.error?.status === 401 && !PUBLIC_AUTH_ENDPOINTS.has(api.endpoint)) {
    if (!refreshToken) {
      await handleAuthFailure(api);
      return result;
    }

    if (!mutex.isLocked()) {
      const release = await mutex.acquire();
      try {
        const refreshResult = await baseQuery(
          {
            url: 'auth/refresh',
            method: 'POST',
            body: { refreshToken },
          },
          api,
          extraOptions,
        );
        const refreshData = refreshResult.data as AuthResponse | undefined;
        const newAccessToken = refreshData?.accessToken;

        if (newAccessToken) {
          api.dispatch(setAuthTokens({ accessToken: newAccessToken, refreshToken: refreshData?.refreshToken }));
          await flushAuthPersistence();
          result = await baseQuery(args, api, extraOptions);
        } else if (refreshResult.error?.status === 401) {
          await handleAuthFailure(api);
        } else {
          result = refreshResult;
        }
      } catch (error) {
        await showErrorToast('', error);
      } finally {
        release();
      }
    } else {
      await mutex.waitForUnlock();
      result = await baseQuery(args, api, extraOptions);
    }
  }

  const isGatewayFailure =
    result.error?.status === 502 ||
    result.error?.status === 503 ||
    (result.error?.status === 'PARSING_ERROR' &&
      (result.error.originalStatus === 502 || result.error.originalStatus === 503));

  if (isGatewayFailure) {
    try {
      router.replace(`/${ROUTES.maintenance}`);
    } catch {
      // The imperative router can be unavailable before the first render. Keep the API error intact.
    }
  }

  return result;
}
