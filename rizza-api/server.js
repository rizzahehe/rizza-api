// server.js — Bookstore API using Node.js core HTTP module
const http = require('http');
const { URL } = require('url');

let books = [
  { id: 1, title: '1984', author: 'George Orwell', price: 350 }
];
let nextId = 2;

function json(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}
const notFound = res => json(res, 404, { error: 'Not found' });

function readBody(req, cb) {
  let body = '';
  req.on('data', chunk => (body += chunk));
  req.on('end', () => {
    try { cb(null, body ? JSON.parse(body) : {}); }
    catch (e) { cb(e); }
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname;
  const method = req.method;

  // Welcome
  if (path === '/' && method === 'GET') {
    return json(res, 200, { message: 'Bookstore API. Use /books' });
  }

  // GET /books (list)
  if (path === '/books' && method === 'GET') {
    return json(res, 200, books);
  }

  // POST /books (create)
  if (path === '/books' && method === 'POST') {
    return readBody(req, (err, data) => {
      if (err) return json(res, 400, { error: 'Invalid JSON' });
      let { title, author, price } = data || {};
      const priceNum = Number(price);
      if (!title || !author || Number.isNaN(priceNum)) {
        return json(res, 400, { error: 'title, author, and numeric price are required' });
      }
      const book = { id: nextId++, title, author, price: priceNum };
      books.push(book);
      return json(res, 201, book);
    });
  }

  // Routes with id: /books/:id
  const match = path.match(/^\/books\/(\d+)$/);
  if (match) {
    const id = Number(match[1]);
    const idx = books.findIndex(x => x.id === id);

    if (method === 'GET') {
      if (idx === -1) return notFound(res);
      return json(res, 200, books[idx]);
    }

    if (method === 'PUT' || method === 'PATCH') {
      return readBody(req, (err, data) => {
        if (err) return json(res, 400, { error: 'Invalid JSON' });
        if (idx === -1) return notFound(res);

        if (method === 'PUT') {
          const priceNum = Number(data.price);
          if (!data.title || !data.author || Number.isNaN(priceNum)) {
            return json(res, 400, { error: 'title, author, and numeric price are required' });
          }
          books[idx] = { id, title: data.title, author: data.author, price: priceNum };
        } else { // PATCH (partial)
          const current = books[idx];
          const priceNum = data.price !== undefined ? Number(data.price) : current.price;
          if (data.price !== undefined && Number.isNaN(priceNum)) {
            return json(res, 400, { error: 'price must be numeric' });
          }
          books[idx] = {
            id,
            title: data.title ?? current.title,
            author: data.author ?? current.author,
            price: priceNum
          };
        }
        return json(res, 200, books[idx]);
      });
    }

    if (method === 'DELETE') {
      if (idx === -1) return notFound(res);
      const deleted = books.splice(idx, 1)[0];
      return json(res, 200, deleted);
    }
  }

  // Fallback
  return json(res, 404, { error: 'Route not found' });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
