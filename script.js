document.addEventListener('DOMContentLoaded', function() {
    // --- Element Selectors ---
    const chatWindow = document.getElementById('chat-window');
    const userInput = document.getElementById('user-input');
    const sendBtn = document.getElementById('send-btn');
    const helpBtn = document.getElementById('help-btn');
    const summarizeBtn = document.getElementById('summarize-btn');
    const clearBtn = document.getElementById('clear-btn');
    const helpPanel = document.getElementById('help-panel');

    // --- Event Listeners ---
    helpBtn.addEventListener('click', () => helpPanel.classList.toggle('hidden'));
    clearBtn.addEventListener('click', clearChat);
    summarizeBtn.addEventListener('click', handleSummarize);
    sendBtn.addEventListener('click', handleSendMessage);
    userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleSendMessage();
    });

    // --- Main Functions ---

    /**
     * Clears all messages from the chat window and saves the action to the database.
     */
    async function clearChat() {
        addMessage('bot', 'Clearing session and history...', true);
        try {
            await fetch('http://localhost:3000/clear', { method: 'POST' });
            chatWindow.innerHTML = '';
            addMessage('bot', 'Console cleared. Ready for new commands.', true);
        } catch (error) {
            console.error("Failed to clear history on backend:", error);
            addMessage('bot', 'Error: Could not clear server history.', true);
        }
    }

    /**
     * Handles the summarize button click.
     */
    async function handleSummarize() {
        addMessage('user', '/summarize', true);
        showProcessing();
        const response = await getBotResponse('/summarize');
        hideProcessing();
        addMessage('bot', response);
    }

    /**
     * Handles sending a user message or command.
     */
    async function handleSendMessage() {
        const message = userInput.value.trim();
        if (!message) return;

        addMessage('user', message);
        userInput.value = '';
        
        showProcessing();
        const botResponse = await getBotResponse(message);
        hideProcessing();
        addMessage('bot', botResponse);
    }

    /**
     * Fetches a response from the backend for a given prompt/command.
     * @param {string} prompt - The user's input.
     * @returns {Promise<string>} The bot's response.
     */
    async function getBotResponse(prompt) {
        try {
            const response = await fetch('http://localhost:3000/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: prompt })
            });

            if (!response.ok) {
                const errorData = await response.json();
                return `Error: ${errorData.error || "An unknown server error occurred."}`;
            }

            const data = await response.json();
            return data.reply;

        } catch (error) {
            console.error("Connection error:", error);
            return "Error: Connection to backend failed. Is the server running?";
        }
    }

    // --- UI Helper Functions ---

    let processingDiv = null; // To keep track of the "Processing..." message

    function showProcessing() {
        if (processingDiv) return; // Already showing
        processingDiv = document.createElement('div');
        processingDiv.className = 'mb-4';
        processingDiv.innerHTML = `
            <div class="flex items-baseline">
                <span class="text-purple-400 mr-2">$</span>
                <p class="text-green-400 loading-dots">Processing</p>
            </div>
        `;
        chatWindow.appendChild(processingDiv);
        chatWindow.scrollTop = chatWindow.scrollHeight;
    }

    function hideProcessing() {
        if (processingDiv) {
            chatWindow.removeChild(processingDiv);
            processingDiv = null;
        }
    }

    /**
     * Adds a message to the chat window and formats it.
     * @param {string} sender - 'user' or 'bot'.
     * @param {string} message - The message content.
     * @param {boolean} isStatic - If true, disables the typing animation.
     */
    function addMessage(sender, message, isStatic = false) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'mb-4';
        
        if (sender === 'user') {
            messageDiv.innerHTML = `
                <div class="flex items-baseline">
                    <span class="text-purple-400 mr-2">></span>
                    <p class="text-green-400 break-words">${message}</p>
                </div>
            `;
        } else { // 'bot'
            const formattedMessage = formatCodeBlocks(message);
            const typingDuration = isStatic ? 0 : Math.min(5, message.length / 20);
            const typingStyle = isStatic ? '' : `style="--typing-duration: ${typingDuration}s"`;
            const typingClass = isStatic ? '' : 'typing-animation';

            messageDiv.innerHTML = `
                <div class="flex items-baseline">
                    <span class="text-purple-400 mr-2">$</span>
                    <div class="text-green-400 flex-1 break-words ${typingClass}" ${typingStyle}>${formattedMessage}</div>
                </div>
            `;
            
            if (!isStatic) {
                setTimeout(() => {
                    const typingElement = messageDiv.querySelector('.typing-animation');
                    if (typingElement) {
                        typingElement.classList.remove('typing-animation');
                        typingElement.style.borderRight = 'none';
                    }
                }, typingDuration * 1000 + 100); // Add a small buffer
            }
        }
        
        chatWindow.appendChild(messageDiv);
        chatWindow.scrollTop = chatWindow.scrollHeight;
    }

    /**
     * Finds markdown code blocks and wraps them in <pre><code> with a copy button.
     * @param {string} text - The text to format.
     * @returns {string} The HTML-formatted text.
     */
    function formatCodeBlocks(text) {
        // Use a regular expression to find ```language ... ``` blocks
        return text.replace(/```(\w*)\n([\s\S]*?)```/g, (match, lang, code) => {
            const escapedCode = code.replace(/</g, '&lt;').replace(/>/g, '&gt;');
            return `
                <div class="bg-gray-800 rounded-md my-2 overflow-hidden">
                    <div class="text-xs text-gray-400 px-4 py-2 flex justify-between items-center bg-gray-900">
                        <span>${lang || 'code'}</span>
                        <button onclick="copyCode(this)" class="text-gray-400 hover:text-white transition">
                            <i class="fas fa-copy mr-1"></i> Copy
                        </button>
                    </div>
                    <pre class="p-4 text-sm overflow-x-auto"><code>${escapedCode.trim()}</code></pre>
                </div>
            `;
        });
    }

    // --- Initial Load ---
    userInput.focus();
});

/**
 * Copies the code from a code block to the clipboard.
 * This function is in the global scope so it can be called by the onclick attribute.
 * @param {HTMLElement} button - The copy button that was clicked.
 */
function copyCode(button) {
    const pre = button.closest('.bg-gray-800').querySelector('pre');
    const code = pre.innerText;
    
    const tempTextArea = document.createElement('textarea');
    tempTextArea.value = code;
    document.body.appendChild(tempTextArea);
    tempTextArea.select();
    try {
        document.execCommand('copy');
        button.innerHTML = '<i class="fas fa-check mr-1"></i> Copied!';
        setTimeout(() => {
            button.innerHTML = '<i class="fas fa-copy mr-1"></i> Copy';
        }, 2000);
    } catch (err) {
        console.error('Failed to copy text: ', err);
        button.innerText = 'Error';
    }
    document.body.removeChild(tempTextArea);
}
