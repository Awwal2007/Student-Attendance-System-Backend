/**
 * Calculate distance between two coordinates using Haversine formula
 * Returns distance in meters
 * Uses WGS84 datum (same as GPS/Google Maps)
 */
const haversine = (lat1, lon1, lat2, lon2) => {
  const R = 6371000; // Earth radius in meters

  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.asin(Math.sqrt(a));
  return R * c; // distance in meters
};

module.exports = haversine;
