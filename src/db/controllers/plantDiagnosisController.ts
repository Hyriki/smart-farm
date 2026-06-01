import {
  createPlantDiagnosis,
  deletePlantDiagnosis,
  getPlantDiagnosesByUserId,
} from '@/db/models/plantDiagnosisModel';
import { CreatePlantDiagnosisInput } from '@/types/plantDiagnosis';

export async function createPlantDiagnosisController(data: CreatePlantDiagnosisInput) {
  if (!data.userId) throw new Error('User id is required');
  if (!data.label) throw new Error('Diagnosis label is required');
  if (!data.plant) throw new Error('Plant is required');
  if (!data.status) throw new Error('Diagnosis status is required');
  if (typeof data.confidence !== 'number') throw new Error('Confidence is required');

  return createPlantDiagnosis(data);
}

export async function getPlantDiagnosesByUserIdController(
  userId: number,
  limit?: number,
  offset?: number,
) {
  if (!userId) throw new Error('User id is required');
  return getPlantDiagnosesByUserId(userId, limit, offset);
}

export async function deletePlantDiagnosisController(userId: number, diagnosisId: number) {
  if (!userId) throw new Error('User id is required');
  if (!diagnosisId) throw new Error('Diagnosis id is required');
  return deletePlantDiagnosis(userId, diagnosisId);
}
