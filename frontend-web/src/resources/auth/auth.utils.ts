import { useAuthStore } from "./auth.hooks";

/* ---- Clear All Storage And State ---- */
export const clearAllStorageAndState = async (): Promise<void> => {
  const { clearAuth } = useAuthStore.getState();
  await clearAuth();
};
