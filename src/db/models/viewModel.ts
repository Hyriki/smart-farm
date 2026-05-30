'use server';

export async function getUserSensorViews(userId: number) {
  void userId;
  return [];
}

export async function deleteUserSensorView(userId: number, sensorId: number) {
  void userId;
  void sensorId;
  return null;
}

export async function getUserDetectionViews(userId: number) {
  void userId;
  return [];
}

export async function markDetectionViewed(userId: number, detectionId: number) {
  void userId;
  void detectionId;
  return null;
}

export async function deleteUserDetectionView(userId: number, detectionId: number) {
  void userId;
  void detectionId;
  return null;
}
