import React, { useEffect, useRef, useState } from 'react';
import { LogBox, Platform, View, ActivityIndicator, Animated, Easing } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts, Anton_400Regular } from '@expo-google-fonts/anton';
import {
  Archivo_400Regular,
  Archivo_500Medium,
  Archivo_600SemiBold,
  Archivo_700Bold,
  Archivo_800ExtraBold,
} from '@expo-google-fonts/archivo';
import { AppProvider } from './src/store/AppContext';
import { MainNavigation } from './src/navigation/MainNavigation';
import { ErrorBoundary } from './src/components/common/ErrorBoundary';
import { AltCrewLoadingOverlay, AltCrewLogoCollageWindow } from './src/components/common/AltCrewLoadingOverlay';

// Web Desktop Style Reset (Ensures dark inputs, transparent autofill, no white boxes)
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const existing = document.getElementById('altcrew-web-desktop-styles');
  if (!existing) {
    const style = document.createElement('style');
    style.id = 'altcrew-web-desktop-styles';
    style.textContent = `
      * {
        box-sizing: border-box;
      }
      *:focus, *:focus-visible {
        outline: none !important;
        box-shadow: none !important;
      }
      body, html {
        background-color: #08090C !important;
        margin: 0;
        padding: 0;
        overflow-x: hidden;
      }
      input, textarea, select {
        background-color: transparent !important;
        color: inherit !important;
        outline: none !important;
        border: none !important;
        box-shadow: none !important;
      }
      input:-webkit-autofill,
      input:-webkit-autofill:hover, 
      input:-webkit-autofill:focus {
        -webkit-text-fill-color: #08090C !important;
        -webkit-box-shadow: 0 0 0px 1000px transparent inset !important;
        transition: background-color 5000s ease-in-out 0s;
      }
    `;
    document.head.appendChild(style);
  }
}

// Ignore transient office Wi-Fi reconnect and benign warnings
LogBox.ignoreLogs([
  'Cannot connect to Expo CLI',
  'SafeAreaView has been deprecated',
  'source.uri should not be an empty string',
  'Backend profile update fallback',
  'Backend currently offline',
  'ApiError: Backend currently offline',
  'Backend pre-booking waiver dispatch fallback',
  'Backend requestOtp unavailable',
  'Backend verifyOtp unavailable',
  'Backend ticket reservation unavailable',
  'Backend logout',
  'Backend deleteAccount',
  'Request to /api/v1/',
  'timed out after',
]);

// Production Global JS Exception Handler
if (typeof globalThis !== 'undefined' && (globalThis as any).ErrorUtils) {
  const originalHandler = (globalThis as any).ErrorUtils.getGlobalHandler();
  (globalThis as any).ErrorUtils.setGlobalHandler((error: any, isFatal?: boolean) => {
    console.error('[GLOBAL_EXCEPTION_TRAP]', isFatal ? '[FATAL]' : '[NON-FATAL]', error);
    if (originalHandler) {
      originalHandler(error, isFatal);
    }
  });
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Anton_400Regular,
    Archivo_400Regular,
    Archivo_500Medium,
    Archivo_600SemiBold,
    Archivo_700Bold,
    Archivo_800ExtraBold,
  });

  const [showSplash, setShowSplash] = useState(true);
  const splashScale = useRef(new Animated.Value(0.92)).current;
  const splashOpacity = useRef(new Animated.Value(1)).current;
  const splashBarX = useRef(new Animated.Value(-80)).current;

  useEffect(() => {
    if (!fontsLoaded) return;
    const barLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(splashBarX, {
          toValue: 180,
          duration: 920,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(splashBarX, {
          toValue: -80,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    barLoop.start();

    const anim = Animated.sequence([
      Animated.timing(splashScale, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.delay(850),
      Animated.parallel([
        Animated.timing(splashScale, {
          toValue: 1.55,
          duration: 460,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(splashOpacity, {
          toValue: 0,
          duration: 440,
          useNativeDriver: true,
        }),
      ]),
    ]);
    anim.start(() => {
      barLoop.stop();
      setShowSplash(false);
    });
    return () => {
      barLoop.stop();
      anim.stop();
    };
  }, [fontsLoaded, splashBarX, splashScale, splashOpacity]);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0A0A0B', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#FFFFFF" />
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <AppProvider>
          <StatusBar style="light" />
          <View style={{ flex: 1, backgroundColor: '#0A0A0B' }}>
            <MainNavigation />
            {showSplash && (
              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: '#0A0A0B',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: splashOpacity,
                  zIndex: 999,
                }}
              >
                <Animated.View style={{ alignItems: 'center', transform: [{ scale: splashScale }] }}>
                  <AltCrewLogoCollageWindow size={148} maskColor="#0A0A0B" />
                  <View
                    style={{
                      width: 176,
                      height: 3,
                      borderRadius: 2,
                      backgroundColor: 'rgba(243,244,242,0.16)',
                      overflow: 'hidden',
                      marginTop: 26,
                    }}
                  >
                    <Animated.View
                      style={{
                        width: 76,
                        height: 3,
                        borderRadius: 2,
                        backgroundColor: '#F3F4F2',
                        transform: [{ translateX: splashBarX }],
                      }}
                    />
                  </View>
                </Animated.View>
              </Animated.View>
            )}
          </View>
        </AppProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
