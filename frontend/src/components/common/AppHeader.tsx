import {
  Navigation,
  History,
  Settings,
} from "lucide-react";

import { Link } from "react-router-dom";

export default function AppHeader() {
  return (
    <header className="h-16 shrink-0 bg-slate-950
                       text-white flex items-center
                       justify-between px-4 md:px-6">

      <Link
        to="/"
        className="flex items-center gap-3"
      >
        <div className="rounded-xl bg-blue-600 p-2.5">
          <Navigation size={22} />
        </div>

        <div>
          <h1 className="text-lg font-bold">
            AI Navigation
          </h1>

          <p className="hidden sm:block text-xs
                        text-slate-400">
            Intelligent journey planning
          </p>
        </div>
      </Link>

      <nav className="flex items-center gap-3">

        <button
          disabled
          title="Trip history — coming in Milestone 8.6"
          className="flex items-center gap-2
                     text-sm text-slate-500"
        >
          <History size={18} />

          <span className="hidden sm:inline">
            Trip history
          </span>
        </button>

        <Link
          to="/settings"
          className="flex items-center gap-2
                     rounded-lg bg-slate-800
                     px-3 py-2 text-sm
                     hover:bg-slate-700"
        >
          <Settings size={18} />

          <span className="hidden sm:inline">
            Settings
          </span>
        </Link>

      </nav>
    </header>
  );
}