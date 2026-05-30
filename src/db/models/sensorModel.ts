'use server';

import { prisma } from '@/lib/prisma';
import { CreateSensorInput, CreateTelemetryInput, UpdateSensorInput } from '@/types/sensor';

export async function createSensor(data: CreateSensorInput) {
  return prisma.sensor.create({
    data: {
      type: data.type,
      location: data.location,
      status: data.status ?? 'offline',
    },
  });
}

export async function getSensors() {
  return prisma.sensor.findMany({
    include: {
      _count: {
        select: {
          telemetries: true,
        },
      },
    },
    orderBy: { id: 'asc' },
  });
}

export async function getSensorById(id: number) {
  return prisma.sensor.findUnique({
    where: { id },
    include: {
      telemetries: {
        orderBy: { timestamp: 'desc' },
        take: 10,
      },
      _count: {
        select: {
          telemetries: true,
        },
      },
    },
  });
}

export async function updateSensor(id: number, data: UpdateSensorInput) {
  return prisma.sensor.update({
    where: { id },
    data,
  });
}

export async function deleteSensor(id: number) {
  return prisma.sensor.delete({
    where: { id },
  });
}

export async function createTelemetry(sensorId: number, data: CreateTelemetryInput) {
  return prisma.telemetry.create({
    data: {
      sensorId,
      soilMoisture: data.soilMoisture,
      humidity: data.humidity,
      lightIntensity: data.lightIntensity,
      ambientTemperature: data.ambientTemperature,
      properties: data.properties ? JSON.stringify(data.properties) : undefined,
      timestamp: data.timestamp ? new Date(data.timestamp) : new Date(),
    },
  });
}

export async function getTelemetriesBySensorId(sensorId: number) {
  return prisma.telemetry.findMany({
    where: { sensorId },
    orderBy: { timestamp: 'desc' },
    take: 50,
  });
}

export async function markSensorViewed(userId: number, sensorId: number) {
  void userId;
  void sensorId;
  return null;
}

export async function connectSensorToActuator(sensorId: number, actuatorId: number) {
  void sensorId;
  void actuatorId;
  throw new Error('Sensor-actuator links are not enabled in the compact schema');
}

export async function getSensorActuators(sensorId: number) {
  void sensorId;
  return [];
}
