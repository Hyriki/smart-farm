export type DiagnosisStatus = "healthy" | "diseased" | "uncertain";

export type PlantDiagnosisResult = {
  status: DiagnosisStatus;
  disease: string | null;
  plant: string;
  label: string;
  confidence: number;
  suggestion: string;
  rawLabel: string;
};

export type CreatePlantDiagnosisInput = PlantDiagnosisResult & {
  userId: number;
  imageName?: string | null;
  imageType?: string | null;
  imageSize?: number | null;
};
