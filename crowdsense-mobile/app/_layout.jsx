import "../global.css";

import { Tabs } from "expo-router";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { Activity, Home, Navigation, RefreshCw } from "lucide-react-native";
import { useFonts as useDmSansFonts, DMSans_400Regular, DMSans_600SemiBold, DMSans_700Bold } from "@expo-google-fonts/dm-sans";
import { useFonts as useDmMonoFonts, DMMono_400Regular, DMMono_500Medium } from "@expo-google-fonts/dm-mono";

import { DemoProvider } from "../lib/demoContext";

function TabIcon({ Icon, color }) {
  return <Icon size={22} color={color} />;
}

export default function RootLayout() {
  const [sansLoaded] = useDmSansFonts({ DMSans_400Regular, DMSans_600SemiBold, DMSans_700Bold });
  const [monoLoaded] = useDmMonoFonts({ DMMono_400Regular, DMMono_500Medium });

  useEffect(() => {
    // Fonts gate rendering so splash behavior stays smooth without extra APIs.
  }, [sansLoaded, monoLoaded]);

  if (!sansLoaded || !monoLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <DemoProvider>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarShowLabel: true,
            tabBarLabelStyle: { fontSize: 10, fontWeight: "500" },
            tabBarActiveTintColor: "#4F46E5",
            tabBarInactiveTintColor: "#A1A1AA",
            tabBarStyle: {
              backgroundColor: "#FFFFFF",
              borderTopColor: "#E8E6E1",
              borderTopWidth: 1,
            },
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: "Home",
              tabBarIcon: ({ color }) => <TabIcon Icon={Home} color={color} />,
            }}
          />
          <Tabs.Screen
            name="navigate"
            options={{
              title: "Navigate",
              tabBarIcon: ({ color }) => <TabIcon Icon={Navigation} color={color} />,
            }}
          />
          <Tabs.Screen
            name="sensors"
            options={{
              title: "Sensors",
              tabBarIcon: ({ color }) => <TabIcon Icon={Activity} color={color} />,
            }}
          />
          <Tabs.Screen
            name="sync"
            options={{
              title: "Sync",
              tabBarIcon: ({ color }) => <TabIcon Icon={RefreshCw} color={color} />,
            }}
          />
          <Tabs.Screen name="zones/[id]" options={{ href: null }} />
        </Tabs>
      </DemoProvider>
    </GestureHandlerRootView>
  );
}

