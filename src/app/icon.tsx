import { ImageResponse } from 'next/og';

export const size = { width: 48, height: 48 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(<div style={{
    display: 'flex', width: '100%', height: '100%', alignItems: 'flex-end', justifyContent: 'center',
    paddingBottom: 11, gap: 4, borderRadius: 11, background: '#5729ce',
  }}>
    <span style={{ width: 4, height: 8, borderRadius: 2, background: '#fff' }} />
    <span style={{ width: 4, height: 16, borderRadius: 2, background: '#fff' }} />
    <span style={{ width: 4, height: 25, borderRadius: 2, background: '#fff' }} />
  </div>, size);
}
