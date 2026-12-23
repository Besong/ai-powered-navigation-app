import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import SetupPage from "./pages/SetupPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<SetupPage />} />
      </Routes>
    </BrowserRouter>
  );
}
