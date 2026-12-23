import { useEffect, useState } from "react";

export function usePlanExpiration(
  expiresAt: string | null
) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!expiresAt) {
      return;
    }

    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, [expiresAt]);

  const expirationTime = expiresAt
    ? Date.parse(expiresAt)
    : NaN;

  const remainingSeconds = Number.isFinite(expirationTime)
    ? Math.max(
        0,
        Math.ceil((expirationTime - now) / 1000)
      )
    : 0;

  const isExpired =
    !Number.isFinite(expirationTime) ||
    remainingSeconds === 0;

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;

  const formattedRemainingTime =
    `${String(minutes).padStart(2, "0")}:` +
    `${String(seconds).padStart(2, "0")}`;

  return {
    remainingSeconds,
    formattedRemainingTime,
    isExpired,
  };
}