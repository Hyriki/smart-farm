import { NextRequest, NextResponse } from "next/server";
import {
  createPlantDiagnosisController,
  deletePlantDiagnosisController,
  getPlantDiagnosesByUserIdController,
} from "@/db/controllers/plantDiagnosisController";
import { badRequest, ok, serverError, unauthorized } from "@/lib/api";
import { requireAuth } from "@/lib/auth";

const AI_SERVICE_URL =
  process.env.PLANT_AI_URL || "http://127.0.0.1:8001/predict";

export async function GET(req: NextRequest) {
  try {
    const user = requireAuth(req);
    const { searchParams } = new URL(req.url);
    const limit = searchParams.get("limit");
    const offset = searchParams.get("offset");

    const history = await getPlantDiagnosesByUserIdController(
      user.userId,
      limit ? Number(limit) : undefined,
      offset ? Number(offset) : undefined,
    );

    return ok({
      message: "Plant diagnosis history fetched successfully",
      ...history,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal server error";
    if (message.includes("token")) return unauthorized(message);
    return serverError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = requireAuth(req);
    const formData = await req.formData();

    // Frontend sends image using field name "photo"
    const file = formData.get("photo") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "No image uploaded. Please select a photo." },
        { status: 400 },
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Uploaded file must be an image (PNG, JPG, or WEBP)." },
        { status: 400 },
      );
    }

    // FastAPI expects the field name "file"
    const aiFormData = new FormData();
    aiFormData.append("file", file);

    let aiResponse: Response;
    try {
      aiResponse = await fetch(AI_SERVICE_URL, {
        method: "POST",
        body: aiFormData,
      });
    } catch {
      console.error("[PLANT_DIAGNOSE] AI service unreachable at", AI_SERVICE_URL);
      return NextResponse.json(
        {
          error:
            "AI service is not available. Please make sure the plant disease AI server is running.",
        },
        { status: 503 },
      );
    }

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error("[PLANT_DIAGNOSE] AI service error:", errorText);
      return NextResponse.json(
        { error: "AI service returned an error. Please try again." },
        { status: 502 },
      );
    }

    const aiResult = await aiResponse.json();

    const diagnosis = await createPlantDiagnosisController({
      userId: user.userId,
      rawLabel: aiResult.rawLabel ?? null,
      label: aiResult.label,
      disease: aiResult.disease ?? null,
      plant: aiResult.plant,
      confidence: aiResult.confidence,
      status: aiResult.status,
      suggestion: aiResult.suggestion ?? null,
      imageName: file.name || null,
      imageType: file.type || null,
      imageSize: file.size || null,
    });

    return NextResponse.json({
      message: "Plant diagnosis completed",
      data: aiResult,
      diagnosis,
    });
  } catch (error) {
    console.error("[PLANT_DIAGNOSE_ERROR]", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    if (message.includes("token")) {
      return NextResponse.json({ error: message }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = requireAuth(req);
    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id"));

    if (Number.isNaN(id)) return badRequest("Valid diagnosis id is required");

    const result = await deletePlantDiagnosisController(user.userId, id);
    if (result.count === 0) {
      return NextResponse.json({ error: "Diagnosis not found" }, { status: 404 });
    }

    return ok({ message: "Plant diagnosis deleted successfully" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal server error";
    if (message.includes("token")) return unauthorized(message);
    return serverError(error);
  }
}
