# DocChat — AI Chat with Documents

![DocChat Screenshot](Screenshot%202026-07-04%20042016.png)

## 💡 Idea

- Upload PDFs and documents.
- Ask questions in natural language.
- AI retrieves answers from your own files.

---

## ⚙️ Core Features

✅ PDF Upload
✅ Semantic Search (RAG)
✅ Source Citations
✅ Conversation History
✅ Multi-Document Support

---

## 🔧 Tech Stack

⚡ FastAPI
⚛️ React 18 + Vite
🤖 Gemini 1.5 Flash (google-generativeai)
🗄️ ChromaDB (vector store)
🗃️ SQLite (conversation history)

---

## 🔥 Why It Stands Out

🔥 Demonstrates RAG Architecture
🔥 Shows Vector Database Knowledge
🔥 Recruiters love seeing AI Search systems
🔥 Used in real SaaS products

---

## Run Locally

### Backend
```bash
cd backend
pip install -r requirements.txt
# Add your Gemini API key to .env
python main.py
```
API at `http://localhost:8000`

### Frontend
```bash
cd frontend
npm install
npm run dev
```
App at `http://localhost:5173`

### Get a Gemini API key
[aistudio.google.com](https://aistudio.google.com) — free tier available
