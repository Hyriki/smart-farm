-- Compact the database to the core smart-farm tables:
-- User, Actuator, Sensor, Telemetry, Notification.

DROP TABLE IF EXISTS "AlertTrigger" CASCADE;
DROP TABLE IF EXISTS "UserDetectionView" CASCADE;
DROP TABLE IF EXISTS "UserSensorView" CASCADE;
DROP TABLE IF EXISTS "SensorActuatorControl" CASCADE;
DROP TABLE IF EXISTS "AiDetection" CASCADE;
DROP TABLE IF EXISTS "Frame" CASCADE;
DROP TABLE IF EXISTS "Alert" CASCADE;
DROP TABLE IF EXISTS "PlantDiagnosis" CASCADE;

ALTER TABLE "User"
  DROP COLUMN IF EXISTS "verificationToken",
  DROP COLUMN IF EXISTS "verificationTokenExpires",
  DROP COLUMN IF EXISTS "resetPasswordToken",
  DROP COLUMN IF EXISTS "resetPasswordTokenExpires";
