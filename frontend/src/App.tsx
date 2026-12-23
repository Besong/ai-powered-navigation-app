import {
  useEffect,
  useState,
} from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import SetupPage from "./pages/SetupPage";

import NavigationPage from "./pages/NavigationPage";

import TripHistoryPage from "./pages/TripHistoryPage";


// ======================================================
// Application route management
// ======================================================

function AppContent() {

  const location = useLocation();

  const isNavigationPage =
    location.pathname === "/";

  const [
    hasVisitedNavigation,
    setHasVisitedNavigation,
  ] = useState(isNavigationPage);

  const [
    navigationVersion,
    setNavigationVersion,
  ] = useState(0);


  // Preserve navigation state after the first visit.

  useEffect(() => {

    if (isNavigationPage) {
      setHasVisitedNavigation(true);
    }

  }, [isNavigationPage]);


  // Reset navigation state when authentication changes.

  function handleAccessTokenChanged() {

    setNavigationVersion(
      (previous) => previous + 1
    );

    setHasVisitedNavigation(false);

  }


  return (

    <>

      {/* Persistent navigation page */}

      {(hasVisitedNavigation ||
        isNavigationPage) && (

        <div hidden={!isNavigationPage}>

          <NavigationPage
            key={navigationVersion}
          />

        </div>

      )}


      {/* Application routes */}

      <Routes>

        <Route
          path="/"
          element={null}
        />


        <Route
          path="/trips"
          element={<TripHistoryPage />}
        />


        <Route
          path="/settings"
          element={
            <SetupPage
              onAccessTokenChanged={
                handleAccessTokenChanged
              }
            />
          }
        />


        <Route
          path="*"
          element={
            <Navigate
              to="/"
              replace
            />
          }
        />

      </Routes>

    </>

  );
}


// ======================================================
// Application entry component
// ======================================================

export default function App() {

  return (

    <BrowserRouter>

      <AppContent />

    </BrowserRouter>

  );
}