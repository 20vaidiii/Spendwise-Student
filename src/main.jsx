import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./index.css";
import App from "./App.jsx";

import { AuthProvider } from "./context/AuthContext.jsx";
import { ExpenseProvider } from "./context/ExpenseContext.jsx";
import { AdminAuthProvider } from "./admin/context/AdminAuthContext.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthProvider>
      <AdminAuthProvider>
        <ExpenseProvider>
          <App />
        </ExpenseProvider>
      </AdminAuthProvider>
    </AuthProvider>
  </StrictMode>
);