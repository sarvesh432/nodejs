const http = require('http');
const request = require('supertest');
const { server, requestHandler, PORT } = require('./index');

afterAll((done) => {
  if (server.listening) {
    server.close(done);
  } else {
    done();
  }
});

describe('PORT configuration', () => {
  it('should default to 3000 when PORT env is not set', () => {
    // PORT is loaded at require-time; the default in index.js is 3000
    expect(Number(PORT)).toBe(3000);
  });
});

describe('requestHandler', () => {
  it('should set status code to 200', (done) => {
    const req = new http.IncomingMessage();
    const res = new http.ServerResponse(req);

    const origEnd = res.end.bind(res);
    res.end = function (...args) {
      expect(res.statusCode).toBe(200);
      origEnd(...args);
      done();
    };

    requestHandler(req, res);
  });

  it('should set Content-Type header to text/plain', (done) => {
    const req = new http.IncomingMessage();
    const res = new http.ServerResponse(req);

    const origEnd = res.end.bind(res);
    res.end = function (...args) {
      expect(res.getHeader('Content-Type')).toBe('text/plain');
      origEnd(...args);
      done();
    };

    requestHandler(req, res);
  });

  it('should respond with "Hello World!"', (done) => {
    const req = new http.IncomingMessage();
    const res = new http.ServerResponse(req);

    const origEnd = res.end.bind(res);
    res.end = function (body, ...rest) {
      expect(body).toBe('Hello World!');
      origEnd(body, ...rest);
      done();
    };

    requestHandler(req, res);
  });
});

describe('HTTP server (integration)', () => {
  it('GET / should return 200', async () => {
    const res = await request(server).get('/');
    expect(res.status).toBe(200);
  });

  it('GET / should return text/plain content type', async () => {
    const res = await request(server).get('/');
    expect(res.headers['content-type']).toMatch(/text\/plain/);
  });

  it('GET / should return "Hello World!" body', async () => {
    const res = await request(server).get('/');
    expect(res.text).toBe('Hello World!');
  });

  it('should respond to any path with the same handler', async () => {
    const res = await request(server).get('/any/random/path');
    expect(res.status).toBe(200);
    expect(res.text).toBe('Hello World!');
  });

  it('should respond to POST requests', async () => {
    const res = await request(server).post('/');
    expect(res.status).toBe(200);
    expect(res.text).toBe('Hello World!');
  });

  it('should respond to PUT requests', async () => {
    const res = await request(server).put('/');
    expect(res.status).toBe(200);
    expect(res.text).toBe('Hello World!');
  });

  it('should respond to DELETE requests', async () => {
    const res = await request(server).delete('/');
    expect(res.status).toBe(200);
    expect(res.text).toBe('Hello World!');
  });
});

describe('server.listen (startup branch)', () => {
  it('should be able to start listening and then close', (done) => {
    const testPort = 0; // OS picks a free port
    server.listen(testPort, () => {
      expect(server.listening).toBe(true);
      server.close(done);
    });
  });

  it('should start listening when run as main module', (done) => {
    const { spawn } = require('child_process');
    const child = spawn(process.execPath, ['index.js'], {
      cwd: __dirname,
      env: { ...process.env, PORT: '0' },
    });

    child.stdout.on('data', (data) => {
      const output = data.toString();
      expect(output).toMatch(/Server running at/);
      child.kill();
      done();
    });

    child.on('error', done);
  });
});

describe('server export', () => {
  it('should export a valid http.Server instance', () => {
    expect(server).toBeInstanceOf(http.Server);
  });

  it('should export requestHandler as a function', () => {
    expect(typeof requestHandler).toBe('function');
  });

  it('should export PORT', () => {
    expect(PORT).toBeDefined();
  });
});
