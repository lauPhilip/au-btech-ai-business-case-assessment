/* A local PeerJS broker on 127.0.0.1:9000, so live-room tests never depend on the public broker. Started by playwright.config.ts. */
import { PeerServer } from 'peer';

PeerServer({ port: 9000, path: '/', host: '127.0.0.1' });
