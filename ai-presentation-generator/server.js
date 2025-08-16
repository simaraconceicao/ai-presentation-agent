const express = require('express');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const firestore = require('./firestoreClient');
const { generateImage } = require('./geminiService');
const { Storage } = require('@google-cloud/storage');

const storage = new Storage();
const bucketName = 'nome-do-seu-bucket';

const app = express();
const port = process.env.PORT || 8080;

app.use(express.json({ limit: '50mb' }));

const apiRouter = express.Router();

const isQuotaError = (error) => {
  if (!error || !error.message) return false;
  return error.message.includes('429') || error.message.includes('RESOURCE_EXHAUSTED');
};

apiRouter.post('/presentation', async (req, res) => {
  console.log('Recebida requisição em /api/presentation');
  try {
    const { slides } = req.body;

    if (!slides || !Array.isArray(slides)) {
      return res.status(400).send('Payload inválido.');
    }

    let skipFurtherImages = false;
    const processedSlides = [];

    for (const slide of slides) {
      if (!slide.title || !slide.content) {
          console.warn('Slide ignorado por falta de título ou conteúdo.');
          continue;
      }

      if (skipFurtherImages || !slide.imagePrompt) {
        processedSlides.push({
          title: slide.title,
          content: slide.content,
          imageUrl: '',
        });
        continue;
      }

      try {
        console.log(`Gerando imagem para o slide: "${slide.title}"`);
        const imageBuffer = await generateImage(slide.imagePrompt);

        console.log(`Fazendo upload da imagem para o Cloud Storage...`);
        const fileName = `presentations/${uuidv4()}.jpg`;
        const file = storage.bucket(bucketName).file(fileName);
        
        await file.save(imageBuffer, { metadata: { contentType: 'image/jpeg' } });
        const publicUrl = `https://storage.googleapis.com/${bucketName}/${fileName}`;
        
        processedSlides.push({
          title: slide.title,
          content: slide.content,
          imageUrl: publicUrl,
        });

      } catch (imageError) {
        console.warn(`AVISO: Falha ao gerar imagem para o slide "${slide.title}". Motivo: ${imageError.message}`);
        
        if (isQuotaError(imageError)) {
          console.error('ERRO DE COTA DETECTADO! Pulando a geração de todas as imagens restantes para esta requisição.');
          skipFurtherImages = true;
        
        processedSlides.push({
          title: slide.title,
          content: slide.content,
          imageUrl: '',
        });
      }
    }

    if (processedSlides.length === 0) {
        return res.status(500).send('Falha ao processar todos os slides.');
    }

    console.log('Salvando dados processados no Firestore...');
    const docRef = await firestore.collection('presentations').add({ slides: processedSlides, createdAt: new Date() });
    const presentationId = docRef.id;

    const viewUrl = `${req.protocol}://${req.get('host')}/?id=${presentationId}`;
    const fullscreenUrl = `${viewUrl}&fullscreen=true`;

    res.status(201).json({ presentationId, viewUrl, fullscreenUrl });

  } catch (error) {
    console.error('Erro grave no endpoint /api/presentation:', error);
    res.status(500).send('Erro interno do servidor.');
  }
});

apiRouter.get('/presentation/:id', async (req, res) => {
  console.log(`Recebida requisição para a apresentação ID: ${req.params.id}`);
  try {
    const docId = req.params.id;
    const doc = await firestore.collection('presentations').doc(docId).get();
    if (!doc.exists) {
      return res.status(404).json({ error: 'Apresentação não encontrada.' });
    }
    res.status(200).json(doc.data());
  } catch (error) {
    console.error('Erro ao buscar apresentação:', error);
    res.status(500).json({ error: 'Falha ao buscar a apresentação.' });
  }
});


app.use('/api', apiRouter);

const staticFilesPath = path.join(__dirname, 'dist');
app.use(express.static(staticFilesPath));

app.get('*', (req, res) => {
  res.sendFile(path.join(staticFilesPath, 'index.html'));
});

app.listen(port, () => {
  console.log(`Servidor ouvindo na porta ${port}`);
});