import { ANDROID_UNIVERSAL_LINK_FILTERS } from './config/universal-links';

const IS_DEV = process.env.APP_VARIANT === 'development';
const IS_STAGE = process.env.EXPO_PUBLIC_BASE_URL === 'https://stage.runich-app.ru';
const ROUTER_ORIGIN = IS_STAGE ? 'https://stage-web.runich-app.ru' : 'https://runich-app.ru';

export default {
  expo: {
    owner: 'sanich123',
    name: IS_DEV ? 'Runich(dev)' : 'Runich',
    slug: 'running-app',
    scheme: IS_DEV ? 'runich-dev' : 'runich',
    version: '1.6.0',
    orientation: 'portrait',
    runtimeVersion: { policy: 'appVersion' },
    icon: IS_DEV ? './assets/images/icon-dev.png' : './assets/images/icon.png',
    userInterfaceStyle: 'automatic',
    experiments: {
      typedRoutes: true,
      tsconfigPaths: true,
      reactCompiler: true,
      chunking: { mode: 'granular' },
    },
    assetBundlePatterns: ['**/*'],
    ios: {
      usesAppleSignIn: true,
      icon: IS_DEV ? './assets/images/icon-dev.png' : './assets/images/icon.png',
      associatedDomains: [
        'applinks:runich-app.ru',
        'applinks:stage-web.runich-app.ru',
        ...(process.env.YANDEX_NATIVE_CLIENT_ID
          ? [`applinks:yx${process.env.YANDEX_NATIVE_CLIENT_ID}.oauth.yandex.ru`]
          : []),
      ],
      entitlements: {
        'com.apple.developer.networking.wifi-info': true,
        'com.apple.developer.healthkit': true,
      },
      privacyManifests: {
        NSPrivacyCollectedDataTypes: [
          {
            NSPrivacyCollectedDataType: 'NSPrivacyCollectedDataTypeHealth',
            NSPrivacyCollectedDataTypeLinked: true,
            NSPrivacyCollectedDataTypeTracking: false,
            NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAppFunctionality'],
          },
          {
            NSPrivacyCollectedDataType: 'NSPrivacyCollectedDataTypeFitness',
            NSPrivacyCollectedDataTypeLinked: true,
            NSPrivacyCollectedDataTypeTracking: false,
            NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAppFunctionality'],
          },
          {
            NSPrivacyCollectedDataType: 'NSPrivacyCollectedDataTypePreciseLocation',
            NSPrivacyCollectedDataTypeLinked: true,
            NSPrivacyCollectedDataTypeTracking: false,
            NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAppFunctionality'],
          },
          {
            NSPrivacyCollectedDataType: 'NSPrivacyCollectedDataTypeUserID',
            NSPrivacyCollectedDataTypeLinked: true,
            NSPrivacyCollectedDataTypeTracking: false,
            NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAppFunctionality'],
          },
          {
            NSPrivacyCollectedDataType: 'NSPrivacyCollectedDataTypeEmailAddress',
            NSPrivacyCollectedDataTypeLinked: true,
            NSPrivacyCollectedDataTypeTracking: false,
            NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAppFunctionality'],
          },
          {
            NSPrivacyCollectedDataType: 'NSPrivacyCollectedDataTypeName',
            NSPrivacyCollectedDataTypeLinked: true,
            NSPrivacyCollectedDataTypeTracking: false,
            NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAppFunctionality'],
          },
          {
            NSPrivacyCollectedDataType: 'NSPrivacyCollectedDataTypePhotosorVideos',
            NSPrivacyCollectedDataTypeLinked: true,
            NSPrivacyCollectedDataTypeTracking: false,
            NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAppFunctionality'],
          },
          {
            NSPrivacyCollectedDataType: 'NSPrivacyCollectedDataTypeOtherUserContent',
            NSPrivacyCollectedDataTypeLinked: true,
            NSPrivacyCollectedDataTypeTracking: false,
            NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAppFunctionality'],
          },
          {
            NSPrivacyCollectedDataType: 'NSPrivacyCollectedDataTypeDeviceID',
            NSPrivacyCollectedDataTypeLinked: true,
            NSPrivacyCollectedDataTypeTracking: false,
            NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAppFunctionality'],
          },
        ],
        NSPrivacyAccessedAPITypes: [
          {
            NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults',
            NSPrivacyAccessedAPITypeReasons: ['CA92.1'],
          },
        ],
      },
      config: { usesNonExemptEncryption: false },
      infoPlist: {
        UIBackgroundModes: ['location', 'fetch', 'remote-notification'],
        NSLocationAlwaysAndWhenInUseUsageDescription:
          'Runich использует геолокацию в фоне для записи маршрута активной тренировки, даже если экран заблокирован или приложение работает в фоне. Фоновая геолокация используется только пока тренировка записывается и прекращается после ее остановки.',
        NSLocationWhenInUseUsageDescription:
          'Приложению Runich нужен доступ к геолокации во время использования для записи активной тренировки. Вне тренировки геолокация не используется.',
        NSMotionUsageDescription:
          'Приложение Runich использует данные о движении и шагах для определения активности и подсчета шагов во время тренировки',
        NSHealthShareUsageDescription:
          'Runich считывает тренировки, маршруты, шаги и доступные измерения пульса из Apple Health, чтобы сохранить тренировку в вашем аккаунте',
        NSHealthUpdateUsageDescription:
          'Runich использует данные Apple Health для импорта выбранных вами тренировок, маршрутов, шагов и доступных измерений пульса в ваш аккаунт Runich',
      },
      bundleIdentifier: IS_DEV ? 'com.sanich123.runich.dev' : 'com.sanich123.runich',
    },
    android: {
      intentFilters: ANDROID_UNIVERSAL_LINK_FILTERS,
      adaptiveIcon: {
        foregroundImage: './assets/images/adaptive-icon.png',
        backgroundColor: '#292929',
      },
      package: IS_DEV ? 'com.sanich123.runningapp.dev' : 'com.sanich123.runningapp',
      googleServicesFile: './google-services.json',
      permissions: [
        'android.permission.RECEIVE_BOOT_COMPLETED',
        'android.permission.ACTIVITY_RECOGNITION',
        'android.permission.health.READ_EXERCISE',
        'android.permission.health.READ_EXERCISE_ROUTES',
        'android.permission.health.READ_DISTANCE',
        'android.permission.health.READ_STEPS',
        'android.permission.health.READ_HEART_RATE',
        'android.permission.health.READ_ACTIVE_CALORIES_BURNED',
        'ACCESS_BACKGROUND_LOCATION',
        'ACCESS_COARSE_LOCATION',
        'ACCESS_FINE_LOCATION',
      ],
      blockedPermissions: [
        'android.permission.SYSTEM_ALERT_WINDOW',
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.READ_MEDIA_IMAGES',
        'android.permission.READ_MEDIA_VIDEO',
        'android.permission.READ_MEDIA_AUDIO',
        'android.permission.READ_MEDIA_VISUAL_USER_SELECTED',
        'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
      ],
      softwareKeyboardLayoutMode: 'resize',
      usesCleartextTraffic: IS_DEV,
    },
    web: {
      bundler: 'metro',
      favicon: './assets/images/favicon.png',
      output: 'single',
    },
    extra: {
      eas: { projectId: '413aa829-bbae-467c-9201-4688b894f2f7' },
      yandexClientId: process.env.YANDEX_NATIVE_CLIENT_ID,
      vkAndroidClientId: process.env.VK_NATIVE_ANDROID_CLIENT_ID,
      vkIosClientId: process.env.VK_NATIVE_IOS_CLIENT_ID,
    },
    plugins: [
      './custom.plugin',
      './config/native-auth-plugin',
      'react-native-nitro-fetch',
      'react-native-health-connect',
      'react-native-compressor',
      'expo-status-bar',
      'expo-image',
      'expo-sharing',
      'expo-localization',
      'expo-apple-authentication',
      [
        'expo-notifications',
        {
          icon: './assets/images/notification-icon.png',
          color: '#F8F6F2',
          largeIcon: './assets/images/runich-logo.png',
        },
      ],
      ['expo-router', { origin: ROUTER_ORIGIN }],
      'expo-font',
      'expo-video',
      'expo-secure-store',
      '@react-native-vector-icons/material-design-icons',
      [
        'expo-sensors',
        {
          motionPermission:
            'Разрешите приложению Runich доступ к данным движения и шагам для определения активности и подсчёта шагов во время тренировки',
        },
      ],
      '@rnmapbox/maps',
      [
        'expo-secure-store',
        { faceIDPermission: 'Разрешите приложению Runich использовать Face ID для защиты данных приложения' },
      ],
      [
        'expo-build-properties',
        {
          android: {
            minSdkVersion: 26,
            usePrecompiledHeaders: true,
            enableMinifyInReleaseBuilds: true,
            enableShrinkResourcesInReleaseBuilds: true,
            extraProguardRules: [
              '-keep class expo.modules.adapters.react.apploader.** { *; }',
              '-dontwarn com.google.mlkit.vision.barcode.**',
              '-dontwarn com.google.mlkit.vision.codescanner.**',
              '-dontwarn com.google.mlkit.vision.common.**',
              '-keep class com.huawei.hms.** { *; }',
              '-keep class com.huawei.hmf.tasks.** { *; }',
              '-keep public class com.huawei.location.nlp.network.** { *; }',
            ].join('\n'),
          },
          ios: { ccacheEnabled: true },
        },
      ],
      [
        'expo-image-picker',
        {
          photosPermission:
            'Для добавления фото и видео к тренировке разрешите приложению Runich доступ к медиатеке устройства',
          microphonePermission: false,
        },
      ],
      [
        'expo-location',
        {
          isAndroidBackgroundLocationEnabled: true,
          isAndroidForegroundServiceEnabled: true,
          isIosBackgroundLocationEnabled: true,
          locationAlwaysAndWhenInUsePermission:
            'Runich собирает геопозицию в фоне только для записи маршрута активной тренировки, когда экран заблокирован или приложение работает в фоне. Сбор прекращается после остановки тренировки.',
        },
      ],
      [
        'expo-camera',
        {
          cameraPermission: 'Приложению Runich нужен доступ к камере, чтобы делать фотографии для тренировок',
          recordAudioAndroid: false,
          barcodeScannerEnabled: false,
        },
      ],
      [
        'expo-media-library',
        {
          photosPermission: false,
          savePhotosPermission: 'Разрешите приложению Runich сохранять фотографии тренировок в галерею устройства',
          granularPermissions: [],
          isAccessMediaLocationEnabled: false,
        },
      ],
      ['expo-navigation-bar', { enforceContrast: false }],
      [
        'expo-splash-screen',
        {
          backgroundColor: '#1C1C1E',
          image: './assets/images/adaptive-icon.png',
          resizeMode: 'contain',
          imageWidth: 200,
        },
      ],
    ],
    updates: { url: 'https://u.expo.dev/413aa829-bbae-467c-9201-4688b894f2f7' },
  },
};
