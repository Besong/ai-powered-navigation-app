import polylineCodec from "@googlemaps/polyline-codec";

const { decode } = polylineCodec;

const encodedPolyline = process.argv[2];

if (!encodedPolyline) {
  console.error(
    "Provide an encoded route polyline."
  );

  process.exit(1);
}

const coordinates = decode(
  encodedPolyline,
  5
);

const sampleCount = Math.min(
  coordinates.length,
  20
);

const samples = Array.from(
  { length: sampleCount },
  (_, index) => {
    const coordinateIndex = Math.round(
      index *
      (coordinates.length - 1) /
      Math.max(1, sampleCount - 1)
    );

    const [
      latitude,
      longitude
    ] = coordinates[coordinateIndex];

    return {
      coordinateIndex,
      latitude,
      longitude,
    };
  }
);

console.table(samples);