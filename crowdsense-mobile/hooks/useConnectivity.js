import NetInfo from "@react-native-community/netinfo";
import { useEffect, useState } from "react";

export function useConnectivity() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const sub = NetInfo.addEventListener((state) => {
      setIsOnline(!!state.isConnected);
    });
    NetInfo.fetch().then((s) => setIsOnline(!!s.isConnected)).catch(() => {});
    return () => sub();
  }, []);

  return { isOnline };
}

