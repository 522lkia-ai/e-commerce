export const apiConfig = {
  baseURL: (import.meta.env.VITE_API_URL as string | undefined) ?? "",
  useMock: (import.meta.env.VITE_USE_MOCK as string | undefined) !== "false",
};
