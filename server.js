const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const path = require('path');
const app = express();

// Configuración de la base de datos
const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3307,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '', 
    database: process.env.DB_NAME || 'platinumgym' 
});

db.connect((err) => {
    if (err) {
        console.error('¡Error al conectar a la base de datos!', err);
    } else {
        console.log('¡Conexión exitosa a la base de datos platinumgym!');
    }
});

app.use(bodyParser.json());
// Servir archivos estáticos como CSS, imágenes y JS de la carpeta
app.use(express.static(path.join(__dirname, './')));

// --- RUTA PRINCIPAL (Para que cargue el index.html en Vercel) ---
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// --- RUTA DE REGISTRO INTELIGENTE ---
app.post('/register', (req, res) => {
    const nombre = req.body.nombre || req.body.cardNameInput || 'Cliente';
    const correo = req.body.correo ? req.body.correo.trim().toLowerCase() : '';
    const telefono = req.body.telefono && req.body.telefono.trim() !== '' ? req.body.telefono : null;
    const edad = req.body.edad && !isNaN(req.body.edad) ? parseInt(req.body.edad) : null;
    const peso = req.body.peso && !isNaN(req.body.peso) ? parseFloat(req.body.peso) : null;
    const altura = req.body.altura && !isNaN(req.body.altura) ? parseFloat(req.body.altura) : null;
    const plan = req.body.plan || req.body.membershipPlan || 'steel';
    
    if (!correo) {
        return res.status(400).json({ message: "El correo electrónico es obligatorio." });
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

    db.query(sqlQuery, [nombre, correo, telefono, edad, peso, altura, plan], (err) => {
        if (err) {
            console.error("Error SQL en Registro:", err);
            return res.status(500).json({ message: "Error al registrar usuario en la base de datos" });
        }
        return res.json({ message: "Registro exitoso" });
    });
});

// Para local corre en el 3000, para Vercel exportamos app
if (process.env.NODE_ENV !== 'production') {
    app.listen(3000, () => {
        console.log("Servidor corriendo en http://localhost:3000");
    });
}

module.exports = app;