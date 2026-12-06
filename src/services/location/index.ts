import * as Location from 'expo-location';
import { Linking } from 'react-native';

import { createLocationService, type LocationService } from './LocationService';

// Konum servisinin gerçek bağımlılıklarla kurulduğu yer (TODO.md T2.1).

let service: LocationService | undefined;

export function getLocationService(): LocationService {
  service ??= createLocationService({
    location: Location,
    accuracy: Location.Accuracy.Balanced,
    openSettings: () => Linking.openSettings(),
  });
  return service;
}

export type {
  Coordinates,
  LocateFailure,
  LocateResult,
  LocationPermission,
  LocationPermissionStatus,
  LocationService,
} from './LocationService';
export {
  formatCoordinate,
  parseManualCoordinates,
  type CoordinateField,
  type ManualCoordinateError,
  type ManualCoordinatesInput,
  type ManualCoordinatesResult,
} from './manualCoordinates';
