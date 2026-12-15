import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import ApiGuide from "@/ApiGuide";
import "@/index.css";

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <ApiGuide />
    </StrictMode>,
  );
