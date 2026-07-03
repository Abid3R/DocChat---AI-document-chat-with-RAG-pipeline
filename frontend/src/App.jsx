import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, Trash2, Loader2, FileSearch } from 'lucide-react'
import Sidebar from './components/Sidebar.jsx'
import MessageBubble from './components/MessageBubble.jsx'
import { uploadDocument, getDocuments, deleteDocument, sendMessage, getHistory, clearHistory } from './api.js'

export default function App() {
  const [docs,     setDocs]     = useState([])
  const [messages, setMessages] = useState([])
  const [input,    setInput]    = useState('')
  const [sending,  setSending]  = useState(false)
  const [uploading,setUploading]= useState(false)
  const [error,    setError]    = useState('')
  const bottomRef = useRef()

  useEffect(() => {
    getDocuments().then(setDocs).catch(() => {})
    getHistory().then(setMessages).catch(() => {})
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleUpload(file) {
    setUploading(true)
    setError('')
    try {
      await uploadDocument(file)
      const updated = await getDocuments()
      setDocs(updated)
    } catch (e) {
      setError(e.message)
    }
    setUploading(false)
  }

  async function handleDelete(id) {
    try {
      await deleteDocument(id)
      setDocs(d => d.filter(doc => doc.id !== id))
    } catch (e) {
      setError(e.message)
    }
  }

  async function handleSend() {
    const text = input.trim()
    if (!text || sending) return
    setInput('')
    setError('')

    const userMsg = { id: crypto.randomUUID(), role: 'user', content: text, sources: [] }
    setMessages(m => [...m, userMsg])
    setSending(true)

    try {
      const { answer, sources } = await sendMessage(text)
      setMessages(m => [...m, { id: crypto.randomUUID(), role: 'assistant', content: answer, sources }])
    } catch (e) {
      setError(e.message)
    }
    setSending(false)
  }

  async function handleClear() {
    await clearHistory().catch(() => {})
    setMessages([])
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar docs={docs} uploading={uploading} onUpload={handleUpload} onDelete={handleDelete} />

      {/* Main chat area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>

        {/* Top bar */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '13px 20px', borderBottom: '1px solid #27272a',
          background: 'rgba(9,9,11,0.9)', backdropFilter: 'blur(10px)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileSearch size={15} color="#22d3ee" />
            <span style={{ fontSize: 13, fontWeight: 600, color: '#a1a1aa' }}>
              {docs.length === 0
                ? 'Upload a PDF to start'
                : `${docs.length} document${docs.length > 1 ? 's' : ''} loaded`}
            </span>
          </div>
          {messages.length > 0 && (
            <button
              onClick={handleClear}
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                background: 'none', border: '1px solid #3f3f46',
                borderRadius: 6, padding: '5px 10px', fontSize: 11,
                color: '#71717a',
              }}
            >
              <Trash2 size={11} /> Clear chat
            </button>
          )}
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
          {messages.length === 0 && (
            <div style={{ textAlign: 'center', marginTop: '20vh', color: '#3f3f46' }}>
              <FileSearch size={36} color="#27272a" style={{ margin: '0 auto 14px', display: 'block' }} />
              <div style={{ fontSize: 15, fontWeight: 600, color: '#52525b', marginBottom: 6 }}>
                Ask anything about your documents
              </div>
              <div style={{ fontSize: 12, color: '#3f3f46' }}>
                Upload a PDF in the sidebar, then start a conversation
              </div>
            </div>
          )}

          <AnimatePresence>
            {messages.map(msg => (
              <MessageBubble key={msg.id} role={msg.role} content={msg.content} sources={msg.sources} />
            ))}
          </AnimatePresence>

          {sending && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 18 }}
            >
              <div style={{
                width: 28, height: 28, borderRadius: '50%', background: '#27272a',
                border: '1px solid #3f3f46', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Loader2 size={13} color="#71717a" style={{ animation: 'spin 1s linear infinite' }} />
              </div>
              <div style={{
                padding: '10px 14px', borderRadius: '4px 12px 12px 12px',
                background: '#18181b', border: '1px solid #27272a',
                fontSize: 13, color: '#52525b',
              }}>
                Thinking...
              </div>
            </motion.div>
          )}

          {error && (
            <div style={{
              margin: '0 0 14px', padding: '8px 12px', borderRadius: 7,
              background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.2)',
              fontSize: 12, color: '#f87171',
            }}>
              {error}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div style={{ padding: '14px 20px', borderTop: '1px solid #27272a' }}>
          <div style={{
            display: 'flex', gap: 10, alignItems: 'flex-end',
            background: '#18181b', border: '1px solid #3f3f46',
            borderRadius: 10, padding: '10px 12px',
          }}>
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Ask a question about your documents..."
              rows={1}
              style={{
                flex: 1, background: 'none', border: 'none', outline: 'none',
                color: '#f4f4f5', fontSize: 13, resize: 'none', lineHeight: 1.5,
                maxHeight: 120, overflowY: 'auto',
              }}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || sending}
              style={{
                width: 30, height: 30, borderRadius: 7, flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: input.trim() && !sending ? '#22d3ee' : '#27272a',
                border: 'none', transition: 'all .15s',
              }}
            >
              <Send size={13} color={input.trim() && !sending ? '#09090b' : '#52525b'} />
            </button>
          </div>
          <div style={{ fontSize: 11, color: '#3f3f46', marginTop: 6, textAlign: 'center' }}>
            Enter to send · Shift+Enter for new line
          </div>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}
