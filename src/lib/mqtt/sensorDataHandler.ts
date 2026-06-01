import { createTelemetryController } from '@/db/controllers/sensorController';
import { publishMqtt } from './client';
import { MQTT_TOPICS } from './topics';

const NOTIFICATION_THRESHOLDS = [
  {
    sensorKey: 'soil_moisture',
    sensorName: 'Soil Moisture',
    unit: '%',
    threshold: 30,
    direction: 'below' as const,
    getValue: (p: SensorPayload) => p.soil_moisture,
    message: (v: number) =>
      `Soil moisture is too low (${v.toFixed(1)}%). Please check irrigation.`,
  },
  {
    sensorKey: 'temperature',
    sensorName: 'Temperature',
    unit: 'C',
    threshold: 35,
    direction: 'above' as const,
    getValue: (p: SensorPayload) => p.temperature,
    message: (v: number) =>
      `Temperature is too high (${v.toFixed(1)}C). Cooling may be needed.`,
  },
  {
    sensorKey: 'humidity',
    sensorName: 'Humidity',
    unit: '%',
    threshold: 40,
    direction: 'below' as const,
    getValue: (p: SensorPayload) => p.humidity,
    message: (v: number) => `Humidity is too low (${v.toFixed(1)}%).`,
  },
  {
    sensorKey: 'light_intensity',
    sensorName: 'Light Intensity',
    unit: ' lux',
    threshold: 300,
    direction: 'below' as const,
    getValue: (p: SensorPayload) => p.light,
    message: (v: number) => `Light intensity is too low (${v.toFixed(0)} lux).`,
  },
] as const;

interface SensorPayload {
  humidity: number | null;
  temperature: number | null;
  light: number | null;
  soil_moisture: number;
  buzzer: 'ON' | 'OFF';
  mode: 'AUTO' | 'OFF';
  heater: 'ON' | 'OFF';
}

const DEFAULT_SENSOR_ID = 1;

declare global {
  var _buzzerHardwareState: 'ON' | 'OFF' | undefined;
  var _latestSensorSnapshot: LatestSensorSnapshot | undefined;
  var _sensorSseSubscribers: Set<(snap: LatestSensorSnapshot) => void> | undefined;
}

globalThis._buzzerHardwareState ??= 'OFF';

export function getBuzzerHardwareState(): 'ON' | 'OFF' {
  return globalThis._buzzerHardwareState ?? 'OFF';
}

export type LatestSensorSnapshot = {
  humidity: number | null;
  temperature: number | null;
  soil_moisture: number | null;
  light: number | null;
  buzzerMode: 'AUTO' | 'OFF';
  buzzerState: 'ON' | 'OFF';
  heaterState: 'ON' | 'OFF';
  lastUpdated: string | null;
};

globalThis._latestSensorSnapshot ??= {
  humidity: null,
  temperature: null,
  soil_moisture: null,
  light: null,
  buzzerMode: 'OFF',
  buzzerState: 'OFF',
  heaterState: 'OFF',
  lastUpdated: null,
};

globalThis._sensorSseSubscribers ??= new Set();

export function getLatestSensorSnapshot(): LatestSensorSnapshot {
  return globalThis._latestSensorSnapshot ?? {
    humidity: null,
    temperature: null,
    soil_moisture: null,
    light: null,
    buzzerMode: 'OFF',
    buzzerState: 'OFF',
    heaterState: 'OFF',
    lastUpdated: null,
  };
}

export function subscribeToSensorSnapshot(cb: (snap: LatestSensorSnapshot) => void): () => void {
  globalThis._sensorSseSubscribers?.add(cb);
  return () => {
    globalThis._sensorSseSubscribers?.delete(cb);
  };
}

function broadcastSnapshot(snap: LatestSensorSnapshot) {
  const subs = globalThis._sensorSseSubscribers;
  if (!subs) return;

  for (const cb of subs) {
    try {
      cb(snap);
    } catch (err) {
      console.error('[SSE] subscriber threw:', err);
    }
  }
}

export async function forceBuzzerStateOff(): Promise<void> {
  globalThis._buzzerHardwareState = 'OFF';
  const { prisma } = await import('@/lib/prisma');
  await prisma.actuator.updateMany({
    where: { role: 'buzzer' },
    data: { currentState: 'OFF' },
  });
  console.log('[BUZZER] hardware state forced to OFF (cache + DB)');
}

function asNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const numberValue = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(numberValue) ? numberValue : null;
}

function asOnOff(value: unknown): 'ON' | 'OFF' {
  return String(value ?? '').toUpperCase() === 'ON' ? 'ON' : 'OFF';
}

function asMode(value: unknown): 'AUTO' | 'OFF' {
  return String(value ?? '').toUpperCase() === 'AUTO' ? 'AUTO' : 'OFF';
}

function normalizeSensorPayload(data: unknown): SensorPayload | null {
  if (!data || typeof data !== 'object') return null;
  const raw = data as Record<string, unknown>;

  const soilMoisture = asNumber(raw.soil_moisture ?? raw.soilMoisture);
  if (soilMoisture === null) return null;

  return {
    humidity: asNumber(raw.humidity),
    temperature: asNumber(raw.temperature),
    light: asNumber(raw.light ?? raw.lightIntensity),
    soil_moisture: soilMoisture,
    buzzer: asOnOff(raw.buzzer),
    mode: asMode(raw.mode),
    heater: asOnOff(raw.heater),
  };
}

async function ensureDefaultDeviceRows(sensorId: number) {
  const { prisma } = await import('@/lib/prisma');

  await prisma.sensor.upsert({
    where: { id: sensorId },
    update: {
      type: 'ESP32',
      location: 'Greenhouse 1',
      status: 'online',
    },
    create: {
      id: sensorId,
      type: 'ESP32',
      location: 'Greenhouse 1',
      status: 'online',
    },
  });

  const [heater, buzzer] = await Promise.all([
    prisma.actuator.findFirst({ where: { role: 'heater' }, orderBy: { id: 'asc' } }),
    prisma.actuator.findFirst({ where: { role: 'buzzer' }, orderBy: { id: 'asc' } }),
  ]);

  if (!heater) {
    await prisma.actuator.create({
      data: { role: 'heater', currentState: 'OFF', mode: null },
    });
  }

  if (!buzzer) {
    await prisma.actuator.create({
      data: { role: 'buzzer', currentState: 'OFF', mode: 'OFF' },
    });
  }

  return prisma;
}

async function syncNotifications(payload: SensorPayload) {
  const { prisma } = await import('@/lib/prisma');

  for (const cfg of NOTIFICATION_THRESHOLDS) {
    const raw = cfg.getValue(payload);
    if (raw === null || raw === undefined) continue;

    const violated =
      cfg.direction === 'below' ? raw < cfg.threshold : raw > cfg.threshold;

    try {
      if (violated) {
        await prisma.notification.upsert({
          where: { sensorKey: cfg.sensorKey },
          create: {
            sensorKey: cfg.sensorKey,
            type: 'warning',
            message: cfg.message(raw),
            sensorName: cfg.sensorName,
            currentValue: raw,
            threshold: cfg.threshold,
            unit: cfg.unit,
            isResolved: false,
          },
          update: {
            currentValue: raw,
            message: cfg.message(raw),
            isResolved: false,
          },
        });
      } else {
        await prisma.notification.updateMany({
          where: { sensorKey: cfg.sensorKey, isResolved: false },
          data: { isResolved: true },
        });
      }
    } catch (err) {
      console.error(`[SensorHandler] notification sync failed for ${cfg.sensorKey}:`, err);
    }
  }
}

export async function processSensorData(
  rawPayload: unknown,
  sensorId: number = DEFAULT_SENSOR_ID,
) {
  const payload = normalizeSensorPayload(rawPayload);
  if (!payload) {
    throw new Error('Invalid ESP32 sensor payload');
  }

  try {
    console.log(`[SensorHandler] Processing data for sensor ${sensorId}:`, payload);

    const prisma = await ensureDefaultDeviceRows(sensorId);

    const [buzzerActuator, heaterActuator] = await Promise.all([
      prisma.actuator.findFirst({
        where: { role: 'buzzer' },
        orderBy: { id: 'asc' },
        select: { id: true, mode: true, currentState: true },
      }),
      prisma.actuator.findFirst({
        where: { role: 'heater' },
        orderBy: { id: 'asc' },
        select: { currentState: true },
      }),
    ]);

    const buzzerMode: 'AUTO' | 'OFF' =
      buzzerActuator?.mode === 'AUTO' ? 'AUTO' : 'OFF';
    const reportedHardwareState = payload.buzzer;
    const dbHardwareState = (buzzerActuator?.currentState ?? 'OFF') as 'ON' | 'OFF';

    if (buzzerActuator && reportedHardwareState !== dbHardwareState) {
      await prisma.actuator.update({
        where: { id: buzzerActuator.id },
        data: { currentState: reportedHardwareState },
      });
      console.log(`[BUZZER] hwState synced from firmware: ${dbHardwareState} -> ${reportedHardwareState}`);
    }

    globalThis._buzzerHardwareState = reportedHardwareState;

    const heaterState: 'ON' | 'OFF' =
      heaterActuator?.currentState === 'ON' ? 'ON' : 'OFF';

    const telemetry = await createTelemetryController(sensorId, {
      humidity: payload.humidity,
      ambientTemperature: payload.temperature,
      lightIntensity: payload.light,
      soilMoisture: payload.soil_moisture,
    });

    console.log(`[SensorHandler] Telemetry saved (id=${telemetry.id})`);

    await syncNotifications(payload);

    const snapshot: LatestSensorSnapshot = {
      humidity: payload.humidity,
      temperature: payload.temperature,
      soil_moisture: payload.soil_moisture,
      light: payload.light,
      buzzerMode,
      buzzerState: reportedHardwareState,
      heaterState,
      lastUpdated: new Date().toISOString(),
    };

    globalThis._latestSensorSnapshot = snapshot;
    broadcastSnapshot(snapshot);

    await publishMqtt(MQTT_TOPICS.processedSensor(sensorId), {
      humidity: payload.humidity,
      temperature: payload.temperature,
      light: payload.light,
      soil_moisture: payload.soil_moisture,
      heater: heaterState,
      buzzerMode,
      buzzerState: reportedHardwareState,
      telemetryId: telemetry.id,
      timestamp: new Date().toISOString(),
      status: 'saved',
    });

    console.log('[SensorHandler] Broadcast completed');
    return telemetry;
  } catch (error) {
    console.error('[SensorHandler] Error:', error);
    throw error;
  }
}

export async function subscribeToSensorData() {
  const { onMqttMessage } = await import('./client');

  onMqttMessage(MQTT_TOPICS.sensorAll, async (data: unknown) => {
    try {
      await processSensorData(data, DEFAULT_SENSOR_ID);
    } catch (error) {
      console.error('[SensorHandler] Error handling MQTT message:', error);
    }
  });

  console.log(`[SensorHandler] Subscribed to ${MQTT_TOPICS.sensorAll}`);
}
