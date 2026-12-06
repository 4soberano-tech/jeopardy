"use strict";

const Category = require('../models/Category');
const Question = require('../models/Question');
const Respuesta = require('../models/Respuesta');

// CATEGORÍAS

async function getCategories() {
    return await Category.find();
}

async function getCategoryById(categoryId) {
    return await Category.findById(categoryId);
}

async function addCategory(nombre) {
    return await Category.create({ nombre });
}

async function updateCategory(categoryId, updatedData) {
    return await Category.findByIdAndUpdate(categoryId, updatedData, { returnDocument: 'after' });
}

async function deleteCategory(categoryId) {
    // Encontrar preguntas de esta categoría
    const preguntas = await Question.find({ categoria: categoryId });
    const questionIds = preguntas.map(q => q._id);
    
    // Borrar respuestas de esas preguntas
    await Respuesta.deleteMany({ pregunta: { $in: questionIds } });
    
    // Borrar preguntas
    await Question.deleteMany({ categoria: categoryId });
    
    // Borrar categoría
    return await Category.findByIdAndDelete(categoryId);
}

// PREGUNTAS Y TABLERO

function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

async function getBoard() {
    const categorias = await Category.find();
    const board = [];
    const puntosNiveles = [100, 200, 300, 400, 500];

    for (let cat of categorias) {
        const preguntas = await Question.find({ categoria: cat._id });
        const preguntasCompletas = [];

        // Agrupar por puntos y elegir 1 al azar por nivel
        const porPuntos = {};
        for (let preg of preguntas) {
            if (!porPuntos[preg.puntos]) porPuntos[preg.puntos] = [];
            porPuntos[preg.puntos].push(preg);
        }

        const elegidas = [];
        const idsElegidos = new Set();
        for (let puntos of puntosNiveles) {
            const grupo = porPuntos[puntos] || [];
            if (grupo.length > 0) {
                const elegida = grupo[Math.floor(Math.random() * grupo.length)];
                elegidas.push(elegida);
                idsElegidos.add(String(elegida._id));
            }
        }

        // Si faltan niveles, rellenar con preguntas aleatorias restantes
        if (elegidas.length < 5) {
            const restantes = shuffle(preguntas.filter(p => !idsElegidos.has(String(p._id))));
            while (elegidas.length < 5 && restantes.length > 0) {
                elegidas.push(restantes.pop());
            }
        }

        for (let preg of shuffle(elegidas)) {
            // Construir el objeto sin exponer la respuesta correcta
            preguntasCompletas.push({
                id: preg._id,
                texto: preg.texto,
                categoria: preg.categoria,
                dificultad: preg.dificultad,
                puntos: preg.puntos,
                isRevealed: preg.isRevealed
            });
        }

        // Construir
        board.push({
            id: cat._id,
            nombre: cat.nombre,
            questions: preguntasCompletas
        });
    }

    // Orden aleatorio de categorías para que cada partida varíe
    return shuffle(board);
}

async function getQuestionById(questionId) {
    const pregunta = await Question.findById(questionId);
    if (!pregunta) return undefined;

    return {
        id: pregunta._id,
        texto: pregunta.texto,
        categoria: pregunta.categoria,
        dificultad: pregunta.dificultad,
        puntos: pregunta.puntos,
        isRevealed: pregunta.isRevealed
    };
}

async function addQuestion(categoryId, questionData, answerText) {
    // Crear pregunta
    const newQuestion = await Question.create({
        texto: questionData.texto,
        categoria: categoryId,
        dificultad: questionData.dificultad,
        puntos: questionData.puntos
    });

    // Crear respuesta
    await Respuesta.create({
        texto: answerText,
        pregunta: newQuestion._id,
        correcta: true
    });

    return newQuestion;
}

async function updateQuestion(questionId, updatedData) {
    // 'runValidators: true' es para que respete el enum y otras reglas
    return await Question.findByIdAndUpdate(questionId, updatedData, { 
        returnDocument: 'after', 
        runValidators: true 
    });
}

async function deleteQuestion(questionId) {
    await Respuesta.deleteMany({ pregunta: questionId });
    return await Question.findByIdAndDelete(questionId);
}

async function markQuestionAsRevealed(questionId) {
    return await Question.findByIdAndUpdate(questionId, { isRevealed: true }, { returnDocument: 'after' });
}

// Función auxiliar para quitar acentos y pasar a minúsculas
function normalizarTexto(texto) {
    return String(texto)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // Quita acentos
        .replace(/\s+/g, " ") // Colapsa espacios múltiples
        .trim();
}

// Validar la respuesta de un usuario
async function checkAnswer(questionId, userAnswer) {
    const question = await Question.findById(questionId);
    if (!question) {
        throw new Error('Pregunta no encontrada');
    }

    // Buscar la respuesta correcta en la colección Respuesta
    const respCorrecta = await Respuesta.findOne({ pregunta: question._id, correcta: true });
    
    if (!respCorrecta) {
        throw new Error('La pregunta no tiene una respuesta correcta registrada');
    }

    const respuestaCorrecta = normalizarTexto(respCorrecta.texto);
    const respuestaUsuario = normalizarTexto(userAnswer);

    const esCorrecta = respuestaCorrecta === respuestaUsuario;

    return {
        correct: esCorrecta,
        correctAnswer: respCorrecta.texto // Regresamos la original para mostrarla si falla
    };
}

// Crear categoría
async function createCategory(nombre) {
    const Category = require('../models/Category');
    const existing = await Category.findOne({ nombre });
    if (existing) {
        const error = new Error('Ya existe una categoría con ese nombre.');
        error.status = 400;
        throw error;
    }
    return await Category.create({ nombre });
}

// Eliminar categoría
async function deleteCategory(id) {
    const Category = require('../models/Category');
    const Question = require('../models/Question');
    
    // Eliminar preguntas de esa categoría
    await Question.deleteMany({ categoria: id });
    await Category.findByIdAndDelete(id);
}

// Crear pregunta y respuestas
async function createQuestion({ categoria, texto, puntos, dificultad, respuestas }) {
    const Question = require('../models/Question');
    const Category = require('../models/Category');
    const Respuesta = require('../models/Respuesta');

    const cat = await Category.findOne({ nombre: categoria });
    if (!cat) {
        const error = new Error('Categoría no encontrada.');
        error.status = 404;
        throw error;
    }

    
    const preguntaExistente = await Question.findOne({ 
        categoria: cat._id, 
        texto: texto.trim() 
    });

    if (preguntaExistente) {
        const error = new Error('Ya existe una pregunta con ese texto en esta categoría.');
        error.status = 409; // 409 = Conflict (recurso duplicado)
        throw error;
    }

    // Crear la pregunta
    const nuevaPregunta = await Question.create({
        texto: texto.trim(),
        categoria: cat._id,
        dificultad,
        puntos
    });

    // Crear las respuestas
    if (respuestas && respuestas.length > 0) {
        const respuestasDocs = respuestas.map(r => ({
            pregunta: nuevaPregunta._id,
            texto: r.texto.trim(),
            correcta: r.correcta
        }));
        await Respuesta.insertMany(respuestasDocs);
    }

    return nuevaPregunta;
}

// Eliminar pregunta y sus respuestas
async function deleteQuestion(id) {
    const Question = require('../models/Question');
    const Respuesta = require('../models/Respuesta');

    // Borrar todas las respuestas asociadas a esta pregunta
    await Respuesta.deleteMany({ pregunta: id });
    
    // Borrar la pregunta
    await Question.findByIdAndDelete(id);
}

module.exports = {
    getCategories, getCategoryById, addCategory, updateCategory, deleteCategory,
    getBoard, getQuestionById, addQuestion, 
    updateQuestion, deleteQuestion, markQuestionAsRevealed, checkAnswer, createCategory, deleteCategory, createQuestion, deleteQuestion 
};