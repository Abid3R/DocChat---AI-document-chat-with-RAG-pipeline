import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { User, Bot, ChevronDown, ChevronUp, FileText } from 'lucide-react'
import ReactMarkdown from 'react-markdown'

export default function MessageBubble({ role, content, sources = [] }) {
  const [showSources, setShowSources] = useState(false)
  const isUser = role === 'user'

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      style={{
        display: 'flex',
        gap: 12,
        alignItems: 'flex-start',
        flexDirection: isUser ? 'row-reverse' : 'row',
        marginBottom: 24,
      }}
    >
      {/* Avatar */}
      <div style={{
        width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: isUser
          ? 'rgba(34,211,238,0.15)'
          : 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
        border: `1px solid ${isUser ? 'rgba(34,211,238,0.25)' : 'rgba(99,102,241,0.4)'}`,
        boxShadow: isUser ? 'none' : '0 0 12px rgba(99,102,241,0.25)',
      }}>
        {isUser
          ? <User size={14} color="#22d3ee" />
          : <Bot size={14} color="#fff" />
        }
      </div>

      {/* Bubble */}
      <div style={{ maxWidth: '78%' }}>
        <div style={{
          padding: isUser ? '10px 16px' : '14px 18px',
          borderRadius: isUser ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
          background: isUser
            ? 'rgba(34,211,238,0.07)'
            : 'linear-gradient(160deg, #1c1c22 0%, #18181b 100%)',
          border: `1px solid ${isUser ? 'rgba(34,211,238,0.18)' : '#2e2e35'}`,
          boxShadow: isUser ? 'none' : '0 2px 12px rgba(0,0,0,0.3)',
        }}>
          {isUser ? (
            <p style={{
              fontSize: 14.5,
              color: '#e4e4e7',
              lineHeight: 1.65,
              margin: 0,
              whiteSpace: 'pre-wrap',
            }}>
              {content}
            </p>
          ) : (
            <div className="markdown">
              <ReactMarkdown>{content}</ReactMarkdown>
            </div>
          )}
        </div>

        {/* Sources */}
        {sources.length > 0 && (
          <div style={{ marginTop: 8 }}>
            <button
              onClick={() => setShowSources(s => !s)}
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                background: 'none', border: 'none', padding: '4px 2px',
                color: '#6366f1', fontSize: 12, fontWeight: 600,
                letterSpacing: '0.01em',
              }}
            >
              {showSources ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              {sources.length} source{sources.length > 1 ? 's' : ''}
            </button>

            {showSources && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                transition={{ duration: 0.15 }}
                style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 6 }}
              >
                {sources.map((src, i) => (
                  <div key={i} style={{
                    display: 'flex', gap: 8, alignItems: 'flex-start',
                    background: '#1a1a1f',
                    border: '1px solid #2e2e35',
                    borderLeft: '3px solid #6366f1',
                    borderRadius: 8, padding: '8px 12px',
                  }}>
                    <FileText size={12} color="#6366f1" style={{ marginTop: 3, flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: 11.5, color: '#a5b4fc', fontWeight: 600, marginBottom: 3 }}>
                        {src.doc}
                      </div>
                      <div style={{ fontSize: 12, color: '#52525b', lineHeight: 1.55 }}>
                        {src.excerpt}
                      </div>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}
          </div>
        )}
      </div>
    </motion.div>
  )
}
