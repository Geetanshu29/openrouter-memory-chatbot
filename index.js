require("dotenv").config();

const axios = require("axios");
const readline = require("readline");
const history = require("./history");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

// Maximum conversation turns to remember
const MAX_HISTORY = 10;

// ----------------------
// Fetch AI Response
// ----------------------
async function getAIResponse(messages) {
    const response = await axios.post(
        "https://openrouter.ai/api/v1/chat/completions",
        {
            model: "deepseek/deepseek-chat-v3-0324",
            messages: messages
        },
        {
            headers: {
                Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
                "Content-Type": "application/json"
            }
        }
    );

    return response.data.choices[0].message.content;
}

// ----------------------
// Chat Function
// ----------------------
async function chat(userMessage) {

    // Prevent empty input
    if (!userMessage.trim()) {
        console.log("\n❌ Please enter a valid message.");
        return;
    }

    // Store user message
    history.push({
        role: "user",
        content: userMessage
    });

    // Sliding Window
    // Remove oldest user + assistant pair
    if (history.length > MAX_HISTORY * 2 + 1) {
        history.splice(1, 2);
    }

    console.log("\n🤖 AI is thinking...\n");

    try {

        const aiResponse = await getAIResponse(history);

        console.log("AI:", aiResponse);

        // Store AI response
        history.push({
            role: "assistant",
            content: aiResponse
        });

        console.log(`\n📌 Messages Stored : ${history.length}`);

    } catch (err) {

        console.log("\n❌ Request Failed");

        if (err.response) {
            console.log(
                err.response.data.error?.message ||
                JSON.stringify(err.response.data, null, 2)
            );
        } else {
            console.log(err.message);
        }
    }
}

// ----------------------
// User Input Loop
// ----------------------
function ask() {

    rl.question("\nYou : ", async (message) => {

        message = message.trim();

        // Exit
        if (message.toLowerCase() === "exit") {

            console.log("\n👋 Goodbye!");
            rl.close();
            return;
        }

        // Clear Memory
        if (message.toLowerCase() === "clear") {

            history.splice(1);

            console.log("\n🗑 Conversation history cleared.");

            ask();
            return;
        }

        await chat(message);

        ask();

    });

}

// ----------------------
// Start
// ----------------------
console.clear();

console.log("======================================");
console.log("      OpenRouter Memory Chatbot");
console.log("======================================");
console.log("Commands:");
console.log("exit  -> Close chatbot");
console.log("clear -> Clear conversation memory");
console.log("======================================");

ask();