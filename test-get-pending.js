const http = require('http');

function getPending(token) {
  const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/donations/pending',
    method: 'GET',
    headers: token ? { 'Authorization': 'Bearer ' + token } : {}
  };

  const req = http.request(options, res => {
    let body = '';
    res.on('data', d => body += d);
    res.on('end', () => {
      console.log('STATUS', res.statusCode);
      console.log('BODY', body);
    });
  });
  req.on('error', err => console.error('ERR', err));
  req.end();
}

console.log('No token:');
getPending();

setTimeout(() => {
  console.log('\nWith invalid token:');
  getPending('invalidtoken');
}, 1000);

setTimeout(() => {
  console.log('\nWith empty bearer:');
  getPending('');
}, 2000);
