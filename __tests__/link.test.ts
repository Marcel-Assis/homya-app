import { conviteDoLink } from '@/dados/regras/link';

describe('convite pelo link', () => {
  it('lê o código do link do site e do esquema do app', () => {
    expect(conviteDoLink('https://homya.app/?convite=A1B2C3')).toBe('A1B2C3');
    expect(conviteDoLink('homya://?convite=a1b2c3')).toBe('A1B2C3');
    expect(conviteDoLink('https://homya.app/?casa=x&convite=ABC123#topo')).toBe('ABC123');
  });
  it('ignora link sem convite ou com código estranho', () => {
    expect(conviteDoLink('https://homya.app/')).toBeNull();
    expect(conviteDoLink('https://homya.app/?convite=')).toBeNull();
    expect(conviteDoLink('https://homya.app/?convite=%E0%A4%A')).toBeNull();
    expect(conviteDoLink('https://homya.app/?convite=<script>')).toBeNull();
    expect(conviteDoLink(null)).toBeNull();
  });
});
