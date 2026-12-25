import { describe, expect, it } from 'vitest';
import { stringToBytes, Xor3Byte } from '@/controllers/net';
import { registrationError, registrationPacket, RegistrationRequest } from './registration';

const sample = { id: 'QaDemo21', password: 'QA-only42!', pin: '0012345' };
const client = { version:[52,48,48,48,49], serial:Array(16).fill(51), tick:0x01020304 };
const response = (...bytes:number[]) => new DataView(Uint8Array.from(bytes).buffer);
describe('MUSS2 PC registration', () => {
  it('preserves case and leading zeroes and accepts native limits', () => {
    expect(registrationError(sample)).toBeUndefined();
    expect(registrationError({ ...sample, id:'A123456789' })).toBeUndefined();
    expect(registrationError({ ...sample, id:'abC0' })).toBeUndefined();
  });
  it('rejects invalid lengths and unrepresentable characters without truncating', () => {
    for (const change of [
      {id:'abc'}, {id:'12345678901'}, {id:'name_'}, {id:'a b c'}, {id:'TênViệt'},
      {password:''}, {password:'12345678901'}, {password:'abc '}, {password:'a\0b'},
      {password:'đẹp'}, {pin:'123456'}, {pin:'12345678'}, {pin:'123456A'}, {pin:'1234567\n'},
    ]) {
      expect(registrationError({...sample, ...change})).toBeTruthy();
      expect(() => registrationPacket({...sample,...change},client)).toThrow();
    }
  });
  it('matches the native registration layout before Session transport', () => {
    const packet=registrationPacket(sample,client);
    const b=new Uint8Array(packet.buffer);
    expect(b.length).toBe(59);
    expect([...b.slice(0,4)]).toEqual([195,59,241,18]);
    [sample.id,sample.password,sample.pin].forEach((s,i)=>{
      const encoded=stringToBytes(s,10);
      Xor3Byte(encoded);
      expect(b.slice(4+10*i,14+10*i)).toEqual(encoded);
    });
    expect(packet.getUint32(34,true)).toBe(client.tick);
    expect([...b.slice(38,43)]).toEqual(client.version);
    expect([...b.slice(43)]).toEqual(client.serial);
    for (const change of [{version:[1]}, {serial:[]}, {tick:NaN}, {tick:0x100000000}])
      expect(()=>registrationPacket(sample,{...client,...change})).toThrow();
  });
  it('waits for one precise reply on the original game socket', () => {
    const req=new RegistrationRequest(), socket={};
    const ok=response(193,5,241,18,1);
    expect(req.receive(socket,ok)).toBeUndefined();
    expect(req.begin(socket)).toBe(true);
    expect(req.begin(socket)).toBe(false);
    expect(req.receive({},ok)).toBeUndefined();
    for(const other of [[193,4,241,18],[193,6,241,18,1,0],[193,5,241,1,1],[193,5,241,18,3],[193,9,241,18,1],[193,5,242,18,1],[195,5,241,18,1]])
      expect(req.receive(socket,response(...other))).toBeUndefined();
    expect(req.receive(socket,ok)).toBe(1);
    expect(req.receive(socket,ok)).toBeUndefined();
  });
  it('recognizes rejection without treating it as login or dispatching another request', () => {
    for (const code of [0,2]) {
      const req=new RegistrationRequest(), socket={};
      req.begin(socket);
      expect(req.receive(socket,response(193,5,241,18,code))).toBe(code);
      expect(req.pending).toBe(false);
    }
  });
  it('discards late results after cancellation or timeout', () => {
    const req=new RegistrationRequest(), socket={};
    req.begin(socket);
    req.clear();
    expect(req.receive(socket,response(193,5,241,18,1))).toBeUndefined();
    expect(req.pending).toBe(false);
  });
});
