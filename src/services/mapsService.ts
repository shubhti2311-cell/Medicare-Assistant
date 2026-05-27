/// <reference types="vite/client" />
/**
 * Service to handle Google Maps API interactions.
 */

let isScriptLoaded = false;

export const loadGoogleMapsScript = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (isScriptLoaded) {
      resolve();
      return;
    }

    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      console.warn('Google Maps API key is missing. Please set VITE_GOOGLE_MAPS_API_KEY in your environment.');
      reject(new Error('Google Maps API key is missing'));
      return;
    }

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
    script.async = true;
    script.defer = true;

    // Handle global Google Maps authentication failures (like ApiNotActivatedMapError)
    (window as any).gm_authFailure = () => {
      console.error('Google Maps API Authentication/Activation Failure. Please check your Google Cloud Console.');
      const event = new CustomEvent('google-maps-auth-failure');
      window.dispatchEvent(event);
    };

    script.onload = () => {
      isScriptLoaded = true;
      resolve();
    };
    script.onerror = () => reject(new Error('Failed to load Google Maps script'));
    document.head.appendChild(script);
  });
};

export interface MapPlace {
  id: string;
  name: string;
  type: string;
  rating: number;
  address: string;
  phone?: string;
  isOpen?: boolean;
  location: {
    lat: number;
    lng: number;
  };
}

export const searchNearbyPlaces = async (
  lat: number,
  lng: number,
  keyword: string,
  type: string = 'doctor'
): Promise<MapPlace[]> => {
  await loadGoogleMapsScript();

  return new Promise((resolve, reject) => {
    const dummyElement = document.createElement('div');
    const service = new google.maps.places.PlacesService(dummyElement);

    const request: google.maps.places.PlaceSearchRequest = {
      location: new google.maps.LatLng(lat, lng),
      radius: 5000,
      keyword: keyword,
      type: type as any
    };

    service.nearbySearch(request, (results, status) => {
      if (status === google.maps.places.PlacesServiceStatus.OK && results) {
        const places: MapPlace[] = results.map((place) => ({
          id: place.place_id || Math.random().toString(),
          name: place.name || 'Unknown Place',
          type: keyword,
          rating: place.rating || 0,
          address: place.vicinity || 'Address not available',
          isOpen: place.opening_hours?.isOpen(),
          location: {
            lat: place.geometry?.location?.lat() || lat,
            lng: place.geometry?.location?.lng() || lng
          }
        }));
        resolve(places);
      } else if (status === google.maps.places.PlacesServiceStatus.ZERO_RESULTS) {
        resolve([]);
      } else if (status === google.maps.places.PlacesServiceStatus.REQUEST_DENIED) {
        reject(new Error('Google Maps API request denied. Please ensure "Maps JavaScript API" and "Places API" are enabled in your Google Cloud Console.'));
      } else {
        reject(new Error(`Places search failed with status: ${status}`));
      }
    });
  });
};

export const searchNearbyDoctors = (lat: number, lng: number, keyword: string = 'Dermatologist') => 
  searchNearbyPlaces(lat, lng, keyword, 'doctor');

export const searchNearbyPharmacies = (lat: number, lng: number) => 
  searchNearbyPlaces(lat, lng, 'Pharmacy', 'pharmacy');
