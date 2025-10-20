import { NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { supabase } from '../../../lib/supabaseClient'

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!)

export async function POST(request: Request) {
  try {
    // Get the Gemini model
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })

    const prompt = `Generate a math word problem suitable for Primary 5 students (ages 10-11) in Singapore.

STRICTLY follow the Primary 5 Mathematics Syllabus. Only use topics from these areas:

NUMBER AND ALGEBRA:
- Whole numbers up to 10 million
- Four operations: multiplying/dividing by 10, 100, 1000 and their multiples
- Order of operations and use of brackets
- Fractions: mixed numbers, adding/subtracting mixed numbers, multiplying fractions by whole numbers or other fractions
- Decimals: multiplying/dividing by 10, 100, 1000, converting measurements (km/m, m/cm, kg/g, L/mL)
- Percentage: expressing parts as percentages, finding percentage parts, calculating discount, GST, or annual interest
- Rate: finding rate, total amount, or number of units (e.g., speed, cost per item)

MEASUREMENT AND GEOMETRY:
- Area of triangles (using base and height)
- Volume of cubes and cuboids, volume of liquid in rectangular tanks
- Angles: angles on a straight line, angles at a point, vertically opposite angles
- Properties of triangles (isosceles, equilateral, right-angled), angle sum of triangles
- Properties of parallelogram, rhombus, and trapezium

Use real-world contexts like shopping, cooking, distance, time, or money.

Return ONLY a valid JSON object with this exact format:
{
  "problem_text": "A detailed word problem here...",
  "final_answer": 42
}
Do not include any markdown formatting, code blocks, or additional text. Just the raw JSON object.`

    const result = await model.generateContent(prompt)
    const response = await result.response
    const text = response.text()

    // Parse the AI response
    let problemData
    try {
      // Try to extract JSON from the response
      const jsonMatch = text.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        problemData = JSON.parse(jsonMatch[0])
      } else {
        problemData = JSON.parse(text)
      }
    } catch (parseError) {
      console.error('Failed to parse AI response:', text)
      return NextResponse.json(
        { error: 'Failed to parse AI response' },
        { status: 500 }
      )
    }

    if (!problemData.problem_text || typeof problemData.final_answer !== 'number') {
      return NextResponse.json(
        { error: 'Invalid problem format from AI' },
        { status: 500 }
      )
    }

    // Save to database
    const { data: session, error: dbError } = await supabase
      .from('math_problem_sessions')
      .insert({
        problem_text: problemData.problem_text,
        correct_answer: problemData.final_answer
      })
      .select()
      .single()

    if (dbError) {
      console.error('Database error:', dbError)
      return NextResponse.json(
        { error: 'Failed to save problem to database' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      sessionId: session.id,
      problem: {
        problem_text: session.problem_text,
        final_answer: session.correct_answer
      }
    })
  } catch (error) {
    console.error('Error generating problem:', error)
    return NextResponse.json(
      { error: 'Failed to generate problem' },
      { status: 500 }
    )
  }
}
