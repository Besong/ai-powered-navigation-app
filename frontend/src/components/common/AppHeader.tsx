import {
  Navigation,
} from "lucide-react";

import {
  Link,
} from "react-router-dom";

import AppNavigation from "./AppNavigation";


// ======================================================
// Application header
// ======================================================

export default function AppHeader() {

  return (

    <header
      className="
        h-16 shrink-0
        bg-slate-950 text-white
        flex items-center
        justify-between gap-2
        px-3 sm:px-4 md:px-6
      "
    >

      {/* Application branding */}

      <Link
        to="/"
        className="
          flex min-w-0
          items-center gap-2 sm:gap-3
        "
      >

        <div
          className="
            shrink-0 rounded-xl
            bg-blue-600 p-2 sm:p-2.5
          "
        >
          <Navigation size={22} />
        </div>


        <div className="min-w-0">

          <h1
            className="
              truncate text-base
              font-bold sm:text-lg
            "
          >
            AI Navigation
          </h1>

          <p
            className="
              hidden text-xs
              text-slate-400 sm:block
            "
          >
            Intelligent journey planning
          </p>

        </div>

      </Link>


      {/* Application navigation */}

      <AppNavigation />

    </header>

  );
}