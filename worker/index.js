import {Room} from './room.js';
export {Room};
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', {status: 426});
      // 다른 사이트에서 몰래 붙는 것을 막는다
      const origin = req.headers.get('Origin');
      if (!origin || new URL(origin).host !== url.host) return new Response('forbidden', {status: 403});
      return env.ROOM.getByName('main').fetch(req);
    }
    return env.ASSETS.fetch(req);
  }
};
