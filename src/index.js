require('dotenv').config()

const express = require('express')
const twilio = require('twilio')
const { processMessage } = require('./agent')

const app = express()
app.use(express.urlencoded({ extended: false }))
app.use(express.json())

const PORT = process.env.PORT || 3000

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({ service: 'Warp Hitch', status: 'ok', version: '1.0.0' })
})

// ── Twilio webhook — inbound SMS ──────────────────────────────────────────────
app.post('/webhook/sms', async (req, res) => {
  // Validate Twilio signature in production
  if (process.env.TWILIO_AUTH_TOKEN && process.env.NODE_ENV === 'production') {
    const valid = twilio.validateRequest(
      process.env.TWILIO_AUTH_TOKEN,
      req.headers['x-twilio-signature'] || '',
      `${process.env.BASE_URL}/webhook/sms`,
      req.body,
    )
    if (!valid) {
      console.warn('[sms] Invalid Twilio signature from', req.ip)
      return res.status(403).send('Forbidden')
    }
  }

  const from = req.body.From   // e.g. "+12135550100"
  const body = req.body.Body   // SMS text content
  console.log(`[sms] ${from}: ${body}`)

  const twiml = new twilio.twiml.MessagingResponse()

  try {
    const reply = await processMessage(from, body)
    console.log(`[reply] → ${from}: ${reply}`)
    twiml.message(reply)
  } catch (err) {
    console.error('[error]', err)
    twiml.message("Sorry, something went wrong. Please try again in a moment.")
  }

  res.type('text/xml').send(twiml.toString())
})

// ── Test endpoint (dev only) ──────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'production') {
  app.post('/test/sms', async (req, res) => {
    const { phone = '+10000000000', message } = req.body
    if (!message) return res.status(400).json({ error: 'message required' })
    try {
      const reply = await processMessage(phone, message)
      res.json({ phone, message, reply })
    } catch (err) {
      res.status(500).json({ error: err.message })
    }
  })
}

app.listen(PORT, () => {
  console.log(`Warp Hitch running on port ${PORT}`)
  console.log(`Twilio webhook: POST /webhook/sms`)
  if (process.env.NODE_ENV !== 'production') {
    console.log(`Test endpoint: POST /test/sms`)
  }
})
