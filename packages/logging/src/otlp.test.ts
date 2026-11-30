import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createLogger, initLogger } from 'evlog';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { otlpDrain } from './otlp';
import { runtimeLoggingOptions } from './privacy';

/*
 * What an OpenTelemetry backend receives. A collector stands in for it, and events go through
 * the production logger setup and drain, so the bytes checked are the bytes a vendor would store.
 */
const received: string[] = [];
let collector: Server;

beforeAll(async () => {
    collector = createServer((request, response) => {
        let body = '';
        request.on('data', (chunk) => (body += chunk));
        request.on('end', () => {
            received.push(body);
            response.writeHead(200, { 'content-type': 'application/json' }).end('{}');
        });
    });
    await new Promise<void>((resolve) => collector.listen(0, '127.0.0.1', resolve));
    const { port } = collector.address() as AddressInfo;
    vi.stubEnv('OTEL_EXPORTER_OTLP_ENDPOINT', `http://127.0.0.1:${port}`);
    initLogger({ ...runtimeLoggingOptions, silent: true, drain: otlpDrain() });
});

afterAll(() => {
    vi.unstubAllEnvs();
    collector.close();
});

async function exported(fields: Record<string, unknown>) {
    const before = received.length;
    createLogger(fields).emit();
    await vi.waitFor(() => expect(received.length).toBeGreaterThan(before));
    return received.slice(before).join('\n');
}

describe('logs sent to an OpenTelemetry backend', () => {
    it('carry the request but none of the person’s details or secrets', async () => {
        const sent = await exported({
            method: 'POST',
            path: '/api/todos?secret=query-secret',
            status: 201,
            user: { id: 'u_1', email: 'someone@example.com' },
            body: { title: 'buy milk' },
            headers: { authorization: 'Bearer header-secret' },
            sessionToken: 'session-secret',
        });
        expect(sent).toContain('/api/todos');
        for (const value of [
            'query-secret',
            'someone@example.com',
            'buy milk',
            'header-secret',
            'session-secret',
        ])
            expect(sent).not.toContain(value);
    });

    it('keep only the allowlisted fields of an auth request', async () => {
        const sent = await exported({
            method: 'POST',
            path: '/api/auth/sign-in/email',
            status: 200,
            account: { displayName: 'Some Person' },
            ip: '203.0.113.9',
        });
        expect(sent).toContain('/api/auth/sign-in/email');
        expect(sent).not.toContain('Some Person');
        expect(sent).not.toContain('203.0.113.9');
    });
});
