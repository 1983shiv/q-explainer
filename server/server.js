import express from "express"
import { configDotenv } from "dotenv"
import cors from "cors"
import bodyParser from "body-parser"
import helmet from "helmet"
import { rateLimit } from "express-rate-limit"
import OpenAI from 'openai';


const app = express()

configDotenv()
const PORT = process.env.PORT || 3001

// Security Middleware
app.use(helmet())

app.use(cors(
    {
        origin: process.env.FRONTEND_URL || "http://localhost:3000"
    }
))

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: "Too many requests from this IP, please try again after 15 minutes"
})
app.use(limiter)
app.use(express.json({ limit: '10mb'}))


app.use(bodyParser.json())

app.post("/api/explain-code", async(req, res) => {
    try {
        const { code, language } = req.body;

        if(!code){
            return res.status(400).json({ error: "Code is required"})
        }

        if(!language){
            return res.status(400).json({ error: "Language is required"})
        }

        const client = new OpenAI({
            apiKey: process.env.APIKEY,
        });

        const message = [
            { 
                role: 'user', 
                content: `Please explain this ${language || ''} code in simple terms: \n\n\'\'\' ${language || ""} \n ${code}
                \n\'\'\'` 
            }]
            
        const response = await client.chat.completions.create({
            model: 'gpt-4o',
            messages: message,
            temperature: 0.65,
            max_completion_tokens: 800
        });

        const explaination = response?.choices[0]?.message?.content;

        if(!explaination){
            return res.status(500).json({ error: "Failed to get explanation from AI"})
        }

        return res.status(200).json({
            explaination, language: language || "unknown"
        })

    } catch (err) {
        console.error("Code Explain API Error", err);
        res.status(500).json({ error: "Server Error", details: err.message})
    }
    

    return "Server is running"
})


app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`)
})