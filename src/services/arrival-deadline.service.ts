export interface ArrivalDeadlineAssessment {
  feasible: boolean;
  departureTime: string;
  estimatedArrivalTime: string;
  arrivalDeadline: string;
  bufferSeconds: number;
}

export function assessArrivalDeadline(
  departureTime: Date,
  estimatedTotalDurationSeconds: number,
  arrivalDeadline: string
): ArrivalDeadlineAssessment {

  const deadline = new Date(arrivalDeadline);

  if (
    !Number.isFinite(departureTime.getTime()) ||
    !Number.isFinite(deadline.getTime())
  ) {
    throw new Error("Invalid departure time or arrival deadline.");
  }

  if (
    !Number.isFinite(estimatedTotalDurationSeconds) ||
    estimatedTotalDurationSeconds < 0
  ) {
    throw new Error("Invalid estimated journey duration.");
  }

  const estimatedArrivalTime = new Date(
    departureTime.getTime() +
    estimatedTotalDurationSeconds * 1000
  );

  const bufferSeconds = Math.floor(
    (
      deadline.getTime() -
      estimatedArrivalTime.getTime()
    ) / 1000
  );

  return {
    feasible: bufferSeconds >= 0,
    departureTime: departureTime.toISOString(),
    estimatedArrivalTime: estimatedArrivalTime.toISOString(),
    arrivalDeadline: deadline.toISOString(),
    bufferSeconds,
  };
}