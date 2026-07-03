import React, { useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FileText, Trash2, Upload, Loader2, BookOpen } from 'lucide-react'

export default function Sidebar({ docs, uploading, onUpload, onDelete }) {
  const inputRef = useRef()

  function handleFile(e) {
    const file = e.target.files[0]
    if (file) onUpload(file)
    e.target.value = ''
  }

  return (
    <aside style={{
      width: 260, minWidth: 260, display: 'flex', flexDirection: 'column',
      borderRight: '1px solid #27272a', background: '#18181b', height: '100%',
    }}>
      {/* Header */}
      <div style={{
        padding: '16px 18px', borderBottom: '1px solid #27272a',
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <BookOpen size={15} color="#22d3ee" />
        <span style={{ fontWeight: 700, fontSize: 14, color: '#f4f4f5', letterSpacing: '-0.2px' }}>
          DocChat
        </span>
      </div>

      {/* Upload button */}
      <div style={{ padding: '14px 14px 10px' }}>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf"
          style={{ display: 'none' }}
          onChange={handleFile}
        />
        <button
          onClick={() => inputRef.current.click()}
          disabled={uploading}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            gap: 7, padding: '9px 0', borderRadius: 8, fontSize: 12, fontWeight: 600,
            background: uploading ? '#27272a' : '#22d3ee',
            color: uploading ? '#52525b' : '#09090b',
            border: 'none', transition: 'all .15s',
          }}
        >
          {uploading
            ? <><Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> Uploading...</>
            : <><Upload size={13} /> Upload PDF</>
          }
        </button>
      </div>

      {/* Doc list */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '4px 8px 12px' }}>
        {docs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px 12px', color: '#3f3f46', fontSize: 12 }}>
            <FileText size={24} color="#27272a" style={{ margin: '0 auto 8px', display: 'block' }} />
            No documents yet
          </div>
        ) : (
          <AnimatePresence>
            {docs.map(doc => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -6 }}
                transition={{ duration: 0.15 }}
                style={{
                  display: 'flex', alignItems: 'flex-start', gap: 8,
                  padding: '9px 10px', borderRadius: 7, marginBottom: 3,
                  background: '#27272a',
                }}
              >
                <FileText size={13} color="#22d3ee" style={{ marginTop: 2, flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 12, fontWeight: 500, color: '#e4e4e7',
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>
                    {doc.name}
                  </div>
                  <div style={{ fontSize: 11, color: '#52525b', marginTop: 2 }}>
                    {doc.pages} pages · {doc.chunks} chunks
                  </div>
                </div>
                <button
                  onClick={() => onDelete(doc.id)}
                  style={{
                    background: 'none', border: 'none', padding: 2,
                    color: '#52525b', flexShrink: 0, lineHeight: 0,
                  }}
                >
                  <Trash2 size={12} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </aside>
  )
}
