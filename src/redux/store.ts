import { configureStore } from "@reduxjs/toolkit";
import layout from "./slices/layoutSlice";
import auth from "./slices/authSlice";

export const store = configureStore({ reducer: { layout, auth } });

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
