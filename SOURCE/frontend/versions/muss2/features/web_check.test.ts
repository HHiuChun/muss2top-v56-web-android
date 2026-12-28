import { describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { WebCheck, webChecksum, isCheck } from './web_check';
import { ChecksumResponsePacket } from '../../shared/packets/ClientToServerPackets';

const bytes = new TextEncoder().encode('local test module');
const entry = '/assets/index-T44.js';
const profile = {
  version: 1, settings: { webPcCheck: 'web-module-v1' }, channel: 20, entry,
  sha256: createHash('sha256').update(bytes).digest('hex'),
};
const frame = (n = 19) => new DataView(Uint8Array.of(193,6,3,0,n,0).buffer);
const load = (p: unknown, content = bytes) => vi.fn(async (url: string) =>
  url === entry ? new Response(content) : Response.json(p));

describe('Web PC game check', () => {
  it('accepts the aligned game request only', () => {
    expect(isCheck(frame())).toBe(true);
    for (const values of [[193,5,3,1,2],[195,6,3,0,0,0],[193,6,4,0,0,0],[193,6,3],[193,7,3,0,0,0]])
      expect(isCheck(new DataView(Uint8Array.from(values).buffer))).toBe(false);
  });
  it('checks the full module hash before calculating this web build checksum', async () => {
    const value = await webChecksum(19,entry,load(profile));
    const expected = createHash('sha256').update('MUSS2/WebPC/v1').update(Uint8Array.of(19,0))
      .update(new Uint8Array(Buffer.from(profile.sha256,'hex'))).digest().readUInt32LE(0);
    expect(value).toBe(expected);
    expect(await webChecksum(20,entry,load(profile))).not.toBe(value);
  });
  it('fails closed for missing, native-only, wrong-channel, or mismatched deployments', async () => {
    for (const bad of [null,{}, {...profile,settings:{}}, {...profile,channel:21},
      {...profile,entry:'/another.js'}, {...profile,version:2}, {...profile,sha256:'x'}]) {
      const get = load(bad);
      await expect(webChecksum(9,entry,get)).rejects.toThrow();
      expect(get).toHaveBeenCalledTimes(1);
    }
    await expect(webChecksum(9,entry,load(profile,Uint8Array.of(1,2)))).rejects.toThrow();
    await expect(webChecksum(9,entry,async () => new Response(null,{status:404}))).rejects.toThrow();
  });
  it('sends one response for the newest active request with the result from the web bundle', async () => {
    const sock = {} as WebSocket;
    const sent: DataView[] = [];
    const client = new WebCheck(async n => n + 7);
    const run = (n:number) => client.receive(sock,frame(n),()=>true,p => sent.push(p));
    await Promise.all([run(50), run(87)]);
    expect(sent).toHaveLength(1);
    expect(new ChecksumResponsePacket(sent[0]).Checksum).toBe(94);
    expect(sent[0].byteLength).toBe(ChecksumResponsePacket.Length);
    await run(65);
    expect(sent).toHaveLength(2);
  });
  it('drops a late answer if the socket closes or changes, with no retry or fallback on error', async () => {
    const sock = {} as WebSocket;
    const send = vi.fn();
    const client = new WebCheck(async () => 51);
    let valid = true;
    const task = client.receive(sock,frame(),()=>valid,send);
    valid = false;
    await task;
    await client.receive(sock,frame(),()=>false,send);
    const error = new WebCheck(async () => {throw Error('no policy');});
    expect(await error.receive(sock,frame(),()=>true,send)).toBe('blocked');
    expect(send).not.toHaveBeenCalled();
  });
});
