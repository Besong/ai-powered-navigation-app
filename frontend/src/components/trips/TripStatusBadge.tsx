import type {
  TripStatus,
  NavigationSessionStatus,
} from "../../types/trip-history.types";

interface TripStatusBadgeProps {
  status: TripStatus;
  sessionStatus?: NavigationSessionStatus | null;
}

type DisplayStatus = TripStatus | "PAUSED";

const statusStyles: Record<DisplayStatus, string> = {
  PLANNED:
    "bg-blue-100 text-blue-700",

  ACTIVE:
    "bg-green-100 text-green-700",

  PAUSED:
    "bg-amber-100 text-amber-700",

  COMPLETED:
    "bg-emerald-100 text-emerald-700",

  CANCELLED:
    "bg-gray-100 text-gray-600",
};

export function TripStatusBadge({
  status,
  sessionStatus,
}: TripStatusBadgeProps) {

  const displayStatus: DisplayStatus =
    status === "ACTIVE" &&
    sessionStatus === "PAUSED"
      ? "PAUSED"
      : status;

  return (
    <span
      className={`
        inline-flex items-center
        rounded-full px-3 py-1
        text-xs font-semibold
        ${statusStyles[displayStatus]}
      `}
    >
      {displayStatus}
    </span>
  );
}