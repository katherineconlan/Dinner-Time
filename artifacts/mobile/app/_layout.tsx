import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Constants from "expo-constants";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { setBaseUrl } from "@workspace/api-client-react";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { RecipeProvider } from "@/context/RecipeContext";

function resolveApiBaseUrl(): string | null {
  // 1. Prefer the env var baked in at Metro bundle time.
  const envDomain = process.env.EXPO_PUBLIC_DOMAIN;
  if (envDomain && envDomain !== "undefined") {
    const url = `https://${envDomain}`;
    console.log("[API] Base URL from EXPO_PUBLIC_DOMAIN:", url);
    return url;
  }

  // 2. Fallback: derive from the live Metro bundler host provided by Expo at runtime.
  //    In Replit, REPLIT_EXPO_DEV_DOMAIN = <id>.expo.<dc>.replit.dev
  //    and        REPLIT_DEV_DOMAIN       = <id>.<dc>.replit.dev  (no ".expo.")
  //    Constants.expoConfig.hostUri reflects the packager proxy URL in Expo Go.
  const rawHostUri: string = (Constants.expoConfig?.hostUri as string | undefined) ?? "";
  const hostOnly = rawHostUri.split(":")[0];
  if (hostOnly.includes(".expo.")) {
    const apiDomain = hostOnly.replace(".expo.", ".");
    const url = `https://${apiDomain}`;
    console.log("[API] Base URL derived from Constants.expoConfig.hostUri:", url, "(raw:", rawHostUri + ")");
    return url;
  }

  // 3. Web/production: no base URL — use relative paths, which work in browsers.
  console.log("[API] No base URL set — using relative paths (web/production mode). hostUri:", rawHostUri);
  return null;
}

const resolvedBaseUrl = resolveApiBaseUrl();
if (resolvedBaseUrl) {
  setBaseUrl(resolvedBaseUrl);
}

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <RecipeProvider>
            <GestureHandlerRootView>
              <KeyboardProvider>
                <RootLayoutNav />
              </KeyboardProvider>
            </GestureHandlerRootView>
          </RecipeProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
