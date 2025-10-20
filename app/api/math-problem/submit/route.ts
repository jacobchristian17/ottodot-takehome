import { NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { supabase } from '../../../../lib/supabaseClient'

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!)

export async function POST(request: Request) {
  try {
    // Parse the request body
    const body = await request.json()
    const { session_id, user_answer } = body

    // Validate input
    if (!session_id || typeof user_answer !== 'number') {
      return NextResponse.json(
        { error: 'Invalid input: session_id and user_answer are required' },
        { status: 400 }
      )
    }

    // Fetch the original problem from the database
    const { data: session, error: sessionError } = await supabase
      .from('math_problem_sessions')
      .select('*')
      .eq('id', session_id)
      .single()

    if (sessionError || !session) {
      console.error('Session not found:', sessionError)
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      )
    }

    // Check if the answer is correct
    const isCorrect = Math.abs(user_answer - session.correct_answer) < 0.001

    // Generate personalized feedback using AI
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })

    const feedbackPrompt = `You are a friendly and encouraging math tutor for Primary 5 students (ages 10-11) in Singapore.

Original Problem: ${session.problem_text}
Correct Answer: ${session.correct_answer}
Student's Answer: ${user_answer}
Result: ${isCorrect ? 'CORRECT' : 'INCORRECT'}

Context: This problem follows the Singapore Primary 5 Mathematics Syllabus, covering topics such as:
- Whole numbers, fractions, decimals, percentages, and rates
- Four operations, order of operations, and brackets
- Area of triangles, volume of cubes/cuboids
- Angles and properties of geometric shapes

Generate personalized feedback for the student:
- If CORRECT: Praise them enthusiastically and briefly explain the mathematical concept they applied correctly
- If INCORRECT: Be encouraging and supportive. Identify the likely misconception or error. Provide a helpful hint related to the Primary 5 syllabus concept without giving away the complete solution

Keep the feedback concise (2-3 sentences), age-appropriate, and aligned with Primary 5 learning objectives. Return only the Feedback text. Do not include any markdown formatting, code blocks, or additional text.`

    const result = await model.generateContent(feedbackPrompt)
    const response = await result.response
    const feedbackText = response.text()

    // Save the submission to the database
    const { data: submission, error: submissionError } = await supabase
      .from('math_problem_submissions')
      .insert({
        session_id: session_id,
        user_answer: user_answer,
        is_correct: isCorrect,
        feedback_text: feedbackText
      })
      .select()
      .single()

    if (submissionError) {
      console.error('Database error saving submission:', submissionError)
      return NextResponse.json(
        { error: 'Failed to save submission' },
        { status: 500 }
      )
    }

    // Return the feedback and correctness
    return NextResponse.json({
      isCorrect,
      feedback: feedbackText,
      correctAnswer: session.correct_answer
    })

  } catch (error) {
    console.error('Error submitting answer:', error)
    return NextResponse.json(
      { error: 'Failed to submit answer' },
      { status: 500 }
    )
  }
}
