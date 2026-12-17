/** Demo account for mock mode (VITE_USE_MOCK). Nothing is sent anywhere. */
export const DEMO = {
  email: "admin@dreamspos.com",
  password: "Admin@123",
  code: "123456",
  user: { name: "Admin", email: "admin@dreamspos.com", role: "Store Manager" },
} as const;
