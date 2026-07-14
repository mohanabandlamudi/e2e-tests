import axios from "axios";
import { BASE_URL, REFRESH_ENDPOINT } from "./apiClient.constants";
import { navigationService } from "@/services/navigationService";
import { clearAllStorageAndState } from "@/resources/auth/auth.utils";

/* ---------- Axios Instance ---------- */
export const axiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
  withCredentials: true,
});

/* ---------- Refresh (httpOnly cookies; no Authorization header) ---------- */
let isRefreshing = false;
let queue: {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}[] = [];

const processQueue = (error: unknown, token: string | null) => {
  queue.forEach((p) => {
    if (error) {
      p.reject(error);
    } else {
      p.resolve(token ?? "");
    }
  });
  queue = [];
};

/** Refresh session; new tokens are applied via Set-Cookie only. Returns "" so the retry omits Bearer. */
export const refreshAccessToken = async (): Promise<string> => {
  if (isRefreshing) {
    return new Promise((resolve, reject) => {
      queue.push({ resolve, reject });
    });
  }

  isRefreshing = true;

  try {
    await axiosInstance.post(REFRESH_ENDPOINT, {});
    processQueue(null, "");
    return "";
  } catch (error) {
    processQueue(error, null);

    await clearAllStorageAndState();

    if (navigationService.isReady()) {
      navigationService.resetToAuth();
    }

    throw error;
  } finally {
    isRefreshing = false;
  }
};
