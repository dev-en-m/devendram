import { Figtree_400Regular, Figtree_600SemiBold, useFonts } from "@expo-google-fonts/figtree";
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
  const [loaded, error] = useFonts({ Figtree_400Regular, Figtree_600SemiBold });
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
