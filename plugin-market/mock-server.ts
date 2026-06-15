/**
 * Mock metadata service for the plugin market.
 * Implements the API conventions:
 *   GET /api/market/plugins?category=&q=
 *   GET /api/market/plugins/:id
 */
import http from 'http';
import { plugins } from './src/data/plugins';

const PORT = process.env.PORT || 3001;

function sendJson(res: http.ServerResponse, status: number, data: unknown) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(body);
}

function listPlugins(category: string, q: string) {
  let result = [...plugins];
  if (category && category !== 'all') {
    result = result.filter((p) => p.category === category);
  }
  if (q) {
    const keyword = q.toLowerCase().trim();
    result = result.filter(
      (p) =>
        p.name.toLowerCase().includes(keyword) ||
        p.tags.some((tag) => tag.toLowerCase().includes(keyword)) ||
        p.description.toLowerCase().includes(keyword)
    );
  }
  return result.sort((a, b) => b.downloadCount - a.downloadCount);
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  if (req.method !== 'GET' || !req.url) {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host}`);
  const matchList = url.pathname.match(/^\/api\/market\/plugins\/?$/);
  const matchDetail = url.pathname.match(/^\/api\/market\/plugins\/(.+)$/);

  if (matchList) {
    const category = url.searchParams.get('category') || '';
    const q = url.searchParams.get('q') || '';
    const result = listPlugins(category, q);
    sendJson(res, 200, result);
    return;
  }

  if (matchDetail) {
    const id = decodeURIComponent(matchDetail[1]);
    const plugin = plugins.find((p) => p.id === id);
    if (!plugin) {
      sendJson(res, 404, { error: 'Plugin not found' });
      return;
    }
    sendJson(res, 200, plugin);
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`Mock plugin market server running at http://localhost:${PORT}`);
  console.log('Endpoints:');
  console.log(`  GET http://localhost:${PORT}/api/market/plugins?category=&q=`);
  console.log(`  GET http://localhost:${PORT}/api/market/plugins/:id`);
});
