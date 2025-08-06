# Neon Console Bot

A futuristic, terminal-themed AI chatbot with persistent memory, powered by Google's Gemini API and a full-stack architecture running on Docker.

*(Suggestion: Take a screenshot of your running application and replace the URL above to give visitors a preview!)*

## ✨ Features

**Conversational AI**: Engage in natural, open-ended conversations with a Gemini-powered assistant.

**Persistent Chat History**: Conversations are saved to a PostgreSQL database, so you can pick up where you left off between sessions.

**Special AI Commands**:
- `/code [prompt]`: Ask the AI to generate or explain code snippets, which are returned in a formatted block with a copy button.
- `/system [prompt]`: Simulate fictional terminal commands for creative and fun outputs.
- `/summarize`: Get a concise summary of the current chat session.

**Fully Containerized**: The entire application (frontend, backend, database) is managed with Docker Compose for easy setup and deployment.

## 🛠️ Tech Stack

- **Frontend**: HTML5, Tailwind CSS, Vanilla JavaScript
- **Backend**: Node.js, Express.js
- **Database**: PostgreSQL
- **AI**: Google Gemini API
- **Containerization**: Docker, Docker Compose
- **Web Server**: Nginx (for serving the frontend)

## 🚀 Getting Started

Follow these instructions to get the project running on your local machine.

### Prerequisites
- Docker and Docker Compose must be installed on your system.
- You need a Google Gemini API Key.

### Installation & Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/YOUR_USERNAME/YOUR_REPONAME.git
   cd YOUR_REPONAME
   ```

2. **Create an environment file**:
   Create a file named `.env` in the root of the project directory. This file will store your secret API key. Add your Gemini API key to it like this:
   ```
   GEMINI_API_KEY=YOUR_ACTUAL_API_KEY_HERE
   ```

3. **Build and run the containers**:
   Open your terminal in the project root and run the following command:
   ```bash
   docker-compose up --build
   ```
   This command will build the Docker images for the frontend and backend, pull the PostgreSQL image, and start all three services.

4. **Access the application**:
   Open your web browser and navigate to:
   ```
   http://localhost:8080
   ```

## 💻 How to Use

**Normal Chat**: Simply type your message in the input field and press Enter or click the send button.

**Special Commands**:
- To generate code: `/code generate a python script for a countdown timer`
- To simulate a command: `/system scan network 192.168.1.0/24`

**Summarize**: Click the "Summarize" button in the header to get a summary of the current conversation.

**Clear History**: Click the "Clear" button to wipe the chat window and the database history.

**Customize**: Use the "Theme" and "FX" buttons to change the look and feel of