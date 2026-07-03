import os
import uuid
import json
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")
if not GEMINI_API_KEY:
    raise RuntimeError("GEMINI_API_KEY not set in .env")

from google import genai
client = genai.Client(api_key=GEMINI_API_KEY)

import chromadb
from chromadb.utils.embedding_functions import DefaultEmbeddingFunction

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from sqlalchemy import create_engine, Column, String, Text, DateTime, Integer
from sqlalchemy.orm import DeclarativeBase, Session
from datetime import datetime, timezone

from pypdf import PdfReader

# ── Dirs ──────────────────────────────────────────────────────────────────────
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

CHROMA_DIR = Path("chroma_db")
CHROMA_DIR.mkdir(exist_ok=True)

# ── SQLite ────────────────────────────────────────────────────────────────────
engine = create_engine("sqlite:///docs.db", connect_args={"check_same_thread": False})

class Base(DeclarativeBase):
    pass

class Document(Base):
    __tablename__ = "documents"
    id      = Column(String, primary_key=True)
    name    = Column(String, nullable=False)
    pages   = Column(Integer, default=0)
    chunks  = Column(Integer, default=0)
    created = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class Message(Base):
    __tablename__ = "messages"
    id      = Column(String, primary_key=True)
    role    = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    sources = Column(Text, default="")
    created = Column(DateTime, default=lambda: datetime.now(timezone.utc))

Base.metadata.create_all(engine)

# ── ChromaDB (local embeddings via DefaultEmbeddingFunction / ONNX) ───────────
chroma = chromadb.PersistentClient(path=str(CHROMA_DIR))
ef = DefaultEmbeddingFunction()
collection = chroma.get_or_create_collection(
    name="documents",
    embedding_function=ef,
    metadata={"hnsw:space": "cosine"},
)

# ── Gemini (chat only) ────────────────────────────────────────────────────────
CHAT_MODEL = "gemini-2.5-flash"

def chunk_text(text: str, size: int = 600, overlap: int = 80) -> list[str]:
    chunks, start = [], 0
    while start < len(text):
        end = start + size
        chunks.append(text[start:end].strip())
        start += size - overlap
    return [c for c in chunks if len(c) > 30]

# ── FastAPI ───────────────────────────────────────────────────────────────────
app = FastAPI(title="DocChat API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Upload ────────────────────────────────────────────────────────────────────
@app.post("/documents", status_code=201)
async def upload_document(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Only PDF files are supported")

    raw = await file.read()
    if len(raw) > 20 * 1024 * 1024:
        raise HTTPException(413, "File too large (max 20 MB)")

    tmp_path = UPLOAD_DIR / f"{uuid.uuid4()}.pdf"
    tmp_path.write_bytes(raw)

    try:
        reader    = PdfReader(str(tmp_path))
        pages     = len(reader.pages)
        full_text = ""
        for page in reader.pages:
            full_text += (page.extract_text() or "") + "\n"
    finally:
        tmp_path.unlink(missing_ok=True)

    if not full_text.strip():
        raise HTTPException(422, "Could not extract text from this PDF")

    chunks   = chunk_text(full_text)
    doc_id   = str(uuid.uuid4())
    doc_name = file.filename

    # ChromaDB embeds locally — no external API call needed here
    collection.add(
        ids       = [f"{doc_id}_{i}" for i in range(len(chunks))],
        documents = chunks,
        metadatas = [{"doc_id": doc_id, "doc_name": doc_name, "chunk": i} for i in range(len(chunks))],
    )

    db = Session(engine)
    db.add(Document(id=doc_id, name=doc_name, pages=pages, chunks=len(chunks)))
    db.commit()
    db.close()

    return {"id": doc_id, "name": doc_name, "pages": pages, "chunks": len(chunks)}


@app.get("/documents")
def list_documents():
    db   = Session(engine)
    docs = db.query(Document).order_by(Document.created.desc()).all()
    db.close()
    return [{"id": d.id, "name": d.name, "pages": d.pages, "chunks": d.chunks} for d in docs]


@app.delete("/documents/{doc_id}", status_code=204)
def delete_document(doc_id: str):
    db  = Session(engine)
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        db.close()
        raise HTTPException(404, "Document not found")
    db.delete(doc)
    db.commit()
    db.close()

    results = collection.get(where={"doc_id": doc_id})
    if results["ids"]:
        collection.delete(ids=results["ids"])

    return JSONResponse(status_code=204, content=None)


# ── Chat ──────────────────────────────────────────────────────────────────────
class ChatIn(BaseModel):
    message: str

@app.post("/chat")
def chat(body: ChatIn):
    question = body.message.strip()
    if not question:
        raise HTTPException(400, "Message cannot be empty")
    if len(question) > 2000:
        raise HTTPException(400, "Message too long (max 2000 chars)")

    doc_count = collection.count()
    if doc_count == 0:
        return {
            "answer": "Please upload at least one PDF document before asking questions.",
            "sources": [],
        }

    # ChromaDB embeds query locally and finds similar chunks
    results = collection.query(
        query_texts=[question],
        n_results=min(5, doc_count),
        include=["documents", "metadatas", "distances"],
    )

    chunks    = results["documents"][0]
    metadatas = results["metadatas"][0]
    distances = results["distances"][0]

    context_parts = []
    for i, (chunk, meta) in enumerate(zip(chunks, metadatas)):
        context_parts.append(f"[Source {i+1} — {meta['doc_name']}]\n{chunk}")
    context = "\n\n".join(context_parts)

    prompt = f"""You are a helpful assistant that answers questions based strictly on the provided document excerpts.
If the answer is not found in the excerpts, say so clearly. Always cite which source(s) you used.

Document excerpts:
{context}

Question: {question}

Answer (cite sources inline like [Source 1], [Source 2]):"""

    response = client.models.generate_content(model=CHAT_MODEL, contents=prompt)
    answer   = response.text.strip()

    sources    = []
    seen_docs  = set()
    for chunk, meta, dist in zip(chunks, metadatas, distances):
        if dist < 0.6 and meta["doc_name"] not in seen_docs:
            seen_docs.add(meta["doc_name"])
            excerpt = chunk[:120].replace("\n", " ").strip()
            sources.append({"doc": meta["doc_name"], "excerpt": excerpt + "…"})

    db = Session(engine)
    db.add(Message(id=str(uuid.uuid4()), role="user",      content=question, sources=""))
    db.add(Message(id=str(uuid.uuid4()), role="assistant", content=answer,   sources=json.dumps(sources)))
    db.commit()
    db.close()

    return {"answer": answer, "sources": sources}


# ── History ───────────────────────────────────────────────────────────────────
@app.get("/history")
def get_history():
    db   = Session(engine)
    msgs = db.query(Message).order_by(Message.created).all()
    db.close()
    return [
        {
            "id":      m.id,
            "role":    m.role,
            "content": m.content,
            "sources": json.loads(m.sources) if m.sources else [],
        }
        for m in msgs
    ]

@app.delete("/history", status_code=204)
def clear_history():
    db = Session(engine)
    db.query(Message).delete()
    db.commit()
    db.close()
    return JSONResponse(status_code=204, content=None)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
