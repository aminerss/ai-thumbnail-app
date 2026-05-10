import OpenAI from "openai";

export const runtime = "nodejs";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

function dataUrlToFile(dataUrl: string, filename: string) {
  const matches = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.*)$/);

  if (!matches) {
    throw new Error("Format d’image invalide.");
  }

  const mimeType = matches[1];
  const base64Data = matches[2];
  const bytes = Buffer.from(base64Data, "base64");

  return new File([bytes], filename, { type: mimeType });
}

export async function POST(req: Request) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return Response.json(
        { error: "OPENAI_API_KEY manquante dans .env.local" },
        { status: 500 }
      );
    }

    const body = await req.json();

    const prompt = body.prompt;
    const sketchDataUrl = body.sketchDataUrl;
    const referenceImages = body.referenceImages || [];

    if (!prompt) {
      return Response.json(
        { error: "Prompt vide." },
        { status: 400 }
      );
    }

    if (!sketchDataUrl) {
      return Response.json(
        { error: "Croquis manquant." },
        { status: 400 }
      );
    }

    const sketchFile = dataUrlToFile(sketchDataUrl, "sketch.png");

    const referenceFiles = referenceImages.map(
      (img: string, index: number) =>
        dataUrlToFile(img, `reference-${index + 1}.png`)
    );

    const allImages = [sketchFile, ...referenceFiles];

    const result = await openai.images.edit({
      model: "gpt-image-2",
      image: allImages,
      prompt: `
The first image is the main sketch composition.
Respect the composition and placement from the sketch as much as possible.

The other images are visual references for style, mood, lighting, clothing, colors, and thumbnail inspiration.

Create a polished, professional, high-impact YouTube thumbnail.
Make it dramatic, readable, visually strong, and thumbnail-friendly.

User request:
${prompt}
      `,
      size: "1536x1024",
    });

    const imageBase64 = result.data?.[0]?.b64_json;

    if (!imageBase64) {
      return Response.json(
        { error: "Aucune image reçue depuis OpenAI." },
        { status: 500 }
      );
    }

    return Response.json({ image: imageBase64 });
  } catch (error: any) {
    console.error("ERREUR API GENERATE :", error);

    return Response.json(
      {
        error:
          error?.message || "Erreur inconnue pendant la génération.",
      },
      { status: 500 }
    );
  }
}