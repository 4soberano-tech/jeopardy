"use strict";

const express = require("express");
const cors = require("cors");
const path = require("path");

const mongoose = require("mongoose");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor corriendo en puerto ${PORT}`);
});

mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("Conectado a MongoDB");
    })
    .catch((err) => {
        console.error("Error al conectar a MongoDB:", err.message);
    });

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, "app/views")));

const viewsRouter = require("./app/routes/views");
app.use(viewsRouter); 

const router = require("./app/controllers/router"); 
app.use(router);

// Manejo de rutas no encontradas
app.use((req, res) => {
    // Si la petición es a la API, devuelve JSON
    if (req.path.startsWith('/game') || 
        req.path.startsWith('/auth') || 
        req.path.startsWith('/admin') || 
        req.path.startsWith('/history')) {
        return res.status(404).json({ error: "Ruta no encontrada" });
    }
    
    // Si es una página web, devuelve el HTML de error
    res.status(404).sendFile(path.join(__dirname, 'app', 'views', '404.html'));
});

app.listen(PORT, () => {
    console.log(`Jeopardy app listening on port ${PORT}`);
});
