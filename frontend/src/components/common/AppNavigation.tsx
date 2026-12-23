import { NavLink } from "react-router-dom";

import {
  Navigation,
  History,
  Settings,
} from "lucide-react";


// ======================================================
// Application navigation links
// ======================================================

const navigationItems = [
  {
    path: "/",
    label: "Navigation",
    icon: Navigation,
    end: true,
  },
  {
    path: "/trips",
    label: "Trip History",
    icon: History,
    end: false,
  },
  {
    path: "/settings",
    label: "Settings",
    icon: Settings,
    end: false,
  },
];


// ======================================================
// Application navigation component
// ======================================================

export default function AppNavigation() {

  return (
    <nav
      aria-label="Main navigation"
      className="
        flex shrink-0
        items-center gap-1 sm:gap-2
      "
    >

      {navigationItems.map((item) => {

        const Icon = item.icon;

        return (

          <NavLink
            key={item.path}
            to={item.path}
            end={item.end}
            title={item.label}
            aria-label={item.label}

            className={({ isActive }) => `

              inline-flex items-center
              justify-center gap-2
              rounded-lg px-2.5 py-2
              text-sm font-medium
              transition-colors
              sm:px-3

              ${
                isActive
                  ? "bg-blue-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }

            `}
          >

            <Icon
              size={18}
              aria-hidden="true"
            />

            <span className="hidden sm:inline">
              {item.label}
            </span>

          </NavLink>

        );

      })}

    </nav>
  );
}