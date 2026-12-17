import { Provider } from "react-redux";
import { QueryClientProvider } from "@tanstack/react-query";
import { PrimeReactProvider } from "primereact/api";
import { BrowserRouter } from "react-router-dom";
import { store } from "@/redux/store";
import { queryClient } from "@/core/api/queryClient";
import { base_path } from "@/environment";
import ThemeSync from "@/layout/ThemeSync";
import ToastHost from "@/components/prime/ToastHost";
import { ConfirmBoxHost } from "@/components/prime/ConfirmBox";
import TooltipHost from "@/components/prime/Tooltip";
import AllRoutes from "@/routes/router";
import DynamicTitle from "@/routes/dynamicTitle";

export default function App() {
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <PrimeReactProvider value={{ unstyled: true, autoZIndex: false }}>
          <BrowserRouter basename={base_path || undefined}>
            <ThemeSync />
            <DynamicTitle />
            <AllRoutes />
          </BrowserRouter>
          <ToastHost />
          <ConfirmBoxHost />
          <TooltipHost />
        </PrimeReactProvider>
      </QueryClientProvider>
    </Provider>
  );
}
