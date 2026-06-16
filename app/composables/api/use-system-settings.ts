import { apiFetch } from "~/composables/api-fetch";

export interface SystemSettingsResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface GeofenceSettings {
  geofence_radius_meters: number;
  source: "database" | "env_default";
}

export function useSystemSettingsApi() {
  async function getGeofenceSettings() {
    const { data } = await apiFetch<SystemSettingsResponse<GeofenceSettings>>(
      "CoreService",
      "/system-settings/geofence",
      { method: "GET" },
      true,
    );
    return data;
  }

  async function updateGeofenceSettings(payload: {
    geofence_radius_meters: number;
  }) {
    const { data } = await apiFetch<SystemSettingsResponse<GeofenceSettings>>(
      "CoreService",
      "/system-settings/geofence",
      { method: "PUT", data: payload },
      true,
    );
    return data;
  }

  return {
    getGeofenceSettings,
    updateGeofenceSettings,
  };
}
