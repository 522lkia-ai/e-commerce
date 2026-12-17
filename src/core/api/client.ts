import axios from "axios";
import { base_path } from "@/environment";
import { apiConfig } from "./config";
import { clearSession, loadSession } from "@/core/auth/authStorage";

export const apiClient = axios.create({ baseURL: apiConfig.baseURL });

apiClient.interceptors.request.use((config) => {
  const token = loadSession()?.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      clearSession();
      if (!window.location.pathname.endsWith("/login")) window.location.assign(`${base_path}/login`);
    }
    return Promise.reject(error);
  },
);
