import type { NavigationAction } from "../../hooks/useNavigationSession";

interface NavigationSessionPanelProps {
  session: {
    id: string;
    status: string;
    remainingDistanceMeters?: number | null;
    remainingDurationSeconds?: number | null;
    routeProgress?: number | null;
    currentWaypointSequence?: number | null;
    recalculationCount?: number | null;
    offRoute?: boolean;
  };

  action: NavigationAction;
  error: string | null;

  onPause: () => void | Promise<unknown>;
  onResume: () => void | Promise<unknown>;
  onCancel: () => void | Promise<unknown>;
  onRefresh: () => void | Promise<unknown>;
}

export function NavigationSessionPanel({
  session,
  action,
  error,
  onPause,
  onResume,
  onCancel,
  onRefresh,
}: NavigationSessionPanelProps) {
  const isLoading = action !== "IDLE";

  const isActive = session.status === "ACTIVE";
  const isPaused = session.status === "PAUSED";

  const canCancel = isActive || isPaused;

  const progress = Math.min(
    100,
    Math.max(0, (session.routeProgress ?? 0) * 100)
  );

  const statusStyles: Record<string, string> = {
    ACTIVE: "bg-green-100 text-green-700",
    PAUSED: "bg-amber-100 text-amber-700",
    CANCELLED: "bg-red-100 text-red-700",
    COMPLETED: "bg-blue-100 text-blue-700",
  };

  return (
    <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">

      {/* Session header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">
          Navigation Session
        </h2>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            statusStyles[session.status] ??
            "bg-gray-100 text-gray-700"
          }`}
        >
          {session.status}
        </span>
      </div>

      {/* Navigation metrics */}
      <div className="grid grid-cols-2 gap-3">
        <Metric
          label="Remaining distance"
          value={formatDistance(
            session.remainingDistanceMeters
          )}
        />

        <Metric
          label="Remaining duration"
          value={formatDuration(
            session.remainingDurationSeconds
          )}
        />

        <Metric
          label="Current waypoint"
          value={String(
            session.currentWaypointSequence ?? "—"
          )}
        />

        <Metric
          label="Recalculations"
          value={String(
            session.recalculationCount ?? 0
          )}
        />
      </div>

      {/* Route progress */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">
            Route progress
          </span>

          <span className="font-medium">
            {progress.toFixed(1)}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Route progress"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 overflow-hidden rounded-full bg-gray-200"
        >
          <div
            className="h-full rounded-full bg-blue-600 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Off-route warning */}
      {session.offRoute && (
        <div
          role="alert"
          className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800"
        >
          You are currently off the planned route.
        </div>
      )}

      {/* API error */}
      {error && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Navigation controls */}
      <div className="grid grid-cols-2 gap-2">
        {isActive && (
          <button
            type="button"
            disabled={isLoading}
            onClick={() => void onPause()}
            className="rounded-lg bg-amber-500 px-4 py-2 font-medium text-white hover:bg-amber-600 disabled:opacity-50"
          >
            {action === "PAUSING"
              ? "Pausing..."
              : "Pause"}
          </button>
        )}

        {isPaused && (
          <button
            type="button"
            disabled={isLoading}
            onClick={() => void onResume()}
            className="rounded-lg bg-green-600 px-4 py-2 font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            {action === "RESUMING"
              ? "Resuming..."
              : "Resume"}
          </button>
        )}

        {canCancel && (
          <button
            type="button"
            disabled={isLoading}
            onClick={() => {
              const confirmed = window.confirm(
                "Are you sure you want to cancel navigation?"
              );

              if (confirmed) {
                void onCancel();
              }
            }}
            className="rounded-lg bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {action === "CANCELLING"
              ? "Cancelling..."
              : "Cancel"}
          </button>
        )}
      </div>

      {/* Refresh session */}
      <button
        type="button"
        disabled={isLoading}
        onClick={() => void onRefresh()}
        className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
      >
        {action === "FETCHING"
          ? "Refreshing..."
          : "Refresh session"}
      </button>
    </section>
  );
}

function Metric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg bg-gray-50 p-3">
      <p className="text-xs text-gray-500">
        {label}
      </p>

      <p className="mt-1 text-lg font-semibold text-gray-900">
        {value}
      </p>
    </div>
  );
}

function formatDistance(
  meters?: number | null
): string {
  if (meters == null) return "—";

  return meters >= 1000
    ? `${(meters / 1000).toFixed(2)} km`
    : `${Math.round(meters)} m`;
}

function formatDuration(
  seconds?: number | null
): string {
  if (seconds == null) return "—";

  const minutes = Math.ceil(seconds / 60);
  const hours = Math.floor(minutes / 60);

  return hours > 0
    ? `${hours}h ${minutes % 60}m`
    : `${minutes} min`;
}