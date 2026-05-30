'use server';

import { CreateAlertInput, UpdateAlertInput } from '@/types/sensor';

const COMPACT_SCHEMA_MESSAGE = 'Alerts are not enabled in the compact schema';

export async function createAlert(data: CreateAlertInput) {
  void data;
  throw new Error(COMPACT_SCHEMA_MESSAGE);
}

export async function getAlerts() {
  return [];
}

export async function getAlertById(id: number) {
  void id;
  return null;
}

export async function updateAlert(id: number, data: UpdateAlertInput) {
  void id;
  void data;
  throw new Error(COMPACT_SCHEMA_MESSAGE);
}

export async function deleteAlert(id: number) {
  void id;
  throw new Error(COMPACT_SCHEMA_MESSAGE);
}

export async function createAlertTrigger(alertId: number, detectionId: number) {
  void alertId;
  void detectionId;
  throw new Error(COMPACT_SCHEMA_MESSAGE);
}

export async function getAlertTriggers(alertId: number) {
  void alertId;
  return [];
}

export async function deleteAlertTrigger(alertId: number, detectionId: number) {
  void alertId;
  void detectionId;
  throw new Error(COMPACT_SCHEMA_MESSAGE);
}
