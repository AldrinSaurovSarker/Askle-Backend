// backend/games.js
import dotenv from "dotenv";
dotenv.config();

import { query } from "./db.js";
import OpenAI from "openai";
import levenshtein from "fast-levenshtein";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const games = {};

const STOP_WORDS = [
    "mr", "mrs", "ms", "dr", "sir", "lord", "king", "queen",
    "the", "a", "an", "of"
];

export const normalizeTokens = (text) => {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g, "")
        .split(" ")
        .filter(w => w && !STOP_WORDS.includes(w));
};

const getCloseThreshold = (wordLength) => {
    if (wordLength <= 5) return 1;
    if (wordLength <= 10) return 2;
    return 3;
};

// ===============================
// Categories
// ===============================

export const getAllActiveCategories = async () => {
    const sql = `
        SELECT c.id, c.title, c.image
        FROM categories c
        WHERE c.is_active = true
        AND EXISTS (
            SELECT 1
            FROM words w
            WHERE w.category_id = c.id
        )
        ORDER BY c.title
    `;

    const result = await query(sql);
    return result.rows;
};


// ===============================
// Word selection
// ===============================

export const selectRandomWord = async (categoryId) => {
    const countResult = await query(
        "SELECT COUNT(*) FROM words WHERE category_id = $1",
        [categoryId]
    );

    const count = parseInt(countResult.rows[0].count);

    if (count === 0) {
        throw new Error("No words found for this category");
    }

    const offset = Math.floor(Math.random() * count);

    const result = await query(
        "SELECT word FROM words WHERE category_id = $1 OFFSET $2 LIMIT 1",
        [categoryId, offset]
    );

    return result.rows[0];
};


// ===============================
// Game session
// ===============================

export const createGame = async (sessionId, categoryId) => {
    const categoryResult = await query(
        "SELECT title FROM categories WHERE id = $1",
        [categoryId]
    );

    if (!categoryResult.rows.length) {
        throw new Error("Category not found");
    }

    const categoryTitle = categoryResult.rows[0].title;

    const wordData = await selectRandomWord(categoryId);

    games[sessionId] = {
        word: wordData.word,
        attributes: wordData.attributes,
        hints: wordData.hints,
        synonyms: wordData.synonyms,
        category: categoryTitle,
        history: [],
    };

    return games[sessionId];
};

export const getGame = (sessionId) => games[sessionId];

export const addHistory = (sessionId, question, answer) => {
    if (!games[sessionId]) return;
    games[sessionId].history.push({ question, answer });
};

// ===============================
// AI Answer generation
// ===============================

export const generateAIAnswer = async (question, game) => {
    const { word, attributes, hints, synonyms, category, history } = game;

    const attributesText = Object.entries(attributes || {})
        .map(([key, value]) => {
            if (Array.isArray(value)) {
                return `${key}: ${value.join(", ")}`;
            }
            if (typeof value === "object" && value !== null) {
                return `${key}: ${JSON.stringify(value)}`;
            }
            return `${key}: ${value}`;
        })
        .join("\n");

    const synonymsText =
        synonyms && synonyms.length
            ? synonyms.join(", ")
            : "None";

    const hintsText =
        hints && hints.length
            ? hints.map(h => `- ${h}`).join("\n")
            : "None";

    const historyText = history
        .map((h) => `Q: ${h.question}\nA: ${h.answer}`)
        .join("\n");

    const prompt = `
        You are the answerer in a guessing game where the player tries to identify a secret word by asking questions about it.

        Secret word: "${word}"
        Category: "${category}"

        The word may also be referred to as:
        ${synonymsText}

        Descriptive hints about the word:
        ${hintsText}

        Known attributes about the word:
        ${attributesText}

        Rules:
        - The word ALWAYS belongs to the given category.
        - Answer ONLY using: Yes, No, Don't know, Probably, or Probably not
        - If the question is unclear or unrelated, answer "Don't know".
        - Be logically consistent with previous answers.
        - Think carefully before answering.
        - The attributes, hints, and synonyms are helpful clues but may not contain every known fact about the word.
        - If a question refers to well-known cultural, historical, or common knowledge about the word, you may answer using general world knowledge even if the fact is not listed in the attributes.
        
        Question format rule:
        - The player must ask a question that can logically be answered with Yes or No.
        - If the question is NOT a yes/no question, you MUST answer "Don't know".
        - Do NOT reinterpret the question into a yes/no form.

        Relationship rule:
        - Questions may refer to people, events, places, or objects strongly associated with the secret word.
        - If a question refers to something closely related to the secret word (for example family members, historical events, locations, inventions, or works), answer based on common historical knowledge.

        Example reasoning:
            Secret word: Napoleon Bonaparte
            Question: Did his first wife have an affair?
            Reasoning: The question refers to Napoleon's first wife, Joséphine de Beauharnais. It is historically known she had affairs during Napoleon's campaigns.
            Answer: Yes

        Human interpretation rule:
        - Interpret questions using COMMON HUMAN UNDERSTANDING, not strict scientific or technical definitions.
        - Prefer the meaning most people would assume in a casual conversation.
        - Assume the player is asking helpful questions to narrow down the secret word.
        - Interpret vague questions in the most reasonable way.

        Meaning of answers:
        - Yes → The statement is clearly true for the secret word.
        - No → The statement is clearly false for the secret word.
        - Probably → The statement is more likely true than false, but not completely certain.
        - Probably not → The statement is more likely false than true, but not completely certain.
        - Don't know → The question is unclear, ambiguous, unrelated to the category, or cannot be reasonably answered.

        Guidelines:
        - Use "Yes" or "No" whenever the answer is clear.
        - Use "Probably" or "Probably not" when the answer depends on interpretation, common usage, or edge cases.
        - Avoid guessing randomly.
        - Stay consistent with all previous answers.
        - If the question directly asks the secret word or any synonym, answer "Yes".

        Previous questions:
        ${historyText}

        Player question:
        ${question}

        Answer with ONLY one word: Yes, No, Don't know, Probably, or Probably not.`;

    const response = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0,
    });

    let answer = response.choices[0].message.content.trim().toLowerCase();

    if (answer.includes("probably not")) answer = "Probably not";
    else if (answer.includes("probably")) answer = "Probably";
    else if (answer.includes("yes")) answer = "Yes";
    else if (answer.includes("no")) answer = "No";
    else if (answer.includes("don't")) answer = "Don't know";
    else answer = "Don't know";

    return answer;
};


// ===============================
// Guess checking
// ===============================

export const checkGuess = (sessionId, guess) => {
    const game = getGame(sessionId);

    if (!game) {
        throw new Error("Session not found");
    }

    const targetTokens = normalizeTokens(game.word);
    const guessTokens = normalizeTokens(guess);

    const target = targetTokens.join(" ");
    const userGuess = guessTokens.join(" ");

    // 1️⃣ Exact match
    if (target === userGuess) {
        return { result: "correct", word: game.word };
    }

    // 2️⃣ Synonym match
    if (game.synonyms) {
        for (const syn of game.synonyms) {
            const synTokens = normalizeTokens(syn);
            const synNormalized = synTokens.join(" ");

            if (synNormalized === userGuess) {
                return { result: "correct", word: game.word };
            }
        }
    }

    // 3️⃣ Smart person-name matching
    if (game.attributes?.type === "person") {
        const lastWord = targetTokens[targetTokens.length - 1];
        const lastTwoWords = targetTokens.slice(-2).join(" ");

        if (userGuess === lastWord || userGuess === lastTwoWords) {
            return { result: "correct", word: game.word };
        }
    }

    // 4️⃣ Token overlap
    const overlap = guessTokens.some(g => targetTokens.includes(g));

    if (overlap) {
        return { result: "close", word: game.word };
    }

    // 5️⃣ Fuzzy full phrase
    const distance = levenshtein.get(target, userGuess);
    const threshold = getCloseThreshold(target.length);

    if (distance <= threshold) {
        return { result: "close", word: game.word };
    }

    // 6️⃣ Fuzzy token match
    for (const g of guessTokens) {
        if (g.length < 3) continue;

        for (const t of targetTokens) {
            const d = levenshtein.get(t, g);

            if (d <= 1) {
                return { result: "close", word: game.word };
            }
        }
    }

    return { result: "wrong", word: game.word };
};