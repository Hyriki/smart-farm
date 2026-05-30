'use server';

import { CreateFrameInput, UpdateFrameInput } from '@/types/sensor';

const COMPACT_SCHEMA_MESSAGE = 'Frames are not enabled in the compact schema';

export async function createFrame(data: CreateFrameInput) {
  void data;
  throw new Error(COMPACT_SCHEMA_MESSAGE);
}

export async function getFrames(limit = 50, offset = 0) {
  void limit;
  void offset;
  return [];
}

export async function getFrameById(id: number) {
  void id;
  return null;
}

export async function getFramesBySensorId(sensorId: number, limit = 50) {
  void sensorId;
  void limit;
  return [];
}

export async function updateFrame(id: number, data: UpdateFrameInput) {
  void id;
  void data;
  throw new Error(COMPACT_SCHEMA_MESSAGE);
}

export async function deleteFrame(id: number) {
  void id;
  throw new Error(COMPACT_SCHEMA_MESSAGE);
}
