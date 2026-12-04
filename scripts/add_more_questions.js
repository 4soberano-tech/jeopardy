"use strict";
// Agrega las preguntas nuevas del banco ampliado SIN borrar la base de datos.
// Uso: MONGO_URI=... node scripts/add_more_questions.js
// Lee app/data/preguntas.json y respuestas.json, e inserta solo las preguntas
// cuyo texto aún no exista en la categoría correspondiente.

const mongoose = require('mongoose');
require('dotenv').config();
const fs = require('fs');
const path = require('path');

const Category = require('../app/models/Category');
const Question = require('../app/models/Question');
const Respuesta = require('../app/models/Respuesta');

async function run() {
    if (!process.env.MONGO_URI) {
        console.error('Falta MONGO_URI en .env');
        process.exit(1);
    }
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Conectado a MongoDB');

    const catsData = JSON.parse(fs.readFileSync(path.join(__dirname, '../app/data/categorias.json'), 'utf8'));
    const questsData = JSON.parse(fs.readFileSync(path.join(__dirname, '../app/data/preguntas.json'), 'utf8'));
    const ansData = JSON.parse(fs.readFileSync(path.join(__dirname, '../app/data/respuestas.json'), 'utf8'));

    // Mapa nombre de categoría -> ObjectId en BD (busca por nombre, no por id viejo)
    const catByName = {};
    for (const cat of catsData) {
        let doc = await Category.findOne({ nombre: cat.nombre });
        if (!doc) {
            doc = await Category.create({ nombre: cat.nombre });
            console.log(`Categoría creada: ${cat.nombre}`);
        }
        catByName[cat.nombre] = doc;
        catByName[cat.id] = doc;
    }

    const ansByPregunta = {};
    for (const r of ansData) {
        if (!ansByPregunta[r.preguntaId]) ansByPregunta[r.preguntaId] = [];
        ansByPregunta[r.preguntaId].push(r);
    }

    let creadas = 0;
    let omitidas = 0;
    for (const q of questsData) {
        const oldCatId = q.categoriaId || q.categoria;
        const catDoc = catByName[oldCatId];
        if (!catDoc) {
            console.warn(`Categoría no encontrada para: "${q.texto}"`);
            continue;
        }
        const existente = await Question.findOne({ categoria: catDoc._id, texto: q.texto.trim() });
        if (existente) {
            omitidas++;
            continue;
        }
        const nueva = await Question.create({
            texto: q.texto.trim(),
            categoria: catDoc._id,
            dificultad: q.dificultad.toLowerCase().replace('í', 'i').replace('á', 'a'),
            puntos: q.puntos,
            isRevealed: q.isRevealed || false
        });
        const respuestas = ansByPregunta[q.id] || [];
        for (const r of respuestas) {
            await Respuesta.create({
                texto: r.texto,
                pregunta: nueva._id,
                correcta: r.correcta
            });
        }
        creadas++;
        console.log(`+ ${catDoc.nombre} ${q.puntos}: ${q.texto}`);
    }

    console.log(`Listo. Preguntas creadas: ${creadas}, omitidas (ya existían): ${omitidas}`);
    await mongoose.disconnect();
}

run().catch((err) => {
    console.error('Error:', err);
    process.exit(1);
});
