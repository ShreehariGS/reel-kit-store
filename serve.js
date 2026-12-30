const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const PRIVATE_DIR = path.join(ROOT, 'private');
const PRODUCT_FILE = path.join(PRIVATE_DIR, 'realistic-3d-explainers.skill.zip');
const PRODUCT_FILENAME = 'realistic-3d-explainers.skill.zip';
const ORDERS_FILE = path.join(PRIVATE_DIR, 'orders.json');
const PORT = Number(process.env.PORT) || 4173;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.json': 'application/json',
  '.zip': 'application/zip',
};

function ensurePrivateStore() {
  if (!fs.existsSync(PRIVATE_DIR)) fs.mkdirSync(PRIVATE_DIR, { recursive: true });
  if (!fs.existsSync(ORDERS_FILE)) fs.writeFileSync(ORDERS_FILE, '[]', 'utf8');
}

function readOrders() {
  ensurePrivateStore();
  try {
    return JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8'));
  } catch (_) {
    return [];
  }
}

function writeOrders(orders) {
  ensurePrivateStore();
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), 'utf8');
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 100_000) {
        reject(new Error('Body too large'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function makeLicence() {
  const a = crypto.randomBytes(2).toString('hex').toUpperCase();
  const b = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `TRK-${a}-${b}`;
}

function makePaymentId() {
  return 'pay_DEMO' + crypto.randomBytes(4).toString('hex').toUpperCase();
}

http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const urlPath = decodeURIComponent(parsedUrl.pathname);

  // ---- API: Create order & issue download token (demo payment mode) ----
  // Before going live, verify the Razorpay/Stripe payment signature here
  // before creating the order record and issuing the download token.
  if (urlPath === '/api/orders' && req.method === 'POST') {
    try {
      const raw = await readBody(req);
      const body = JSON.parse(raw || '{}');
      const email = String(body.email || '').trim().toLowerCase();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return sendJson(res, 400, { error: 'Please enter a valid email address.' });
      }
      if (!fs.existsSync(PRODUCT_FILE)) {
        return sendJson(res, 500, { error: 'Product file is missing on server.' });
      }

      const fileSize = fs.statSync(PRODUCT_FILE).size;
      const order = {
        email,
        paymentId: makePaymentId(),
        licence: makeLicence(),
        token: crypto.randomBytes(24).toString('hex'),
        fileName: PRODUCT_FILENAME,
        fileSize,
        amount: 499,
        currency: 'INR',
        createdAt: new Date().toISOString(),
      };

      const orders = readOrders();
      orders.push(order);
      writeOrders(orders);

      return sendJson(res, 201, {
        email: order.email,
        paymentId: order.paymentId,
        licence: order.licence,
        fileName: order.fileName,
        fileSize: order.fileSize,
        downloadUrl: `/api/download?token=${order.token}`,
      });
    } catch (_) {
      return sendJson(res, 400, { error: 'Invalid request.' });
    }
  }

  // ---- API: Look up existing order for "Download again" ----
  if (urlPath === '/api/lookup' && req.method === 'POST') {
    try {
      const raw = await readBody(req);
      const body = JSON.parse(raw || '{}');
      const email = String(body.email || '').trim().toLowerCase();
      const paymentId = String(body.paymentId || '').trim();
      if (!email || !paymentId) {
        return sendJson(res, 400, { error: 'Enter both your email and payment ID.' });
      }

      const orders = readOrders();
      const order = orders.find(
        (o) => o.email === email && o.paymentId.toLowerCase() === paymentId.toLowerCase()
      );
      if (!order) {
        return sendJson(res, 404, {
          error: 'No matching order found. Check the email and payment ID used at checkout.',
        });
      }

      return sendJson(res, 200, {
        email: order.email,
        paymentId: order.paymentId,
        licence: order.licence,
        fileName: order.fileName,
        fileSize: order.fileSize,
        downloadUrl: `/api/download?token=${order.token}`,
      });
    } catch (_) {
      return sendJson(res, 400, { error: 'Invalid request.' });
    }
  }

  // ---- API: Stream protected ZIP deliverable only with valid token ----
  if (urlPath === '/api/download' && req.method === 'GET') {
    const token = parsedUrl.searchParams.get('token') || '';
    if (!token) {
      return sendJson(res, 403, { error: 'Missing download token.' });
    }

    const orders = readOrders();
    const order = orders.find((o) => o.token === token);
    if (!order) {
      return sendJson(res, 403, { error: 'Invalid or expired download link.' });
    }
    if (!fs.existsSync(PRODUCT_FILE)) {
      return sendJson(res, 404, { error: 'Product file not found.' });
    }

    const stat = fs.statSync(PRODUCT_FILE);
    res.writeHead(200, {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${PRODUCT_FILENAME}"`,
      'Content-Length': stat.size,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    fs.createReadStream(PRODUCT_FILE).pipe(res);
    return;
  }

  // ---- Block direct access to /private ----
  if (urlPath === '/private' || urlPath.startsWith('/private/')) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }

  // ---- Static file serving ----
  let filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
  if (!path.resolve(filePath).startsWith(ROOT) || path.resolve(filePath).startsWith(PRIVATE_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(ROOT, 'index.html');
  }

  const stat = fs.statSync(filePath);
  const total = stat.size;
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';
  const range = req.headers.range;

  if (range && (ext === '.mp4' || ext === '.webm')) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10) || 0;
    const end = parts[1] ? parseInt(parts[1], 10) : total - 1;
    const safeEnd = Math.min(end, total - 1);
    const chunkSize = safeEnd - start + 1;

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${safeEnd}/${total}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': contentType,
    });
    fs.createReadStream(filePath, { start, end: safeEnd }).pipe(res);
    return;
  }

  const headers = {
    'Content-Length': total,
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
  };
  if (ext === '.html' || ext === '.js' || ext === '.css') {
    headers['Cache-Control'] = 'no-cache';
  }
  res.writeHead(200, headers);
  fs.createReadStream(filePath).pipe(res);
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Serving reel-kit-store at http://127.0.0.1:${PORT}`);
});
