import axios from "axios";
import crypto from "crypto";

const API_KEY = process.env.BINANCE_API_KEY;
const API_SECRET = process.env.BINANCE_API_SECRET;

function sign(query) {
  return crypto.createHmac("sha256", API_SECRET).update(query).digest("hex");
}

async function serverTime() {
  const r = await axios.get("https://api.binance.com/api/v3/time");
  return r.data.serverTime;
}

export default async function handler(req, res) {
  try {
    const timestamp = await serverTime();
    const query = `timestamp=${timestamp}`;
    const signature = sign(query);

    // MASTER SPOT POSITIONS
    const positionsRes = await axios.get(
      `https://api.binance.com/sapi/v1/copytrading/master/position/list?${query}&signature=${signature}`,
      { headers: { "X-MBX-APIKEY": API_KEY } },
    );

    const positions = positionsRes.data.positions.filter(
      (p) => Number(p.quantity) > 0,
    );

    // PRICES
    const pricesRes = await axios.get(
      "https://api.binance.com/api/v3/ticker/price",
    );
    const prices = Object.fromEntries(
      pricesRes.data.map((p) => [p.symbol, Number(p.price)]),
    );

    const snapshot = positions.map((p) => {
      const price = prices[p.symbol] || 0;
      const qty = Number(p.quantity);
      const avg = Number(p.averagePrice);

      return {
        symbol: p.symbol,
        position: qty,
        avgPrice: avg,
        currentPrice: price,
        currentValue: qty * price,
        unrealizedPnL: (price - avg) * qty,
      };
    });

    res.status(200).json({
      timestamp: new Date().toISOString(),
      snapshot,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
