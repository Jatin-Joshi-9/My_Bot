const express = require('express');
const { Pool } = require('pg');
const fetch = require('node-fetch');
const cors = require('cors');

const app = express();
const port = 3000;

app.use(cors()); // Enable Cross-Origin Resource Sharing
app.use(express.json()); // Correctly use the express.json middleware

// --- Database Connection ---
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// --- Create table if it doesn't exist ---
const initDb = async () => {
  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS messages (
      id SERIAL PRIMARY KEY,
      sender VARCHAR(10) NOT NULL,
      content TEXT NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `;
  try {
    // Add a retry mechanism for the initial database connection
    let connected = false;
    let attempts = 5;
    while (attempts > 0 && !connected) {
        try {
            await pool.query('SELECT NOW()');
            connected = true;
        } catch (err) {
            console.log(`Database connection failed. Retrying in 5 seconds... (${attempts-1} attempts left)`);
            attempts--;
            await new Promise(res => setTimeout(res, 5000));
        }
    }
    if (!connected) {
        throw new Error("Could not connect to the database after several attempts.");
    }
    await pool.query(createTableQuery);
    console.log("Database initialized, 'messages' table is ready.");
  } catch (err) {
    console.error("Error initializing database:", err);
    process.exit(1); // Exit if DB initialization fails
  }
};

// --- API Endpoints ---

// Endpoint to clear chat history
app.post('/clear', async (req, res) => {
    try {
        await pool.query('TRUNCATE TABLE messages');
        console.log('Chat history cleared.');
        res.status(200).send('History cleared');
    } catch (err) {
        console.error("Error clearing history:", err);
        res.status(500).json({ error: 'Failed to clear history' });
    }
});


// Endpoint to handle new chat messages and commands
app.post('/chat', async (req, res) => {
  const userMessage = req.body.message;
  if (!userMessage) {
    return res.status(400).json({ error: 'Message is required' });
  }

  try {
    // Get full chat history for context
    const historyResult = await pool.query('SELECT sender, content FROM messages ORDER BY created_at ASC');
    const chatHistory = historyResult.rows.map(row => ({
        role: row.sender === 'user' ? 'user' : 'model',
        parts: [{ text: row.content }]
    }));

    let prompt;
    let isCommand = false;

    // Handle special commands
    if (userMessage.startsWith('/system ')) {
        isCommand = true;
        const command = userMessage.substring(8);
        prompt = `Simulate the output of this system command in a fictional terminal: "${command}". Provide only the simulated output, without any additional explanation.`;
    } else if (userMessage.startsWith('/code ')) {
        isCommand = true;
        const codeQuery = userMessage.substring(6);
        prompt = `You are a coding assistant. The user wants to: "${codeQuery}". Generate or explain the code as requested. Format the code in a markdown block.`;
    } else if (userMessage === '/summarize') {
        isCommand = true;
        const conversation = chatHistory.map(m => `${m.role}: ${m.parts[0].text}`).join('\n');
        prompt = `Summarize the following conversation concisely:\n\n${conversation}`;
    } else {
        // Regular chat message
        prompt = userMessage;
    }
    
    // For regular messages, save the user's message to the DB
    if (!isCommand) {
        await pool.query('INSERT INTO messages (sender, content) VALUES ($1, $2)', ['user', userMessage]);
    }

    // Add the current prompt to the history for the API call
    chatHistory.push({ role: 'user', parts: [{ text: prompt }] });
    
    // Call Gemini API
    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (!geminiApiKey) {
        throw new Error("GEMINI_API_KEY is not set.");
    }
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${geminiApiKey}`;
    const payload = { contents: chatHistory };

    const geminiResponse = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    if (!geminiResponse.ok) {
        const errorBody = await geminiResponse.text();
        console.error("Gemini API Error:", errorBody);
        throw new Error(`Failed to fetch from Gemini API. Status: ${geminiResponse.status}`);
    }

    const result = await geminiResponse.json();
    const botMessage = result.candidates[0].content.parts[0].text;

    // Save bot's response to DB, but not for summary command
    if (userMessage !== '/summarize') {
        // Also save the user's command message if it was a command
        if (isCommand) {
             await pool.query('INSERT INTO messages (sender, content) VALUES ($1, $2)', ['user', userMessage]);
        }
        await pool.query('INSERT INTO messages (sender, content) VALUES ($1, $2)', ['bot', botMessage]);
    }

    // Send bot message back to frontend
    res.json({ reply: botMessage });

  } catch (err) {
    console.error("Error in /chat endpoint:", err.message);
    res.status(500).json({ error: "I'm having trouble connecting right now." });
  }
});

app.listen(port, () => {
  console.log(`Backend server listening at http://localhost:${port}`);
  initDb();
});