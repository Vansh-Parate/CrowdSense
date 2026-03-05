import Constants from "expo-constants";

function guessLanIpFromExpo() {
  const hostUri = Constants.expoConfig?.hostUri ?? Constants.expoConfig?.debuggerHost ?? null;
  if (!hostUri || typeof hostUri !== "string") return null;
  const host = hostUri.split(":")[0];
  if (!host || host === "localhost") return null;
  return host;
}

export function getBackendBaseUrl() {
  const env = process.env.EXPO_PUBLIC_BACKEND_URL;
  if (env) return env.replace(/\/+$/, "");
  const ip = guessLanIpFromExpo();
  if (ip) return `http://${ip}:8000`;
  return "http://localhost:8000";
}

