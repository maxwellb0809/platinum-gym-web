require('dotenv').config();
const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const path = require('path');
const PDFDocument = require('pdfkit');
const {
    BlobServiceClient,
    generateBlobSASQueryParameters,
    BlobSASPermissions,
    StorageSharedKeyCredential
} = require('@azure/storage-blob');

const app = express();

// Configuración de la base de datos (Pool para evitar conexiones colgadas)
const hasDbConfig = Boolean(process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME);
const dbPool = hasDbConfig
    ? mysql.createPool({
          host: process.env.DB_HOST,
          port: Number(process.env.DB_PORT || 3307),
          user: process.env.DB_USER,
          password: process.env.DB_PASSWORD || '',
          database: process.env.DB_NAME,
          waitForConnections: true,
          connectionLimit: 4,
          connectTimeout: 4000
      })
    : null;

let dbConnected = false;

if (dbPool) {
    dbPool.getConnection((err, connection) => {
        if (err) {
            dbConnected = false;
            console.error(
                '¡Error al conectar a la base de datos! (El flujo de Azure seguirá disponible):',
                err.code || err.message
            );
        } else {
            dbConnected = true;
            connection.release();
            console.log('¡Conexión exitosa a la base de datos platinumgym!');
        }
    });
} else {
    console.warn('Advertencia: variables DB_* no configuradas; el flujo de Azure seguirá disponible.');
}

// Configuración de Azure Blob Storage
const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
const containerName = process.env.AZURE_CONTAINER_NAME || 'recibos';

let blobServiceClient = null;
let containerClient = null;
let sharedKeyCredential = null;

if (connectionString) {
    blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
    containerClient = blobServiceClient.getContainerClient(containerName);

    const accountNameMatch = connectionString.match(/AccountName=([^;]+)/i);
    const accountKeyMatch = connectionString.match(/AccountKey=([^;]+)/i);

    if (accountNameMatch && accountKeyMatch) {
        sharedKeyCredential = new StorageSharedKeyCredential(
            accountNameMatch[1],
            accountKeyMatch[1]
        );
    }
} else {
    console.warn('Advertencia: AZURE_STORAGE_CONNECTION_STRING no está definida en el entorno');
}

// Helper: sanitizar correo para usarlo como nombre de archivo PDF en Blob Storage
function buildReceiptBlobName(correo) {
    const safeEmail = correo.replace(/[^a-zA-Z0-9._-]/g, '_');
    return `recibo-${safeEmail}.pdf`;
}

// Helper: generar recibo en PDF como Buffer en memoria
function generateReceiptPdfBuffer(data) {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ margin: 50 });
        const chunks = [];

        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', (err) => reject(err));

        doc.fontSize(22).text('PLATINUM GYM', { align: 'center' });
        doc.fontSize(12).text('Comprobante Oficial de Membresía', { align: 'center' });
        doc.moveDown(1.5);

        doc.fontSize(11).text(`Fecha de emisión: ${new Date().toISOString().split('T')[0]}`);
        doc.text(`Nombre: ${data.nombre}`);
        doc.text(`Correo electrónico: ${data.correo}`);
        doc.text(`Teléfono: ${data.telefono || 'No especificado'}`);
        doc.text(`Plan seleccionado: ${String(data.plan).toUpperCase()}`);

        if (data.edad) doc.text(`Edad: ${data.edad}`);
        if (data.peso) doc.text(`Peso: ${data.peso} lb`);
        if (data.altura) doc.text(`Altura: ${data.altura} m`);

        doc.moveDown(2);
        doc.fontSize(10).text('¡Gracias por entrenar con Platinum Gym!', { align: 'center' });

        doc.end();
    });
}

// Helper: subir buffer PDF a Azure Blob Storage
async function uploadReceiptToAzure(blobName, pdfBuffer) {
    if (!containerClient) {
        throw new Error('Cliente de Azure Blob Storage no inicializado');
    }

    const blockBlobClient = containerClient.getBlockBlobClient(blobName);
    await blockBlobClient.uploadData(pdfBuffer, {
        blobHTTPHeaders: {
            blobContentType: 'application/pdf'
        }
    });

    return blockBlobClient.url;
}

// Helper: generar URL con SAS Token temporal de solo lectura
function generateReadSasUrl(blobName, minutesValid = 15) {
    if (!containerClient || !sharedKeyCredential) {
        throw new Error('Credenciales de Azure no configuradas para generar SAS');
    }

    const blockBlobClient = containerClient.getBlockBlobClient(blobName);
    const startsOn = new Date();
    const expiresOn = new Date(startsOn.getTime() + minutesValid * 60 * 1000);

    const sasToken = generateBlobSASQueryParameters(
        {
            containerName,
            blobName,
            permissions: BlobSASPermissions.parse('r'), // Solo lectura
            startsOn,
            expiresOn
        },
        sharedKeyCredential
    ).toString();

    return `${blockBlobClient.url}?${sasToken}`;
}

// Helper: intentar guardar en MySQL sin bloquear Azure si no hay conexión disponible
function trySaveUserToSql(sqlQuery, params) {
    return new Promise((resolve) => {
        if (!dbPool || !dbConnected) {
            return resolve({ saved: false, reason: 'Sin conexión activa a MySQL' });
        }

        dbPool.query(sqlQuery, params, (err) => {
            if (err) {
                console.error('Error SQL en Registro:', err);
                return resolve({ saved: false, reason: err.message });
            }
            return resolve({ saved: true });
        });
    });
}

app.use(bodyParser.json());
// Servir archivos estáticos como CSS, imágenes y JS de la carpeta
app.use(express.static(__dirname));

// --- RUTA DE SALUD (HEALTH CHECK) ---
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        dbConnected,
        azureConfigured: Boolean(containerClient && sharedKeyCredential),
        container: containerName
    });
});

// --- RUTA PRINCIPAL (Para que cargue el index.html en Vercel) ---
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// --- HANDLER COMPARTIDO DE REGISTRO + RECIBO PDF EN AZURE ---
async function handleRegister(req, res) {
    const nombre = req.body.nombre || req.body.cardNameInput || 'Cliente';
    const correo = req.body.correo ? String(req.body.correo).trim().toLowerCase() : '';
    const telefono =
        req.body.telefono && String(req.body.telefono).trim() !== ''
            ? String(req.body.telefono).trim()
            : null;
    const edad = req.body.edad && !isNaN(req.body.edad) ? parseInt(req.body.edad, 10) : null;
    const peso = req.body.peso && !isNaN(req.body.peso) ? parseFloat(req.body.peso) : null;
    const altura = req.body.altura && !isNaN(req.body.altura) ? parseFloat(req.body.altura) : null;
    const plan = req.body.plan || req.body.membershipPlan || 'steel';

    if (!correo) {
        return res.status(400).json({ message: 'El correo electrónico es obligatorio.' });
    }

    const sqlQuery = `
        INSERT INTO usuarios (nombre, correo, telefono, edad, peso, altura, plan, fecha_membresia) 
        VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_DATE)
        ON DUPLICATE KEY UPDATE 
        nombre = VALUES(nombre),
        telefono = VALUES(telefono),
        edad = VALUES(edad),
        peso = VALUES(peso),
        altura = VALUES(altura),
        plan = VALUES(plan),
        fecha_membresia = CURRENT_DATE
    `;

    const sqlResult = await trySaveUserToSql(sqlQuery, [
        nombre,
        correo,
        telefono,
        edad,
        peso,
        altura,
        plan
    ]);
    const blobName = buildReceiptBlobName(correo);

    try {
        const pdfBuffer = await generateReceiptPdfBuffer({
            nombre,
            correo,
            telefono,
            edad,
            peso,
            altura,
            plan
        });

        await uploadReceiptToAzure(blobName, pdfBuffer);
        const sasUrl = generateReadSasUrl(blobName, 15);

        return res.json({
            message: sqlResult.saved
                ? 'Registro exitoso en BD y recibo generado en Azure Blob Storage'
                : 'Recibo generado en Azure Blob Storage (sin conexión SQL activa en este entorno)',
            dbSaved: sqlResult.saved,
            blobName,
            reciboUrl: sasUrl
        });
    } catch (azureErr) {
        console.error('Error generando o subiendo recibo a Azure:', azureErr);

        if (sqlResult.saved) {
            return res.status(201).json({
                message: 'Registro exitoso en base de datos, pero falló la subida del recibo a Azure',
                dbSaved: true,
                error: azureErr.message
            });
        }

        return res.status(500).json({
            message: 'No se pudo registrar en BD ni subir el recibo a Azure',
            dbSaved: false,
            error: azureErr.message
        });
    }
}

app.post('/api/register', handleRegister);
app.post('/register', handleRegister);

// --- RUTA PARA OBTENER ENLACE TEMPORAL (SAS) DE UN RECIBO ---
app.get('/api/recibo', async (req, res) => {
    const correo = req.query.correo ? String(req.query.correo).trim().toLowerCase() : '';

    if (!correo) {
        return res.status(400).json({ message: 'Debes enviar el parámetro ?correo=' });
    }

    const blobName = buildReceiptBlobName(correo);

    try {
        if (!containerClient) {
            return res.status(500).json({ message: 'Azure Blob Storage no está configurado' });
        }

        const blockBlobClient = containerClient.getBlockBlobClient(blobName);
        const exists = await blockBlobClient.exists();

        if (!exists) {
            return res.status(404).json({ message: 'No se encontró un recibo para ese correo' });
        }

        const sasUrl = generateReadSasUrl(blobName, 15);
        return res.json({
            correo,
            blobName,
            expiresInMinutes: 15,
            reciboUrl: sasUrl
        });
    } catch (err) {
        console.error('Error generando SAS Token:', err);
        return res.status(500).json({ message: 'No se pudo generar el enlace seguro del recibo' });
    }
});

// Para local corre en el puerto configurado, para Vercel exportamos app
if (!process.env.VERCEL) {
    const port = Number(process.env.PORT || 3000);
    app.listen(port, () => {
        console.log(`Servidor corriendo en http://localhost:${port}`);
    });
}

module.exports = app;