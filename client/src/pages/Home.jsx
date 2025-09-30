import React, { useState, useEffect } from 'react'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { tomorrow } from 'react-syntax-highlighter/dist/esm/styles/prism'

// Add CSS for animations
const styles = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
  .copy-button:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  }
`

function Home() {
  const [healthStatus, setHealthStatus] = useState(null)
  const [loading, setLoading] = useState(false)
  const [figmaUrl, setFigmaUrl] = useState('')
  const [generatedCode, setGeneratedCode] = useState('')
  const [figmaLoading, setFigmaLoading] = useState(false)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('demo')
  const [copySuccess, setCopySuccess] = useState(false)

  // Function to reset form state for testing multiple URLs
  const resetForm = () => {
    setFigmaUrl('')
    setGeneratedCode('')
    setError('')
    setActiveTab('demo')
    setFigmaLoading(false)
    console.log('Form reset - ready for new URL')
  }

  // Monitor state changes for debugging
  useEffect(() => {
    console.log('State change detected:')
    console.log('- figmaLoading:', figmaLoading)
    console.log('- figmaUrl:', figmaUrl)
    console.log('- error:', error)
    console.log('- generatedCode length:', generatedCode.length)
  }, [figmaLoading, figmaUrl, error, generatedCode])

  // Copy to clipboard function
  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(generatedCode)
      setCopySuccess(true)
      setTimeout(() => setCopySuccess(false), 2000)
    } catch (err) {
      console.error('Failed to copy: ', err)
    }
  }

  const checkHealth = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/health')
      const data = await response.json()
      setHealthStatus(data)
    } catch (error) {
      setHealthStatus({ status: 'error', message: 'Failed to connect to server' })
    } finally {
      setLoading(false)
    }
  }

  // Validate Figma URL format
  const isValidFigmaUrl = (url) => {
    const figmaUrlPattern = /^https:\/\/(?:www\.)?figma\.com\/(file|design)\/[a-zA-Z0-9]+/
    return figmaUrlPattern.test(url)
  }

  const generateFromFigma = async () => {
    console.log('=== GENERATE FROM FIGMA DEBUG ===')
    console.log('figmaUrl:', figmaUrl)
    console.log('figmaUrl.trim():', figmaUrl.trim())
    console.log('isValidFigmaUrl(figmaUrl):', isValidFigmaUrl(figmaUrl))
    console.log('figmaLoading:', figmaLoading)
    
    if (!figmaUrl.trim()) {
      setError('Please enter a valid Figma URL')
      return
    }

    if (!isValidFigmaUrl(figmaUrl)) {
      setError('Please enter a valid Figma URL format (e.g., https://www.figma.com/file/...)')
      return
    }

    setFigmaLoading(true)
    setError('')
    setGeneratedCode('')

    try {
      const response = await fetch('/api/generate-from-figma', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ figmaUrl })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate code from Figma')
      }

      setGeneratedCode(data.html)
      setActiveTab('demo')
      console.log('✅ Generation successful, setting figmaLoading to false')
      // Ensure the button remains enabled for subsequent generations
      setError('') // Clear any previous errors
    } catch (error) {
      setError(error.message)
      console.log('❌ Generation failed:', error.message)
    } finally {
      setFigmaLoading(false)
      console.log('Final figmaLoading state:', false)
      console.log('=== END GENERATE FROM FIGMA DEBUG ===')
    }
  }

  return (
    <>
      <style>{styles}</style>
      <div style={{ 
        padding: '2rem', 
        maxWidth: '1200px', 
        margin: '0 auto', 
        minHeight: '100vh',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 style={{ 
            fontSize: '2.5rem', 
            fontWeight: '700', 
            color: '#1a202c', 
            marginBottom: '1rem',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>Design to Code</h1>
          <p style={{ 
            fontSize: '1.125rem', 
            color: '#718096', 
            maxWidth: '600px', 
            margin: '0 auto' 
          }}>Transform your Figma designs into production-ready HTML + Tailwind CSS code</p>
        </div>
      
      {/* Health Check Section */}
      <div style={{ 
        marginBottom: '2rem', 
        padding: '2rem', 
        border: '1px solid #e2e8f0', 
        borderRadius: '12px',
        backgroundColor: '#f8fafc',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)'
      }}>
        <h2 style={{ 
          fontSize: '1.5rem', 
          fontWeight: '600', 
          color: '#2d3748', 
          marginBottom: '1rem' 
        }}>Server Health Check</h2>
        <button 
          onClick={checkHealth} 
          disabled={loading}
          style={{
            padding: '0.75rem 1.5rem',
            backgroundColor: loading ? '#a0aec0' : '#48bb78',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '1rem',
            marginBottom: '1rem',
            fontWeight: '500',
            transition: 'all 0.2s ease',
            boxShadow: loading ? 'none' : '0 2px 4px rgba(72, 187, 120, 0.3)'
          }}
        >
          {loading ? 'Checking...' : 'Check Server Health'}
        </button>
        
        {healthStatus && (
          <div style={{
            padding: '1rem',
            backgroundColor: healthStatus.status === 'healthy' ? '#d4edda' : '#f8d7da',
            border: `1px solid ${healthStatus.status === 'healthy' ? '#c3e6cb' : '#f5c6cb'}`,
            borderRadius: '4px',
            color: healthStatus.status === 'healthy' ? '#155724' : '#721c24'
          }}>
            <strong>Status:</strong> {healthStatus.status}<br/>
            <strong>Message:</strong> {healthStatus.message}
          </div>
        )}
      </div>
      
      {/* Figma to Code Section */}
      <div style={{ 
        marginBottom: '2rem', 
        padding: '2rem', 
        border: '1px solid #e2e8f0', 
        borderRadius: '12px', 
        width: '100%',
        backgroundColor: 'white',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
      }}>
        <h2 style={{ 
          fontSize: '1.5rem', 
          fontWeight: '600', 
          color: '#2d3748', 
          marginBottom: '1.5rem' 
        }}>Generate UI from Figma</h2>
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ position: 'relative', marginBottom: '1rem' }}>
            <input
              type="text"
              placeholder="Enter Figma URL (e.g., https://www.figma.com/file/...)"
              value={figmaUrl}
              onChange={(e) => setFigmaUrl(e.target.value)}
              style={{
                width: '100%',
                padding: '1rem',
                border: `2px solid ${isValidFigmaUrl(figmaUrl) && figmaUrl ? '#48bb78' : '#e2e8f0'}`,
                borderRadius: '8px',
                fontSize: '1rem',
                outline: 'none',
                transition: 'border-color 0.2s ease',
                backgroundColor: '#fafafa'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#4299e1'
                e.target.style.backgroundColor = 'white'
              }}
              onBlur={(e) => {
                e.target.style.borderColor = isValidFigmaUrl(figmaUrl) && figmaUrl ? '#48bb78' : '#e2e8f0'
                e.target.style.backgroundColor = '#fafafa'
              }}
            />
            {figmaUrl && (
              <div style={{
                position: 'absolute',
                right: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                fontSize: '1.25rem'
              }}>
                {isValidFigmaUrl(figmaUrl) ? '✅' : '❌'}
              </div>
            )}
          </div>
          {(() => {
            const isDisabled = figmaLoading || !figmaUrl.trim() || !isValidFigmaUrl(figmaUrl)
            console.log('=== BUTTON STATE DEBUG ===')
            console.log('figmaLoading:', figmaLoading)
            console.log('!figmaUrl.trim():', !figmaUrl.trim())
            console.log('!isValidFigmaUrl(figmaUrl):', !isValidFigmaUrl(figmaUrl))
            console.log('Button disabled:', isDisabled)
            console.log('=== END BUTTON STATE DEBUG ===')
            return null
          })()}
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <button
                onClick={generateFromFigma}
                disabled={figmaLoading || !figmaUrl.trim() || !isValidFigmaUrl(figmaUrl)}
                style={{
                  padding: '1rem 2rem',
                  backgroundColor: figmaLoading || !figmaUrl.trim() || !isValidFigmaUrl(figmaUrl) ? '#a0aec0' : '#4299e1',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: figmaLoading || !figmaUrl.trim() || !isValidFigmaUrl(figmaUrl) ? 'not-allowed' : 'pointer',
                  fontSize: '1rem',
                  fontWeight: '600',
                  transition: 'all 0.2s ease',
                  boxShadow: figmaLoading || !figmaUrl.trim() || !isValidFigmaUrl(figmaUrl) ? 'none' : '0 4px 12px rgba(66, 153, 225, 0.4)',
                  transform: figmaLoading ? 'none' : 'translateY(0)',
                  minWidth: '160px'
                }}
              >
              {figmaLoading ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <span style={{ 
                    width: '16px', 
                    height: '16px', 
                    border: '2px solid transparent',
                    borderTop: '2px solid white',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }}></span>
                  Generating...
                </span>
              ) : 'Generate UI'}
            </button>
            
            <button
              onClick={resetForm}
              disabled={figmaLoading}
              style={{
                padding: '1rem 1.5rem',
                backgroundColor: figmaLoading ? '#a0aec0' : '#6c757d',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: figmaLoading ? 'not-allowed' : 'pointer',
                fontSize: '1rem',
                fontWeight: '600',
                transition: 'all 0.2s ease',
                boxShadow: figmaLoading ? 'none' : '0 4px 12px rgba(108, 117, 125, 0.4)',
                minWidth: '120px'
              }}
            >
              Reset
            </button>
          </div>
        </div>
        
        {error && (
          <div style={{
            padding: '1rem',
            backgroundColor: '#f8d7da',
            border: '1px solid #f5c6cb',
            borderRadius: '4px',
            color: '#721c24',
            marginBottom: '1rem'
          }}>
            <strong>Error:</strong> {error}
          </div>
        )}
        
        {generatedCode && (
          <div style={{ marginTop: '2rem' }}>
            {/* Tab Navigation */}
            <div style={{ 
              marginBottom: '1rem', 
              borderBottom: '2px solid #e2e8f0',
              display: 'flex',
              gap: '0.5rem'
            }}>
              <button
                onClick={() => setActiveTab('demo')}
                style={{
                  padding: '0.75rem 1.5rem',
                  border: 'none',
                  backgroundColor: activeTab === 'demo' ? '#4299e1' : 'transparent',
                  color: activeTab === 'demo' ? 'white' : '#4a5568',
                  borderRadius: '8px 8px 0 0',
                  cursor: 'pointer',
                  fontWeight: '500',
                  fontSize: '0.95rem',
                  transition: 'all 0.2s ease',
                  borderBottom: activeTab === 'demo' ? '2px solid #4299e1' : '2px solid transparent'
                }}
              >
                🎨 Demo
              </button>
              <button
                onClick={() => setActiveTab('code')}
                style={{
                  padding: '0.75rem 1.5rem',
                  border: 'none',
                  backgroundColor: activeTab === 'code' ? '#4299e1' : 'transparent',
                  color: activeTab === 'code' ? 'white' : '#4a5568',
                  borderRadius: '8px 8px 0 0',
                  cursor: 'pointer',
                  fontWeight: '500',
                  fontSize: '0.95rem',
                  transition: 'all 0.2s ease',
                  borderBottom: activeTab === 'code' ? '2px solid #4299e1' : '2px solid transparent'
                }}
              >
                💻 Code
              </button>
            </div>
            
            {/* Tab Content */}
            {activeTab === 'demo' && (
              <div>
                {/* Preview Controls */}
                <div style={{ 
                  marginBottom: '1rem', 
                  display: 'flex', 
                  flexWrap: 'wrap',
                  gap: '1rem', 
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1rem',
                  backgroundColor: '#f8fafc',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0'
                }}>
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      onClick={() => {
                        const newWindow = window.open('', '_blank')
                        newWindow.document.write(generatedCode)
                        newWindow.document.close()
                      }}
                      style={{
                        padding: '0.5rem 1rem',
                        backgroundColor: '#28a745',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '0.875rem',
                        fontWeight: '500',
                        transition: 'all 0.2s ease',
                        boxShadow: '0 2px 4px rgba(40, 167, 69, 0.3)'
                      }}
                      onMouseOver={(e) => {
                        e.target.style.transform = 'translateY(-1px)'
                        e.target.style.boxShadow = '0 4px 8px rgba(40, 167, 69, 0.4)'
                      }}
                      onMouseOut={(e) => {
                        e.target.style.transform = 'translateY(0)'
                        e.target.style.boxShadow = '0 2px 4px rgba(40, 167, 69, 0.3)'
                      }}
                    >
                      🔗 Open in New Tab
                    </button>
                    
                    <button
                      onClick={() => {
                        const iframe = document.querySelector('#preview-iframe')
                        if (iframe) {
                          iframe.src = iframe.src // Refresh iframe
                        }
                      }}
                      style={{
                        padding: '0.5rem 1rem',
                        backgroundColor: '#4299e1',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '0.875rem',
                        fontWeight: '500',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      🔄 Refresh Preview
                    </button>
                  </div>
                  
                  <div style={{ 
                    fontSize: '0.875rem', 
                    color: '#666',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <span>📱 Responsive Preview</span>
                    <div style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      backgroundColor: '#48bb78'
                    }}></div>
                  </div>
                </div>
                
                {/* Enhanced Preview Container */}
                <div style={{
                  border: '2px solid #e2e8f0',
                  borderRadius: '12px',
                  backgroundColor: '#ffffff',
                  width: '100%',
                  height: 'clamp(500px, 75vh, 800px)',
                  position: 'relative',
                  overflow: 'hidden',
                  boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
                  background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
                }}>
                  {/* Loading State */}
                  {figmaLoading && (
                    <div style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      backgroundColor: 'rgba(255, 255, 255, 0.95)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 10,
                      backdropFilter: 'blur(4px)'
                    }}>
                      <div style={{
                        width: '40px',
                        height: '40px',
                        border: '4px solid #e2e8f0',
                        borderTop: '4px solid #4299e1',
                        borderRadius: '50%',
                        animation: 'spin 1s linear infinite',
                        marginBottom: '1rem'
                      }}></div>
                      <p style={{
                        color: '#4a5568',
                        fontSize: '1rem',
                        fontWeight: '500',
                        margin: 0
                      }}>Generating UI from Figma...</p>
                      <p style={{
                        color: '#718096',
                        fontSize: '0.875rem',
                        margin: '0.5rem 0 0 0'
                      }}>This may take a few seconds</p>
                    </div>
                  )}
                  
                  {/* Preview Frame */}
                  <iframe
                    id="preview-iframe"
                    srcDoc={generatedCode}
                    style={{
                      width: '100%',
                      height: '100%',
                      border: 'none',
                      borderRadius: '10px',
                      backgroundColor: 'white'
                    }}
                    title="Generated UI Preview"
                    sandbox="allow-scripts allow-same-origin"
                    onLoad={(e) => {
                      // Add responsive meta tag to iframe content
                      try {
                        const iframeDoc = e.target.contentDocument
                        if (iframeDoc && !iframeDoc.querySelector('meta[name="viewport"]')) {
                          const meta = iframeDoc.createElement('meta')
                          meta.name = 'viewport'
                          meta.content = 'width=device-width, initial-scale=1.0'
                          iframeDoc.head.appendChild(meta)
                        }
                      } catch (err) {
                        console.log('Could not modify iframe content:', err)
                      }
                    }}
                  />
                  
                  {/* Empty State */}
                  {!generatedCode && !figmaLoading && (
                    <div style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#718096',
                      textAlign: 'center',
                      padding: '2rem'
                    }}>
                      <div style={{
                        fontSize: '4rem',
                        marginBottom: '1rem',
                        opacity: 0.5
                      }}>🎨</div>
                      <h3 style={{
                        fontSize: '1.25rem',
                        fontWeight: '600',
                        color: '#4a5568',
                        margin: '0 0 0.5rem 0'
                      }}>Ready to Generate UI</h3>
                      <p style={{
                        fontSize: '1rem',
                        margin: 0,
                        maxWidth: '400px',
                        lineHeight: '1.5'
                      }}>Enter a Figma URL above and click "Generate UI" to see your design converted to code here.</p>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {activeTab === 'code' && (
              <div>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1rem',
                  padding: '1rem',
                  backgroundColor: '#f7fafc',
                  borderRadius: '8px 8px 0 0',
                  border: '1px solid #e2e8f0',
                  borderBottom: 'none'
                }}>
                  <span style={{
                    fontSize: '0.875rem',
                    color: '#4a5568',
                    fontWeight: '500'
                  }}>Generated HTML + Tailwind CSS</span>
                  <button
                    onClick={copyToClipboard}
                    className="copy-button"
                    style={{
                      padding: '0.5rem 1rem',
                      backgroundColor: copySuccess ? '#48bb78' : '#4299e1',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '0.875rem',
                      fontWeight: '500',
                      transition: 'all 0.2s ease',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    {copySuccess ? '✅ Copied!' : '📋 Copy Code'}
                  </button>
                </div>
                <div style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: '0 0 8px 8px',
                  backgroundColor: '#1a202c',
                  maxHeight: '500px',
                  overflow: 'auto'
                }}>
                  <SyntaxHighlighter
                    language="html"
                    style={tomorrow}
                    customStyle={{
                      margin: 0,
                      borderRadius: '0 0 8px 8px',
                      fontSize: '0.875rem',
                      backgroundColor: '#1a202c'
                    }}
                    showLineNumbers={true}
                    lineNumberStyle={{
                      color: '#4a5568',
                      fontSize: '0.75rem'
                    }}
                  >
                    {generatedCode}
                  </SyntaxHighlighter>
                </div>
              </div>
            )}
          </div>
        )}
        </div>
      </div>
    </>
  )
}

export default Home