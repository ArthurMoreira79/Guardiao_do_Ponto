(function (global) {
  "use strict";

  var Guardiao = (global.Guardiao = global.Guardiao || {});

  function toRadians(deg) {
    return (deg * Math.PI) / 180;
  }

  /**
   * Returns approximate distance in meters between two lat/lng pairs.
   */
  function distanceMeters(lat1, lng1, lat2, lng2) {
    var R = 6371000;
    var dLat = toRadians(lat2 - lat1);
    var dLng = toRadians(lng2 - lng1);
    var a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRadians(lat1)) *
        Math.cos(toRadians(lat2)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c);
  }

  /**
   * Finds any existing point within `thresholdMeters` (default 30m per Cartão 02).
   */
  function findNearbyDuplicate(points, lat, lng, thresholdMeters) {
    var limit = thresholdMeters == null ? 30 : thresholdMeters;
    var match = null;
    var minDist = Infinity;

    points.forEach(function (pt) {
      var dist = distanceMeters(lat, lng, pt.lat, pt.lng);
      if (dist <= limit && dist < minDist) {
        minDist = dist;
        match = { point: pt, distanceMeters: dist };
      }
    });

    return match;
  }

  function neighborhoodAnchor(neighborhood) {
    var anchors = {
      Coroadinho: { lat: -2.5566, lng: -44.2722, mapX: 46, mapY: 45 },
      "Vila Embratel": { lat: -2.561, lng: -44.2788, mapX: 25, mapY: 72 },
      Anil: { lat: -2.559, lng: -44.265, mapX: 76, mapY: 66 },
      "São Cristóvão": { lat: -2.5535, lng: -44.2665, mapX: 74, mapY: 26 }
    };
    return anchors[neighborhood] || anchors.Coroadinho;
  }

  Guardiao.geo = {
    distanceMeters: distanceMeters,
    findNearbyDuplicate: findNearbyDuplicate,
    neighborhoodAnchor: neighborhoodAnchor
  };
})(window);
