import fs from "node:fs";
import path from "node:path";

export interface AvailableModels {
  heroMug: boolean;
  signatureDrink: boolean;
  pastryCloche: boolean;
  beanBag: boolean;
  cafeDiorama: boolean;
}

function hasModelFile(filename: string): boolean {
  try {
    const filePath = path.join(process.cwd(), "public", "models", filename);
    return fs.existsSync(filePath);
  } catch {
    return false;
  }
}

export function getAvailableModels(): AvailableModels {
  return {
    heroMug: hasModelFile("hero-mug.glb"),
    signatureDrink: hasModelFile("signature-drink.glb"),
    pastryCloche: hasModelFile("pastry-cloche.glb"),
    beanBag: hasModelFile("bean-bag.glb"),
    cafeDiorama: hasModelFile("cafe-diorama.glb"),
  };
}
