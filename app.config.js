export default {
  expo: {
    name: process.env.APP_ENV === 'production' ? 'Hercule' : 'Hercule (DEV)',
    slug: "fitnessChronicle",
    version: "1.1.1",
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    scheme: "fitnesschronicle",
    userInterfaceStyle: "automatic",
    ios: {
      supportsTablet: true,
      bundleIdentifier: process.env.APP_ENV === 'production' ? "com.siar.konyar.fitnessChronicle" : "com.siar.konyar.fitnessChronicle-dev",
      usesAppleSignIn: true,
      appleTeamId: "TAMQ259Y2Y",
      googleServicesFile: "./GoogleService-Info.plist",
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
        // Analytics starts OFF and is switched on by useAnalyticsConsent only
        // after the user's stored choice has been read. Without this, Firebase
        // collects from launch and an opted-out user is sampled every cold
        // start before anyone has checked whether they agreed.
        //
        // These live here rather than in firebase.json because the react-native
        // block in firebase.json is only wired up on Android (see
        // node_modules/@react-native-firebase/analytics/android/build.gradle:84,101).
        // Nothing on the iOS side reads it, so the same two settings have to be
        // written twice, once per platform.
        //
        // ..._ENABLED, never ..._DEACTIVATED: deactivated is permanent for the
        // build and cannot be turned back on at runtime, which would make the
        // consent toggle do nothing.
        FIREBASE_ANALYTICS_COLLECTION_ENABLED: false,
        // Firebase's own screen tracking reports the native view controller —
        // one container hosting every route in a React Native app. Left on, it
        // would both double-count and file most traffic under a single
        // meaningless name. useScreenTracking sends the real route instead.
        FirebaseAutomaticScreenReportingEnabled: false
      },
      entitlements: {
        "com.apple.developer.applesignin": ["Default"]
      }
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/images/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      package: process.env.APP_ENV === 'production' ? "com.siar.konyar.fitnessChronicle" : "com.siar.konyar.fitnessChronicle_dev",
      googleServicesFile: "./google-services.json",
      // expo-screen-capture asks for this on Android 13 only. Google Play
      // restricts it to photo apps, so lib/screenshots.ts listens only on
      // Android 14 and newer, where no permission prompt is needed.
      blockedPermissions: ["android.permission.READ_MEDIA_IMAGES"]
    },
    web: {
      bundler: "metro",
      output: "static",
      favicon: "./assets/images/favicon.png"
    },
    plugins: [
      "expo-router",
      "@react-native-firebase/app",
      "@react-native-firebase/auth",
      "@react-native-firebase/app-check",
      "@react-native-firebase/crashlytics",
      // Firebase 13 ships only through Swift Package Manager. Google Sign-In
      // must come from there too, so both share one copy of Google's libraries.
      [
        "@react-native-google-signin/google-signin",
        { iosDependencyManager: "spm" }
      ],
      "./plugins/ios/withFmtFix",
      "./plugins/ios/withFunctionsEmulatorTokens",
      [
        "expo-splash-screen",
        {
          image: "./assets/images/splash-icon.png",
          imageWidth: 200,
          resizeMode: "contain",
          backgroundColor: "#FFFFFF"
        }
      ],
      [
        "expo-build-properties",
        {
          ios: {
            // Required by React Native Firebase 27 (SPM Firebase).
            useFrameworks: "dynamic",
            buildReactNativeFromSource: true
          },
          android: {
            // React Native Firebase 27 needs Kotlin 2.4 or newer; Expo 58
            // defaults to 2.2. Expo publishes its compiler plugins per Kotlin
            // version, so check that they exist before changing this.
            kotlinVersion: "2.4.20"
          }
        }
      ],
      "expo-web-browser",
      // Before expo-widgets, because it changes a file that expo-widgets writes.
      "./plugins/android/withWidgetRefresh",
      "./plugins/android/withWidgetSize",
      "./plugins/android/withWidgetGlass",
      [
        "expo-widgets",
        {
          enableAndroid: true,
          widgets: [
            {
              name: "TrainingWidget",
              displayName: "Training days",
              description: "The days you trained in the last weeks.",
              ios: {
                supportedFamilies: ["systemSmall", "systemMedium"],
                // The grid needs the full height of the smallest iPhones.
                contentMarginsDisabled: true,
                initialLayout: "./widgets/TrainingWidgetIos.tsx"
              },
              android: {
                minWidth: 300,
                minHeight: 145,
                targetCellWidth: 4,
                targetCellHeight: 2,
                initialLayout: "./widgets/TrainingWidgetAndroid.tsx"
              }
            },
            {
              // On an iPhone this is a size of the widget above.
              name: "TrainingWidgetSmall",
              displayName: "Training days (small)",
              description: "The days you trained in the last few weeks.",
              ios: null,
              android: {
                minWidth: 110,
                minHeight: 110,
                targetCellWidth: 2,
                targetCellHeight: 2,
                initialLayout: "./widgets/TrainingWidgetSmallAndroid.tsx"
              }
            },
            {
              name: "MonthWidget",
              displayName: "Training month",
              description: "The days you trained this month.",
              ios: {
                supportedFamilies: ["systemLarge"],
                contentMarginsDisabled: true,
                initialLayout: "./widgets/MonthWidgetIos.tsx"
              },
              android: {
                minWidth: 250,
                minHeight: 250,
                targetCellWidth: 4,
                targetCellHeight: 4,
                initialLayout: "./widgets/MonthWidgetAndroid.tsx"
              }
            },
            {
              name: "ProgramWidget",
              displayName: "Today's workout",
              description: "Today's workout of your program and the next two days.",
              ios: {
                supportedFamilies: ["systemLarge"],
                contentMarginsDisabled: true,
                initialLayout: "./widgets/ProgramWidgetIos.tsx"
              },
              android: {
                minWidth: 250,
                minHeight: 250,
                targetCellWidth: 4,
                targetCellHeight: 4,
                initialLayout: "./widgets/ProgramWidgetAndroid.tsx"
              }
            }
          ]
        }
      ]
    ],
    experiments: {
      typedRoutes: true
    },
    extra: {
      router: {},
      posthogProjectToken: process.env.POSTHOG_PROJECT_TOKEN,
      posthogHost: process.env.POSTHOG_HOST,
      eas: {
        projectId: "19563d98-f43e-43ca-b916-7575e85af71a"
      }
    }
  }
};