import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { PTSerif_400Regular } from "@expo-google-fonts/pt-serif/400Regular";
import { PTSerif_700Bold } from "@expo-google-fonts/pt-serif/700Bold";
import { useFonts } from "expo-font";
import { Redirect, Stack, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { AuthProvider, useAuth } from "../auth";
import { colors } from "../theme";
import { applyUpdate } from "../updates";

SplashScreen.preventAutoHideAsync();

function Guarded() {
  const { ready, token } = useAuth();
  const onLogin = useSegments()[0] === "login";
  let redirect = null;
  if (ready && !token && !onLogin) redirect = <Redirect href="/login" />;
  if (ready && token && onLogin) redirect = <Redirect href="/" />;
  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
      {redirect}
    </>
  );
}

export default function Layout() {
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_700Bold,
    PTSerif_400Regular,
    PTSerif_700Bold,
  });
  const ready = loaded || Boolean(error);

  useEffect(() => {
    applyUpdate();
  }, []);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  return (
    <AuthProvider>
      <Guarded />
    </AuthProvider>
  );
}
