// backend/server.js
import express from "express";
import cors from "cors";
import knexConfig from "./knexfile.js";
import knex from "knex";
import crypto from "crypto";

import { createGame, getGame, addHistory, generateAIAnswer, checkGuess, getAllActiveCategories } from "./games.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const db = knex(knexConfig.development);
await db.migrate.latest();

// backend/server.js
app.get("/api/categories", async (req, res) => {
    try {
        const categories = await getAllActiveCategories();
        res.json({ categories: categories });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

app.post("/api/start", async (req, res) => {
    const { categoryId, subcategory } = req.body;

    if (!categoryId) {
        return res.status(400).json({ error: "Category is required" });
    }

    try {
        const sessionId = crypto.randomUUID();
        const game = await createGame(sessionId, categoryId, subcategory);

        if (game) res.json({ sessionId });
        else throw new error(`Couldn't create game session`)
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

app.post("/api/ask", async (req, res) => {
    const { question, sessionId, categoryId } = req.body;

    if (!question) return res.status(400).json({ error: "Question is required" });
    if (!sessionId) return res.status(400).json({ error: "Session ID required" });
    if (!categoryId) return res.status(400).json({ error: "Category required" });

    let game = getGame(sessionId);

    if (!game) {
        try {
            game = await createGame(sessionId, categoryId);
        } catch (err) {
            return res.status(400).json({ error: err.message });
        }
    }

    const targetWord = game.word.toLowerCase();

    let answer;
    if (process.env.USE_AI === "true") {
        answer = await generateAIAnswer(question, game);
    } else {
        // answer = generateAnswer(question, targetWord);
    }

    addHistory(sessionId, question, answer);
    res.json({ answer });
});

app.post("/api/guess", (req, res) => {
    const { sessionId, guess } = req.body;

    if (!sessionId || !guess) {
        return res.status(400).json({ error: "sessionId and guess are required" });
    }

    try {
        const result = checkGuess(sessionId, guess);
        res.json({ result: result.result, word: result.result == 'correct' ? result.word : undefined });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));