import React from 'react';
import { LOGO_LIGHT_URL } from '../constants';

interface SecurityWatermarkLayerProps {
  serialId: string;
}

const SecurityWatermarkLayer: React.FC<SecurityWatermarkLayerProps> = ({ serialId }) => {
  const rows = [0, 1, 2, 3, 4, 5, 6];
  const cols = [0, 1, 2];

  return (
    <div
      className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Centered Institutional Crest Watermark */}
      <div
        className="absolute inset-0 flex items-center justify-center opacity-[0.04]"
        style={{
          backgroundImage: `url(${LOGO_LIGHT_URL})`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center center',
          backgroundSize: '360px auto'
        }}
      />

      {/* Full-Page Repeating Diagonal Verified Security Micro-Text */}
      <div
        className="absolute -inset-24 flex flex-col justify-between py-6 opacity-[0.055]"
        style={{ transform: 'rotate(-28deg)' }}
      >
        {rows.map((r) => (
          <div
            key={r}
            className="flex justify-around items-center gap-10 whitespace-nowrap"
            style={{ marginLeft: r % 2 === 0 ? '0px' : '90px' }}
          >
            {cols.map((c) => (
              <div key={c} className="text-center tracking-[0.22em]">
                <span className="font-seal text-[13px] font-bold uppercase text-slate-900 block">
                  REDBIRD INTERNATIONAL · VERIFIED RECORD
                </span>
                <span className="font-ledger text-[9px] uppercase text-slate-800 block mt-0.5">
                  AUTHENTICATED ELECTRONIC LEDGER · {serialId}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Subtle Perimeter Guilloche Double Hairline */}
      <div className="absolute inset-3 border border-slate-300/60 pointer-events-none" />
      <div className="absolute inset-4 border border-slate-200/70 pointer-events-none" />
    </div>
  );
};

export default SecurityWatermarkLayer;
