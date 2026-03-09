// backend/games.js
import dotenv from "dotenv";
dotenv.config();

import { query } from "./db.js";
import OpenAI from "openai";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const games = {};

export const selectRandomWord = async (category, subcategory) => {
    let sql = "SELECT word FROM words WHERE category = $1";
    const params = [category];

    if (subcategory) {
        sql += " AND subcategory = $2";
        params.push(subcategory);
    }

    sql += " ORDER BY RANDOM() LIMIT 1";

    const result = await query(sql, params);

    if (!result.rows[0]) {
        throw new Error(`No word found for category "${category}"`);
    }

    return result.rows[0].word;
};

export const createGame = async (sessionId, category, subcategory) => {
    const word = await selectRandomWord(category, subcategory);
    games[sessionId] = { word, history: [] };
    return games[sessionId];
};

export const getGame = (sessionId) => games[sessionId];

export const addHistory = (sessionId, question, answer) => {
    if (!games[sessionId]) return;
    games[sessionId].history.push({ question, answer });
};

export const generateAIAnswer = async (question, targetWord) => {
    const prompt = `Target word: "${targetWord}" Answer the following user question with only "Yes", "No", or "Maybe": "${question}"`;

    const response = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0,
    });

    return response.choices[0].message.content.trim();
};

export const checkGuess = (sessionId, guess) => {
    const game = getGame(sessionId);

    if (!game) {
        throw new Error("Session not found");
    }

    const targetWord = game.word.toLowerCase().trim();
    const userGuess = guess.toLowerCase().trim();

    const correct = targetWord === userGuess;

    return { correct, word: game.word };
};

