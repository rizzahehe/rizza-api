
const http = require('http');
const { URL } = require('url');

let books = [
  { id: 1, title: '1984', author: 'George Orwell', genre: 'Dystopian', year: 1949, price: 350, stock: 12 }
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

  // GET /books (list all)
  if (path === '/books' && method === 'GET') {
    return json(res, 200, books);
  }

  // POST /books (create new)
  if (path === '/books' && method === 'POST') {
    return readBody(req, (err, data) => {
      if (err) return json(res, 400, { error: 'Invalid JSON' });

      let { title, author, genre, year, price, stock } = data || {};
      const yearNum = Number(year);
      const priceNum = Number(price);
      const stockNum = Number(stock);

      if (!title || !author || !genre || Number.isNaN(yearNum) || Number.isNaN(priceNum) || Number.isNaN(stockNum)) {
        return json(res, 400, { error: 'title, author, genre, year, price, and stock are required and must be valid' });
      }

      const book = { id: nextId++, title, author, genre, year: yearNum, price: priceNum, stock: stockNum };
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
          const yearNum = Number(data.year);
          const priceNum = Number(data.price);
          const stockNum = Number(data.stock);
          if (!data.title || !data.author || !data.genre || Number.isNaN(yearNum) || Number.isNaN(priceNum) || Number.isNaN(stockNum)) {
            return json(res, 400, { error: 'All fields required for PUT' });
          }
          books[idx] = { id, title: data.title, author: data.author, genre: data.genre, year: yearNum, price: priceNum, stock: stockNum };
        } else { // PATCH
          const current = books[idx];
          books[idx] = {
            id,
            title: data.title ?? current.title,
            author: data.author ?? current.author,
            genre: data.genre ?? current.genre,
            year: data.year !== undefined ? Number(data.year) : current.year,
            price: data.price !== undefined ? Number(data.price) : current.price,
            stock: data.stock !== undefined ? Number(data.stock) : current.stock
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
