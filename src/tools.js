/**
 * Claude tool definitions for Warp Hitch booking agent
 */

const TOOLS = [
  {
    name: 'get_freight_quote',
    description: 'Get a freight quote from Warp API. Call this once you have collected origin ZIP, destination ZIP, pickup date, number of pallets, and weight per pallet.',
    input_schema: {
      type: 'object',
      properties: {
        origin_zip: { type: 'string', description: 'Origin ZIP code (5 digits)' },
        dest_zip:   { type: 'string', description: 'Destination ZIP code (5 digits)' },
        pickup_date:{ type: 'string', description: 'Pickup date in YYYY-MM-DD format' },
        pallets:    { type: 'number', description: 'Number of pallets' },
        weight_per_pallet: { type: 'number', description: 'Weight per pallet in lbs' },
      },
      required: ['origin_zip', 'dest_zip', 'pickup_date', 'pallets', 'weight_per_pallet'],
    },
  },
  {
    name: 'book_shipment',
    description: 'Book a shipment using a previously obtained quote ID. Only call this after the user has confirmed the quote and provided all address/contact details.',
    input_schema: {
      type: 'object',
      properties: {
        quote_id:               { type: 'string' },
        pallets:                { type: 'number' },
        weight_per_pallet:      { type: 'number' },
        pickup_date:            { type: 'string', description: 'YYYY-MM-DD' },
        pickup_location_name:   { type: 'string', description: 'Shipper company name' },
        pickup_street:          { type: 'string' },
        pickup_city:            { type: 'string' },
        pickup_state:           { type: 'string', description: '2-letter state code' },
        pickup_zip:             { type: 'string' },
        pickup_contact_name:    { type: 'string' },
        pickup_contact_phone:   { type: 'string' },
        pickup_window_from:     { type: 'string', description: 'ISO datetime e.g. 2026-03-20T08:00:00.000Z' },
        pickup_window_to:       { type: 'string', description: 'ISO datetime e.g. 2026-03-20T17:00:00.000Z' },
        delivery_location_name: { type: 'string', description: 'Consignee company name' },
        delivery_street:        { type: 'string' },
        delivery_city:          { type: 'string' },
        delivery_state:         { type: 'string' },
        delivery_zip:           { type: 'string' },
        delivery_contact_name:  { type: 'string' },
        delivery_contact_phone: { type: 'string' },
        delivery_window_from:   { type: 'string' },
        delivery_window_to:     { type: 'string' },
      },
      required: [
        'quote_id', 'pallets', 'weight_per_pallet', 'pickup_date',
        'pickup_location_name', 'pickup_street', 'pickup_city', 'pickup_state', 'pickup_zip',
        'pickup_contact_name', 'pickup_contact_phone', 'pickup_window_from', 'pickup_window_to',
        'delivery_location_name', 'delivery_street', 'delivery_city', 'delivery_state', 'delivery_zip',
        'delivery_contact_name', 'delivery_contact_phone', 'delivery_window_from', 'delivery_window_to',
      ],
    },
  },
]

module.exports = { TOOLS }
