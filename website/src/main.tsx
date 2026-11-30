import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "@app";
import "@base";
import "@theme";

createRoot(document.getElementById("root")!).render(<App />);
