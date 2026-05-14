const http = require('http');

const data = JSON.stringify({
  username: 'node_test',
  email: 'node_testuser@example.com',
  password: 'Password123!',
  phone: '123456'
});

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/register',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(data)
  },
  timeout: 10000,
};

const req = http.request(options, (res) => {
  let body = '';
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => {
    console.log('STATUS', res.statusCode);
    console.log('HEADERS', res.headers);
    console.log('BODY', body);
  });
});

req.on('error', (err) => {
  console.error('REQUEST ERROR', err.message);
});

req.on('timeout', () => {
  console.error('REQUEST TIMED OUT');
  req.destroy();
});

req.write(data);
req.end();
