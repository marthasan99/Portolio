// npm install axios crypto
const axios = require("axios");
const crypto = require("crypto");

const API_KEY =
  "jNJustLD4GUiTb1B21FFQZUeIIgMCuNIl394OyM6vUgsyZErvo2SgwCk6nA4nxK3";
const API_SECRET =
  "DlNORkjKIsIFAuspm6yEkemmNA4bpou6jblj8dM997NlOzt0jObWz9yZt59Ck42Y";

function sign(queryString) {
  return crypto
    .createHmac("sha256", API_SECRET)
    .update(queryString)
    .digest("hex");
}

async function getServerTime() {
  const res = await axios.get("https://api.binance.com/api/v3/time");
  return res.data.serverTime;
}

async function getOpenOrders() {
  const timestamp = await getServerTime();
  const queryString = `timestamp=${timestamp}`;
  const signature = sign(queryString);

  const url = `https://api.binance.com/sapi/v1/copytrading/master/order/list?${queryString}&signature=${signature}`;
  const res = await axios.get(url, { headers: { "X-MBX-APIKEY": API_KEY } });

  const orders = res.data.orders
    .filter((o) => o.status === "NEW") // only open orders
    .map((o) => ({
      symbol: o.symbol,
      side: o.side,
      quantity: parseFloat(o.quantity),
      price: parseFloat(o.price),
      type: o.type,
    }));

  console.log(JSON.stringify(orders, null, 2));
}

getOpenOrders();
