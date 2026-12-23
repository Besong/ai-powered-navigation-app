import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import SetupPage from "./pages/SetupPage";

import NavigationPage from
  "./pages/NavigationPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route
          path="/"
          element={<NavigationPage />}
        />

        <Route
          path="/settings"
          element={<SetupPage />}
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}
