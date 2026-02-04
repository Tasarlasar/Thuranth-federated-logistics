const http = require('http');

function testAPI() {
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/health',
    method: 'GET'
  };

  const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    res.on('end', () => {
      console.log('API Response:', JSON.parse(data));
    });
  });

  req.on('error', (err) => {
    console.error('API Error:', err.message);
  });

  req.end();
}

testAPI();