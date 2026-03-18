/**
 * In-memory conversation session store keyed by phone number.
 * Each session holds the full message history for Claude.
 * Sessions expire after 2 hours of inactivity.
 */

const sessions = new Map()
const TTL_MS = 2 * 60 * 60 * 1000  // 2 hours

function get(phone) {
  const s = sessions.get(phone)
  if (!s) return null
  if (Date.now() - s.lastAt > TTL_MS) {
    sessions.delete(phone)
    return null
  }
  s.lastAt = Date.now()
  return s
}

function getOrCreate(phone) {
  let s = get(phone)
  if (!s) {
    s = { phone, messages: [], lastAt: Date.now(), quoteCache: null }
    sessions.set(phone, s)
  }
  return s
}

function addMessage(phone, role, content) {
  const s = getOrCreate(phone)
  s.messages.push({ role, content })
  s.lastAt = Date.now()
}

function setQuote(phone, quote) {
  const s = getOrCreate(phone)
  s.quoteCache = quote
}

function getQuote(phone) {
  return get(phone)?.quoteCache ?? null
}

function reset(phone) {
  sessions.delete(phone)
}

module.exports = { getOrCreate, addMessage, setQuote, getQuote, reset }
