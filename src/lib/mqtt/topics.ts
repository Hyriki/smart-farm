export const MQTT_TOPICS = {
  sensorAll: 'yolofarm/sensor/all',
  processedSensor: (sensorId: number) => `yolofarm/sensor/${sensorId}/processed`,
  control: {
    heater: 'yolofarm/control/heater',
    buzzer: 'yolofarm/control/buzzer',
  },
} as const;

export function getActuatorControlTopic(role: string): string {
  if (role === 'heater') return MQTT_TOPICS.control.heater;
  if (role === 'buzzer') return MQTT_TOPICS.control.buzzer;
  return `yolofarm/control/${role}`;
}
