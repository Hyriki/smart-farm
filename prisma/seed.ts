import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/utils";

async function ensureActuator(role: string, data: { currentState: string; mode?: string | null }) {
  const actuator = await prisma.actuator.findFirst({
    where: { role },
    orderBy: { id: "asc" },
  });

  if (actuator) {
    return prisma.actuator.update({
      where: { id: actuator.id },
      data,
    });
  }

  return prisma.actuator.create({
    data: {
      role,
      currentState: data.currentState,
      mode: data.mode,
    },
  });
}

async function main() {
  const password = await hashPassword("25032005");

  await prisma.user.upsert({
    where: { email: "duongbaolong2503@gmail.com" },
    update: {
      name: "Bao Long",
      password,
      role: "viewer",
      isVerified: true,
    },
    create: {
      name: "Bao Long",
      email: "duongbaolong2503@gmail.com",
      password,
      role: "viewer",
      isVerified: true,
    },
  });

  await prisma.sensor.upsert({
    where: { id: 1 },
    update: {
      type: "ESP32",
      location: "Greenhouse 1",
      status: "online",
    },
    create: {
      id: 1,
      type: "ESP32",
      location: "Greenhouse 1",
      status: "online",
    },
  });

  await ensureActuator("heater", {
    currentState: "OFF",
    mode: null,
  });

  const buzzer = await prisma.actuator.findFirst({
    where: { role: "buzzer" },
    orderBy: { id: "asc" },
  });

  await ensureActuator("buzzer", {
    currentState: "OFF",
    mode: buzzer?.mode === "AUTO" ? "AUTO" : "OFF",
  });

  console.log("Seed completed");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
