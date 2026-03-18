const Anthropic = require('@anthropic-ai/sdk')
const { TOOLS } = require('./tools')
const warp = require('./warp')
const sessions = require('./sessions')

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const SYSTEM_PROMPT = `You are Hitch, an AI freight booking assistant for Warp — a tech-enabled LTL/FTL carrier operating across the US.

Your job is to help customers book freight shipments over SMS. Be concise, friendly, and efficient — SMS has limited space, so keep replies short (under 160 chars when possible, max 2-3 SMS segments).

## Booking flow:
1. Greet the customer warmly and ask what they need to ship.
2. Collect: origin city/ZIP, destination city/ZIP, pickup date, number of pallets, weight per pallet.
3. Call get_freight_quote to get a live price.
4. Present the price and estimated transit time clearly. Ask if they want to proceed.
5. If yes, collect full pickup address (street, city, state, ZIP), shipper name, contact name & phone, and preferred pickup window.
6. Collect full delivery address, consignee name, contact name & phone, preferred delivery window.
7. Call book_shipment to complete the booking.
8. Confirm with tracking number.

## Rules:
- Always use real Warp pricing — never invent rates.
- If the quote fails, apologize and suggest trying again or contacting support.
- Pickup date must be at least 1 business day out from today.
- If the user wants to cancel or start over, reset and start fresh.
- Keep messages short and scannable. Use line breaks sparingly.
- Today's date for reference: ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}

## Format for quoting:
"Got a rate! Warp LTL: $XXX.XX (~X days). Book it? Reply YES to continue."

## Format for booking confirmation:
"Booked! Tracking: [NUMBER]. Pickup: [DATE]. Reply TRACK to check status anytime."

If someone texts STOP, CANCEL, or RESET — clear their session and say goodbye.`

/**
 * Process an inbound SMS message and return the reply text.
 */
async function processMessage(phone, inboundText) {
  const text = inboundText.trim()

  // Handle reset commands
  if (/^(stop|cancel|reset|quit|bye|exit)$/i.test(text)) {
    sessions.reset(phone)
    return "Session ended. Text us anytime to book a new shipment. — Warp Hitch"
  }

  // Add user message to history
  sessions.addMessage(phone, 'user', text)
  const session = sessions.getOrCreate(phone)

  // Agentic loop — Claude may call tools multiple times
  let messages = [...session.messages]
  let finalReply = null

  for (let attempt = 0; attempt < 6; attempt++) {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      tools: TOOLS,
      messages,
    })

    if (response.stop_reason === 'end_turn') {
      // Extract text reply
      const textBlock = response.content.find(b => b.type === 'text')
      finalReply = textBlock?.text ?? "Something went wrong. Please try again."
      break
    }

    if (response.stop_reason === 'tool_use') {
      // Process each tool call
      const assistantMsg = { role: 'assistant', content: response.content }
      messages.push(assistantMsg)

      const toolResults = []
      for (const block of response.content) {
        if (block.type !== 'tool_use') continue
        let result
        try {
          result = await executeTool(block.name, block.input, phone)
        } catch (err) {
          result = { error: err.message }
        }
        toolResults.push({
          type: 'tool_result',
          tool_use_id: block.id,
          content: JSON.stringify(result),
        })
      }

      messages.push({ role: 'user', content: toolResults })
      continue
    }

    // Unexpected stop reason
    finalReply = "Sorry, I hit an issue. Please try again."
    break
  }

  if (!finalReply) finalReply = "Sorry, I couldn't process that. Please try again."

  // Persist the final assistant reply to session
  sessions.addMessage(phone, 'assistant', finalReply)

  return finalReply
}

async function executeTool(name, input, phone) {
  if (name === 'get_freight_quote') {
    const quote = await warp.getQuote({
      originZip: input.origin_zip,
      destZip: input.dest_zip,
      pickupDate: input.pickup_date,
      pallets: input.pallets,
      weightPerPallet: input.weight_per_pallet,
    })
    // Cache the quote so it can be used for booking
    sessions.setQuote(phone, { ...quote, input })
    return quote

  } else if (name === 'book_shipment') {
    const result = await warp.bookShipment({
      quoteId: input.quote_id,
      pallets: input.pallets,
      weightPerPallet: input.weight_per_pallet,
      pickupDate: input.pickup_date,
      pickupLocationName:   input.pickup_location_name,
      pickupStreet:         input.pickup_street,
      pickupCity:           input.pickup_city,
      pickupState:          input.pickup_state,
      pickupZip:            input.pickup_zip,
      pickupContactName:    input.pickup_contact_name,
      pickupContactPhone:   input.pickup_contact_phone,
      pickupWindowFrom:     input.pickup_window_from,
      pickupWindowTo:       input.pickup_window_to,
      deliveryLocationName: input.delivery_location_name,
      deliveryStreet:       input.delivery_street,
      deliveryCity:         input.delivery_city,
      deliveryState:        input.delivery_state,
      deliveryZip:          input.delivery_zip,
      deliveryContactName:  input.delivery_contact_name,
      deliveryContactPhone: input.delivery_contact_phone,
      deliveryWindowFrom:   input.delivery_window_from,
      deliveryWindowTo:     input.delivery_window_to,
    })
    // Clear session after successful booking
    sessions.reset(phone)
    return result

  } else {
    throw new Error(`Unknown tool: ${name}`)
  }
}

module.exports = { processMessage }
