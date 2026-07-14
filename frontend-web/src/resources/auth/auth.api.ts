import { apiClient } from "@/config/apiClient";
import { endpoints } from "@/constants/endpoints";
import type { ApiResponseEnvelope } from "@/types/resource";
import type {
  AuthLoginInput,
  AuthLoginResponse,
  AuthRegisterInput,
  AuthRegisterResponse,
  CheckUsernameResponse,
  OAuthFinalizeInput,
  OAuthFinalizeResponse,
  OAuthInitiateResponse,
  ForgotPasswordInput,
  VerifyOTPInput,
  User,
} from "./auth.types";

function parseUserPayload(responseData: unknown): User {
  if (!responseData || typeof responseData !== "object") {
    throw new Error("Invalid auth response");
  }
  const d = responseData as Record<string, unknown>;
  if (!("user" in d) || !d.user) {
    throw new Error("Invalid auth response");
  }
  return d.user as User;
}

/* ---- Forgot Password ---- */
export const forgotPassword = async (input: ForgotPasswordInput): Promise<void> => {
  await apiClient.post(endpoints.auth.passwordResetRequest, input);
};

/* ---- Verify OTP & Reset Password ---- */
export const verifyOTP = async (input: VerifyOTPInput): Promise<void> => {
  await apiClient.post(endpoints.auth.passwordResetConfirm, input);
};

/* ---- Check Username ---- */
export const checkUsername = async (username: string): Promise<CheckUsernameResponse> => {
  const response = await apiClient.get<ApiResponseEnvelope<CheckUsernameResponse>>(
    endpoints.users.getUsernameAvailability,
    { params: { username } }
  );
  return response.data;
};

/* ---- Login ---- */
export const loginUser = async (input: AuthLoginInput): Promise<AuthLoginResponse> => {
  const envelope = await apiClient.post<ApiResponseEnvelope<unknown>>(endpoints.auth.login, input);
  return { user: parseUserPayload(envelope.data) };
};

/* ---- Logout ---- */
export const logoutUser = async (): Promise<void> => {
  await apiClient.post(endpoints.auth.logout, {});
};

/* ---- OAuth ---- */
export const initiateOAuth = async (provider: string): Promise<OAuthInitiateResponse> => {
  const response = await apiClient.get<ApiResponseEnvelope<OAuthInitiateResponse>>(endpoints.oauth.initiate(provider));
  return response.data;
};

export const finalizeOAuth = async (input: OAuthFinalizeInput): Promise<OAuthFinalizeResponse> => {
  const envelope = await apiClient.post<ApiResponseEnvelope<unknown>>(endpoints.oauth.finalize, input);
  return { user: parseUserPayload(envelope.data) };
};

/* ---- Register ---- */
export const registerUser = async (input: AuthRegisterInput): Promise<AuthRegisterResponse> => {
  const envelope = await apiClient.post<ApiResponseEnvelope<unknown>>(endpoints.auth.register, input);
  return { user: parseUserPayload(envelope.data) };
};

/* ---- Register Device Token (optional; uses cookie session) ---- */
export const registerDeviceToken = async (payload: {
  deviceToken: string;
  deviceType: string;
  deviceId: string;
  appVersion: string;
}): Promise<ApiResponseEnvelope<unknown>> => {
  const response = await apiClient.post<ApiResponseEnvelope<unknown>>(endpoints.users.deviceTokens, payload);
  return response.data as ApiResponseEnvelope<unknown>;
};
