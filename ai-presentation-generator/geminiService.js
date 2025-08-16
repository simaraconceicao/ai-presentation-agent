const { GoogleGenAI, PersonGeneration } = require('@google/genai');

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  throw new Error("A variável de ambiente GEMINI_API_KEY não foi definida.");
}
const genAI = new GoogleGenAI(apiKey);

async function generateImage(prompt) {
  try {
    console.log(`Enviando prompt para a API Imagen 4: "${prompt}"`);

    const response = await genAI.models.generateImages({
      model: 'models/imagen-4.0-generate-001',
      prompt: prompt,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/jpeg',
        personGeneration: PersonGeneration.ALLOW_ALL,
        aspectRatio: '16:9',
        imageSize: '1K',
      },
    });

    if (
      !response?.generatedImages ||
      response.generatedImages.length === 0 ||
      !response.generatedImages[0]?.image?.imageBytes
    ) {
      throw new Error('A resposta da API Imagen 4 não contém dados de imagem válidos.');
    }

    const imageBase64 = response.generatedImages[0].image.imageBytes;

    const imageBuffer = Buffer.from(imageBase64, 'base64');
    
    return imageBuffer;

  } catch (error) {
    console.error("Erro detalhado ao gerar imagem com Imagen 4:", error);
    throw new Error(`Falha ao gerar imagem com Imagen 4. Motivo: ${error.message}`);
  }
}

module.exports = { 
  generateImage 
};