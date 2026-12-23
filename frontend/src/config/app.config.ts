export const appConfig = {
  apiBaseUrl:
    import.meta.env.VITE_API_BASE_URL || "/api",

  googleMapsApiKey:
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "",

  googleMapId:
    import.meta.env.VITE_GOOGLE_MAP_ID || "DEMO_MAP_ID",

  apiTimeoutMs: 15000,

  defaultMapCenter: {
    lat: 53.5461,
    lng: -113.4938,
  },

  defaultMapZoom: 13,

  locationUpdateIntervalMs: 5000,
};