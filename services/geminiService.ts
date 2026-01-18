
import { GoogleGenAI } from "@google/genai";
import { RetouchMode } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

const MODES_PROMPTS: Record<RetouchMode, string> = {
  general: "Perform professional general retouching: improve artistic style, color grading, lighting, and overall aesthetic based on the reference image.",
  makeup: "Perform a makeup transfer: analyze the facial makeup in the reference image and apply the same style, colors, and intensity (lipstick, eyeshadow, blush, contour) to the face in the source image.",
  hair: "Perform a hairstyle and hair color transfer: analyze the hairstyle, hair texture, volume, and color in the reference image (second image) and apply it to the person in the source image (first image).",
  teeth: "Perform natural teeth whitening: identify teeth in the source image and whiten them to a bright, healthy, and natural-looking shade.",
  background: "Replace the background of the source image. If a background image (third image) is provided, use it as the new background. If not, generate a new background that matches the atmosphere and style of the reference image.",
  pose: "Perform pose transfer: analyze the body posture and limb positioning of the person in the reference image (second image) and apply exactly that pose to the person in the source image (first image), while keeping the original subject's appearance and clothing.",
  color_palette: "Perform a color grade transfer: analyze the color palette, saturation, lighting atmosphere, shadows, and highlights of the reference image (second image) and apply this exact color scheme to the source image (first image)."
};

export const retouchImage = async (
  sourceBase64: string,
  sourceMimeType: string,
  referenceBase64: string,
  referenceMimeType: string,
  mode: RetouchMode,
  backgroundBase64?: string | null,
  backgroundMimeType?: string | null
): Promise<string> => {
  const ai = getAI();
  
  const instruction = MODES_PROMPTS[mode];
  const prompt = `Please edit the source image (first image) based on the reference image (second image) by performing this specific task:
- ${instruction}

${mode === 'background' && backgroundBase64 ? "IMPORTANT: Use the THIRD image provided as the new background replacement." : ""}

Maintain the identity and core facial features of the person in the source image. Return only the edited image.`;

  const parts: any[] = [
    {
      inlineData: {
        data: sourceBase64,
        mimeType: sourceMimeType,
      },
    },
    {
      inlineData: {
        data: referenceBase64,
        mimeType: referenceMimeType,
      },
    }
  ];

  if (mode === 'background' && backgroundBase64 && backgroundMimeType) {
    parts.push({
      inlineData: {
        data: backgroundBase64,
        mimeType: backgroundMimeType,
      }
    });
  }

  parts.push({ text: prompt });

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: { parts },
  });

  if (!response.candidates || response.candidates.length === 0) {
    throw new Error("Не удалось получить ответ от нейросети.");
  }

  const resultParts = response.candidates[0].content.parts;
  const imagePart = resultParts.find(part => part.inlineData);

  if (!imagePart || !imagePart.inlineData) {
    throw new Error("Результат не содержит изображения.");
  }

  return `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`;
};
