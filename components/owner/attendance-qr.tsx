"use client";

import { useEffect, useRef } from "react";
import QRCode from "qrcode";

export function AttendanceQrImage({ code }: { code: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const target = canvas.current;
    if (!target) {
      return;
    }
    void QRCode.toCanvas(target, code, { margin: 1, width: 220, errorCorrectionLevel: "M" });
  }, [code]);

  return <canvas ref={canvas} role="img" aria-label="Member attendance code" className="rounded-lg border border-border" />;
}
