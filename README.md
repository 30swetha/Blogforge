# BlogForge 🚀

BlogForge is an AI-powered, multi-agent blog post factory. It takes a blog topic as input and orchestrates a 4-agent pipeline to generate a complete, polished, and SEO-ready blog post.

---

## 📁 Project Structure

The project is structured as a monorepo containing both the FastAPI backend and the React + Vite frontend:

```text
BlogForge/
├── backend/            # FastAPI Backend application
│   ├── main.py         # Main entry point and API routes
│   └── requirements.txt# Python dependencies
├── frontend/           # React + Vite Frontend application
│   ├── src/            # React source code (components, hooks, styles)
│   ├── package.json    # Frontend dependencies and scripts
│   └── vite.config.js  # Vite configuration
├── .gitignore          # Root Git ignore configuration
└── README.md           # Project documentation (this file)
```

---

## 🛠️ Tech Stack

- **Backend:** Python 3.11+ / FastAPI
- **Frontend:** React / Vite / Plain CSS
- **AI Engine:** [Ollama](https://ollama.com) running locally with the `mistral` model

---

## 🌟 Features

- **4-Agent Pipeline:**
  1. **Researcher 🔍:** Gathers key points, statistics, subtopics, and target audience insights.
  2. **Writer ✍️:** Drafts a complete 800-1000 word blog post using the research notes.
  3. **Editor 📝:** Polishes the draft, fixing grammar, tone, and improving readability.
  4. **SEO Optimizer 📈:** Generates a meta title, description, URL slug, keywords, and calculates estimated reading time.
- **Live Pipeline View:** Watch the agents work in real-time.
- **Copy to Clipboard:** Easily grab the final, polished blog post in markdown format.

---

## 🚀 Setup Instructions

### 1. Prerequisites & AI Model Setup
1. Download and install Ollama from [ollama.com](https://ollama.com).
2. Pull the Mistral model:
   ```bash
   ollama pull mistral
   ```
3. Ensure the Ollama service is running:
   ```bash
   ollama serve
   ```

### 2. Run the Backend
Navigate to the `backend` directory, install dependencies, and start the FastAPI server:
```bash
cd backend
python -m venv venv
# On Windows (Command Prompt/PowerShell):
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 3. Run the Frontend
Navigate to the `frontend` directory, install dependencies, and start the development server:
```bash
cd frontend
npm install
npm run dev
```

### 4. Open the Web Application
Open your browser and navigate to:
- [http://localhost:5173](http://localhost:5173) (or the port outputted by your Vite dev server).

---

## 🌐 Pushing to GitHub

To push this project to your own GitHub repository:

1. Create a new repository on GitHub (do **not** initialize it with a README or `.gitignore` since they are already provided here).
2. Open your terminal in the root `BlogForge` directory.
3. Link your local repository to GitHub and push:
   ```bash
   git remote add origin <your-github-repo-url>
   git branch -M main
   git push -u origin main
   ```
