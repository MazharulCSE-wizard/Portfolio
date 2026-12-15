import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import Editor from "./Editor.jsx";
import "./styles.css";

function Router() {
  const path = window.location.pathname;
  if (path === "/editor") {
    return <Editor />;
  }
  return <App />;
}

createRoot(document.getElementById("root")).render(<StrictMode><Router /></StrictMode>);
