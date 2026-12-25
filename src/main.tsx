import React from "react";
import ReactDOM from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import "@fontsource-variable/nunito";
import "@fontsource/courier-prime/400.css";
import "@fontsource/courier-prime/700.css";
import "./gestes.css";
import "./styles.css";
import App from "./App";

registerSW({ immediate: true });

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
