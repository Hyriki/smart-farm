'use server';

import { prisma } from '@/lib/prisma';
import { CreatePlantDiagnosisInput } from '@/types/plantDiagnosis';

export async function createPlantDiagnosis(data: CreatePlantDiagnosisInput) {
  return prisma.plantDiagnosis.create({
    data: {
      userId: data.userId,
      rawLabel: data.rawLabel,
      label: data.label,
      disease: data.disease,
      plant: data.plant,
      confidence: data.confidence,
      status: data.status,
      suggestion: data.suggestion,
      imageName: data.imageName,
      imageType: data.imageType,
      imageSize: data.imageSize,
    },
  });
}

export async function getPlantDiagnosesByUserId(userId: number, limit = 20, offset = 0) {
  const where = { userId };

  const [diagnoses, total] = await Promise.all([
    prisma.plantDiagnosis.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    }),
    prisma.plantDiagnosis.count({ where }),
  ]);

  return { diagnoses, total, limit, offset };
}

export async function deletePlantDiagnosis(userId: number, diagnosisId: number) {
  return prisma.plantDiagnosis.deleteMany({
    where: {
      id: diagnosisId,
      userId,
    },
  });
}
