// backend/server.js
import express from "express";
import cors from "cors";

import { createGame, getGame, addHistory, generateAIAnswer, checkGuess } from "./games.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// backend/server.js
app.post("/api/start", async (req, res) => {
    const { category, subcategory } = req.body;

    if (!category) {
        return res.status(400).json({ error: "Category is required" });
    }

    try {
        const sessionId = crypto.randomUUID();
        const game = await createGame(sessionId, category, subcategory);
        res.json({ sessionId, category: game.word });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

app.post("/api/ask", async (req, res) => {
    const { question, sessionId, category } = req.body;

    if (!question) return res.status(400).json({ error: "Question is required" });
    if (!sessionId) return res.status(400).json({ error: "Session ID required" });
    if (!category) return res.status(400).json({ error: "Category required" });

    let game = getGame(sessionId);

    if (!game) {
        try {
            game = await createGame(sessionId, category);
        } catch (err) {
            return res.status(400).json({ error: err.message });
        }
    }

    const targetWord = game.word.toLowerCase();

    let answer;
    if (process.env.USE_AI === "true") {
        answer = await generateAIAnswer(question, targetWord);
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
        res.json({ correctGuess: result.correct, word: result.correct ? result.word : undefined });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));