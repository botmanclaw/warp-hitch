const fetch = require('node-fetch')

const BASE = process.env.WARP_API_BASE || 'https://gw.wearewarp.com/api/v1'
const headers = () => ({
  'Content-Type': 'application/json',
  apikey: process.env.WARP_API_KEY,
})

/** Get a freight quote. Returns { quote_id, price, shipmentType, transit_days } */
async function getQuote({ originZip, destZip, pickupDate, pallets, weightPerPallet }) {
  const totalWeight = pallets * weightPerPallet
  const apiQty = pallets >= 3 ? 24 : pallets

  const body = {
    pickupDate,
    pickupInfo: { zipcode: originZip },
    deliveryInfo: { zipcode: destZip },
    listItems: [{
      name: 'Pallet',
      height: 48, length: 48, width: 40,
      sizeUnit: 'IN',
      quantity: apiQty,
      totalWeight,
      weightUnit: 'lbs',
      stackable: false,
    }],
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 20000)
  try {
    const res = await fetch(`${BASE}/freights/quote`, {
      method: 'POST', headers: headers(),
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.message || `Quote failed: ${res.status}`)
    return {
      quote_id: data.quote_id,
      price: data.price?.amount,
      currency: data.price?.currency_code || 'USD',
      shipmentType: data.shipmentType,
      transit_days: data.transit_time_days,
      expiration: data.expiration_time_utc,
    }
  } finally {
    clearTimeout(timeout)
  }
}

/** Book a shipment. Returns { trackingNumber, orderId } */
async function bookShipment({
  quoteId,
  pickupDate,
  pickupLocationName, pickupStreet, pickupCity, pickupState, pickupZip,
  pickupContactName, pickupContactPhone,
  pickupWindowFrom, pickupWindowTo,
  deliveryLocationName, deliveryStreet, deliveryCity, deliveryState, deliveryZip,
  deliveryContactName, deliveryContactPhone,
  deliveryWindowFrom, deliveryWindowTo,
  pallets, weightPerPallet,
}) {
  const totalWeight = pallets * weightPerPallet
  const apiQty = pallets >= 3 ? 24 : pallets

  const body = {
    quoteId,
    pickupInfo: {
      locationName: pickupLocationName,
      contactName: pickupContactName,
      contactPhone: pickupContactPhone,
      address: { street: pickupStreet, city: pickupCity, state: pickupState, zipcode: pickupZip },
      windowTime: { from: pickupWindowFrom, to: pickupWindowTo },
    },
    deliveryInfo: {
      locationName: deliveryLocationName,
      contactName: deliveryContactName,
      contactPhone: deliveryContactPhone,
      address: { street: deliveryStreet, city: deliveryCity, state: deliveryState, zipcode: deliveryZip },
      windowTime: { from: deliveryWindowFrom, to: deliveryWindowTo },
    },
    listItems: [{
      name: 'Pallet',
      packaging: 'Pallet',
      height: 48, length: 48, width: 40,
      sizeUnit: 'IN',
      quantity: apiQty,
      totalWeight,
      weightUnit: 'lbs',
      stackable: false,
    }],
  }

  const res = await fetch(`${BASE}/freights/booking`, {
    method: 'POST', headers: headers(),
    body: JSON.stringify(body),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.message || `Booking failed: ${res.status}`)
  return {
    trackingNumber: data.trackingNumber,
    orderId: data.orderId,
    shipmentId: data.shipmentId,
    orderNumber: data.orderNumber,
  }
}

module.exports = { getQuote, bookShipment }
