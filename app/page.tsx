'use client'

import { useState } from 'react'

interface MathProblem {
  problem_text: string
  final_answer: number
}

export default function Home() {
  const [problem, setProblem] = useState<MathProblem | null>(null)
  const [userAnswer, setUserAnswer] = useState('')
  const [feedback, setFeedback] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null)

  const generateProblem = async () => {
    setIsGenerating(true)
    setFeedback('')
    setUserAnswer('')
    setIsCorrect(null)

    try {
      const response = await fetch('/api/math-problem', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error('Failed to generate problem')
      }

      const data = await response.json()
      setProblem(data.problem)
      setSessionId(data.sessionId)
    } catch (error) {
      console.error('Error generating problem:', error)
      setFeedback('Failed to generate problem. Please try again.')
      setIsCorrect(false)
    } finally {
      setIsGenerating(false)
    }
  }

  const submitAnswer = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!sessionId) {
      setFeedback('No session found. Please generate a problem first.')
      setIsCorrect(false)
      return
    }

    setIsSubmitting(true)
    setFeedback('')
    setIsCorrect(null)

    try {
      const response = await fetch('/api/math-problem/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          session_id: sessionId,
          user_answer: parseFloat(userAnswer),
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to submit answer')
      }

      const data = await response.json()
      setFeedback(data.feedback)
      setIsCorrect(data.isCorrect)
    } catch (error) {
      console.error('Error submitting answer:', error)
      setFeedback('Failed to submit answer. Please try again.')
      setIsCorrect(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      {/* Loading Overlay for Generating */}
      {isGenerating && (
        <div className="loading-overlay">
          <div className="loading-card">
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
              <div className="spinner"></div>
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#1f2937', marginBottom: '0.5rem' }}>
              Generating Problem...
            </h3>
            <p style={{ color: '#4b5563' }}>Creating a fun math challenge for you!</p>
          </div>
        </div>
      )}

      {/* Loading Overlay for Submitting */}
      {isSubmitting && (
        <div className="loading-overlay">
          <div className="loading-card">
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
              <div className="spinner spinner-green"></div>
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#1f2937', marginBottom: '0.5rem' }}>
              Checking Answer...
            </h3>
            <p style={{ color: '#4b5563' }}>AI is reviewing your solution!</p>
          </div>
        </div>
      )}

      <div className="page-container">
        <main className="main-content">
          {/* Header */}
          <div className="header">
            <div className="header-emoji">🧮</div>
            <h1 className="header-title">Math Problem Generator</h1>
            <p className="header-subtitle">Primary 5 • Fun Math Challenges</p>
          </div>

          {/* Generate Button Card */}
          <div className="card">
            <button
              onClick={generateProblem}
              disabled={isGenerating || isSubmitting}
              className="btn btn-primary"
            >
              <span>✨ Generate New Problem</span>
            </button>
          </div>

          {/* Problem Card */}
          {problem && (
            <div className="card card-problem">
              <h2 className="card-header">📝 Your Problem</h2>

              <div className="problem-box">
                <p className="problem-text">{problem.problem_text}</p>
              </div>

              <form onSubmit={submitAnswer} className="form">
                <div>
                  <label htmlFor="answer" className="form-label">
                    💡 Your Answer:
                  </label>
                  <input
                    type="number"
                    id="answer"
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    step="any"
                    className="form-input"
                    placeholder="Type your answer here..."
                    required
                    disabled={isGenerating || isSubmitting}
                  />
                </div>

                <button
                  type="submit"
                  disabled={!userAnswer || isGenerating || isSubmitting}
                  className="btn btn-success"
                >
                  <span>🚀 Submit Answer</span>
                </button>
              </form>
            </div>
          )}

          {/* Feedback Card */}
          {feedback && (
            <div className={`feedback-card ${isCorrect ? 'feedback-correct' : 'feedback-incorrect'}`}>
              <div className="feedback-header">
                <div className="feedback-emoji">
                  {isCorrect ? '🎉' : '🤔'}
                </div>
                <div>
                  <h2 className={`feedback-title ${isCorrect ? 'feedback-title-correct' : 'feedback-title-incorrect'}`}>
                    {isCorrect ? 'Excellent Work!' : 'Not Quite Right'}
                  </h2>
                  <p className={`feedback-text ${isCorrect ? 'feedback-text-correct' : 'feedback-text-incorrect'}`}>
                    {feedback}
                  </p>
                </div>
              </div>

              {isCorrect && (
                <div className="feedback-divider">
                  <button
                    onClick={generateProblem}
                    disabled={isGenerating || isSubmitting}
                    className="btn btn-secondary"
                  >
                    ➡️ Try Another Problem
                  </button>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </>
  )
}
