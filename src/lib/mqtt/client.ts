import mqtt, { MqttClient } from 'mqtt';
import { MQTT_TOPICS } from './topics';

// Next.js App Router may load this module in separate module graph contexts
// (Server Component rendering vs. Route Handler execution). Using globalThis
// keeps one MQTT client per Node.js process.
declare global {
  var _mqttClientInstance: MqttClient | null | undefined;
}

const subscribers = new Map<string, Set<(data: unknown) => void>>();
let mockModeInterval: NodeJS.Timeout | null = null;

function isMockMode() {
  return process.env.MQTT_MOCK_MODE?.toLowerCase() === 'true';
}

function generateFakeSensorData() {
  return {
    humidity: Math.random() * 40 + 40,
    temperature: Math.random() * 15 + 20,
    light: Math.random() * 500 + 200,
    soil_moisture: Math.random() * 80 + 10,
    buzzer: 'OFF' as const,
    mode: 'OFF' as const,
    heater: Math.random() > 0.5 ? ('ON' as const) : ('OFF' as const),
  };
}

export async function initMqttClient() {
  if (isMockMode()) {
    console.warn('[MQTT] Mock mode enabled. ESP32 data and commands are simulated.');
    globalThis._mqttClientInstance = null;

    if (!mockModeInterval) {
      setTimeout(() => {
        console.log(`[MQTT] Mock subscribed to ${MQTT_TOPICS.sensorAll}`);
      }, 500);

      mockModeInterval = setInterval(() => {
        const fakeData = generateFakeSensorData();
        handleIncomingMessage(MQTT_TOPICS.sensorAll, Buffer.from(JSON.stringify(fakeData)));
      }, 5000);
    }

    return null;
  }

  if (globalThis._mqttClientInstance?.connected) {
    console.log('[MQTT] Reusing existing connected client');
    return globalThis._mqttClientInstance;
  }

  const brokerUrl = process.env.MQTT_BROKER_URL ?? 'mqtt://localhost:1883';
  const parsed = new URL(brokerUrl);
  const client = mqtt.connect({
    host: parsed.hostname,
    port: Number(parsed.port) || 1883,
    protocol: parsed.protocol.replace(':', '') as 'mqtt' | 'mqtts' | 'ws' | 'wss',
    ...(parsed.username ? { username: decodeURIComponent(parsed.username) } : {}),
    ...(parsed.password ? { password: decodeURIComponent(parsed.password) } : {}),
    ...(parsed.pathname && parsed.pathname !== '/' ? { path: parsed.pathname } : {}),
    reconnectPeriod: 2000,
    connectTimeout: 10000,
  });

  globalThis._mqttClientInstance = client;

  client.on('connect', () => {
    console.log(`[MQTT] Connected to ${brokerUrl}`);
    client.subscribe(MQTT_TOPICS.sensorAll, { qos: 1 }, (err) => {
      if (err) {
        console.error(`[MQTT] Failed to subscribe to ${MQTT_TOPICS.sensorAll}:`, err);
        return;
      }
      console.log(`[MQTT] Subscribed to ${MQTT_TOPICS.sensorAll}`);
    });
  });

  client.on('message', (topic, message) => {
    handleIncomingMessage(topic, message);
  });

  client.on('reconnect', () => {
    console.log('[MQTT] Reconnecting...');
  });

  client.on('close', () => {
    console.warn('[MQTT] Connection closed');
  });

  client.on('offline', () => {
    console.warn('[MQTT] Client is offline');
  });

  client.on('error', (error) => {
    console.error('[MQTT] Error:', error);
  });

  return client;
}

function handleIncomingMessage(topic: string, message: Buffer) {
  try {
    const data = JSON.parse(message.toString());
    console.log(`[MQTT] Received from ${topic}:`, data);

    const topicSubscribers = subscribers.get(topic);
    if (topicSubscribers) {
      topicSubscribers.forEach((callback) => callback(data));
    }
  } catch (error) {
    console.error(`[MQTT] Failed to parse message from ${topic}:`, error);
  }
}

export function onMqttMessage(topic: string, callback: (data: unknown) => void) {
  if (!subscribers.has(topic)) {
    subscribers.set(topic, new Set());
  }
  subscribers.get(topic)?.add(callback);
}

export async function publishMqtt(topic: string, data: unknown): Promise<boolean> {
  const payload = typeof data === 'string' ? data : JSON.stringify(data);

  if (isMockMode()) {
    console.warn(`[MQTT] Mock mode skipped publish to ${topic}: ${payload}`);
    return false;
  }

  const client = globalThis._mqttClientInstance;
  if (!client?.connected) {
    console.warn(`[MQTT] Not connected. Skipped publish to ${topic}: ${payload}`);
    return false;
  }

  return new Promise((resolve) => {
    client.publish(topic, payload, { qos: 1 }, (error) => {
      if (error) {
        console.error(`[MQTT] Publish failed for ${topic}:`, error);
        resolve(false);
        return;
      }
      console.log(`[MQTT] Published to ${topic}: ${payload}`);
      resolve(true);
    });
  });
}

export function getMqttClient(): MqttClient | null {
  return globalThis._mqttClientInstance ?? null;
}
