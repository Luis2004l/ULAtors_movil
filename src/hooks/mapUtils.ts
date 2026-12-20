import type { Site } from '@/api/sites';
import type { Region } from 'react-native-maps';

const SOUTH_AMERICA_BOUNDS = {
  north: 15,
  south: -60,
  west: -90,
  east: -25,
};
const SITE_BOUNDS_PADDING_RATIO = 2.0;
const MIN_SITE_BOUNDS_PADDING = 1.0;

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

// Calcula los límites del mapa que contienen todos los centros, acotados a Sudamérica.
export function getSiteMapBounds(sites: Site[]): MapBounds | null {
  if (!sites.length) return null;

  const coordinates = sites.reduce(
    (bounds, site) => ({
      north: Math.max(bounds.north, site.latitude),
      south: Math.min(bounds.south, site.latitude),
      east: Math.max(bounds.east, site.longitude),
      west: Math.min(bounds.west, site.longitude),
    }),
    {
      north: -Infinity,
      south: Infinity,
      east: -Infinity,
      west: Infinity,
    },
  );
  const latitudePadding = Math.max(
    (coordinates.north - coordinates.south) * SITE_BOUNDS_PADDING_RATIO,
    MIN_SITE_BOUNDS_PADDING,
  );
  const longitudePadding = Math.max(
    (coordinates.east - coordinates.west) * SITE_BOUNDS_PADDING_RATIO,
    MIN_SITE_BOUNDS_PADDING,
  );

  const bounds = {
    north: Math.min(SOUTH_AMERICA_BOUNDS.north, coordinates.north + latitudePadding),
    south: Math.max(SOUTH_AMERICA_BOUNDS.south, coordinates.south - latitudePadding),
    east: Math.min(SOUTH_AMERICA_BOUNDS.east, coordinates.east + longitudePadding),
    west: Math.max(SOUTH_AMERICA_BOUNDS.west, coordinates.west - longitudePadding),
  };

  return bounds.north > bounds.south && bounds.east > bounds.west
    ? bounds
    : SOUTH_AMERICA_BOUNDS;
}

// Traduce los límites del mapa a una Region de react-native-maps.
export function getBoundsRegion(bounds: MapBounds): Region {
  return {
    latitude: (bounds.north + bounds.south) / 2,
    longitude: (bounds.east + bounds.west) / 2,
    latitudeDelta: bounds.north - bounds.south,
    longitudeDelta: bounds.east - bounds.west,
  };
}

// Descarta centros con coordenadas inválidas antes de calcular o dibujar el mapa.
export function hasValidCoordinates(site: Site) {
  return Number.isFinite(site.latitude) && site.latitude >= -90 && site.latitude <= 90 &&
    Number.isFinite(site.longitude) && site.longitude >= -180 && site.longitude <= 180;
}

// Convierte latitud a coordenada Y de Mercator (clamp a los límites válidos).
export function mercatorY(latitude: number, maxLatitude: number = 85.05112878) {
  const clampedLatitude = Math.max(-maxLatitude, Math.min(maxLatitude, latitude));
  const radians = (clampedLatitude * Math.PI) / 180;
  return Math.log(Math.tan(Math.PI / 4 + radians / 2));
}

// Proyecta la posición de un sitio sobre el mapa dadas la región y el tamaño.
export function projectSitePosition(
  site: { latitude: number; longitude: number },
  region: { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number },
  width: number,
  height: number,
) {
  const west = region.longitude - region.longitudeDelta / 2;
  const north = region.latitude + region.latitudeDelta / 2;
  const south = region.latitude - region.latitudeDelta / 2;
  const x = ((site.longitude - west) / region.longitudeDelta) * width;
  const y =
    ((mercatorY(north) - mercatorY(site.latitude)) /
      (mercatorY(north) - mercatorY(south))) *
    height;

  return { x, y };
}

// Indica si un error proviene de la falta de soporte de pointForCoordinate.
export function isPointForCoordinateUnsupported(error: unknown) {
  const message =
    typeof error === 'string'
      ? error
      : error instanceof Error
        ? error.message
        : '';
  return message.includes('pointForCoordinate not supported on this platform');
}
