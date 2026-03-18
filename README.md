# Warp Hitch 🚚

AI-powered SMS truck booking. Text a number, book a shipment in minutes.

## How it works

1. Customer texts your Twilio number
2. Hitch (AI agent) collects freight details conversationally
3. Gets a live quote from Warp API
4. Customer confirms → shipment is booked
5. Tracking number sent back via SMS

## Setup

### 1. Clone & install
```bash
npm install
cp .env.example .env
# Fill in your keys
```

### 2. Environment variables
| Variable | Description |
|---|---|
| `TWILIO_ACCOUNT_SID` | From Twilio console |
| `TWILIO_AUTH_TOKEN` | From Twilio console |
| `TWILIO_PHONE_NUMBER` | Your Twilio SMS number |
| `ANTHROPIC_API_KEY` | Claude API key |
| `WARP_API_KEY` | Warp freight API key |
| `BASE_URL` | Your deployed URL (for webhook validation) |

### 3. Run locally
```bash
npm run dev
# Expose with ngrok: ngrok http 3000
```

### 4. Configure Twilio
- Go to your Twilio number settings
- Set SMS webhook to: `https://your-domain.com/webhook/sms` (HTTP POST)

### 5. Deploy to Railway
- Connect repo to Railway
- Set env vars in Railway dashboard
- Railway auto-deploys on push

## Test locally
```bash
curl -X POST http://localhost:3000/test/sms \
  -H "Content-Type: application/json" \
  -d '{"phone": "+12135550100", "message": "I need to ship 3 pallets from Chicago to LA"}'
```

## Conversation flow
```
User:  I need to ship 2 pallets Chicago to Los Angeles next Tuesday
Hitch: Got it! Weight per pallet?
User:  500 lbs each
Hitch: Quote: Warp LTL $312.50 (~3 days). Book it? Reply YES.
User:  YES
Hitch: Pickup address?
User:  123 Main St Chicago IL 60601
...
Hitch: Booked! Tracking: W-45312-1234. Pickup: Tue Mar 24.
```
