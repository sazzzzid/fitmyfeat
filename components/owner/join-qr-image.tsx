"use client";

import { useEffect, type RefObject } from "react";
import QRCode from "qrcode";

const QR_OPTIONS = { margin: 2, width: 240, errorCorrectionLevel: "M" } as const;

/** Draws the server payload. The join code alone is never encoded. */
export function JoinQrImage({
  payload,
  canvasRef,
}: {
  payload: string;
  canvasRef: RefObject<HTMLCanvasElement | null>;
}) {
  useEffect(() => {
    const target = canvasRef.current;
    if (!target) {
      return;
    }
    let active = true;
    const offscreen = document.createElement("canvas");
    void QRCode.toCanvas(offscreen, payload, QR_OPTIONS)
      .then(() => {
        if (!active) {
          return;
        }
        const visible = canvasRef.current;
        if (!visible) {
          return;
        }
        visible.width = offscreen.width;
        visible.height = offscreen.height;
        visible.getContext("2d")?.drawImage(offscreen, 0, 0);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [payload, canvasRef]);

  return <canvas ref={canvasRef} role="img" aria-label="Gym join code" className="rounded-lg" />;
}

export function downloadJoinQr(canvas: HTMLCanvasElement): void {
  const url = canvas.toDataURL("image/png");
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "gym-join-code.png";
  anchor.click();
}

export function printJoinQr(canvas: HTMLCanvasElement, gymName: string | null): void {
  const popup = window.open("", "_blank");
  if (!popup) {
    return;
  }
  const name = gymName ? escapeHtml(gymName) : "";
  popup.document.write(
    `<!DOCTYPE html><html><head><title>Gym join code</title></head><body style="font-family: sans-serif; text-align: center; padding: 32px;"><img alt="Gym join code" src="${canvas.toDataURL("image/png")}" width="240" height="240" />${name ? `<p style="font-size: 20px; font-weight: 600;">${name}</p>` : ""}</body></html>`,
  );
  popup.document.close();
  popup.focus();
  popup.print();
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    if (char === "&") return "&amp;";
    if (char === "<") return "&lt;";
    if (char === ">") return "&gt;";
    if (char === '"') return "&quot;";
    return "&#39;";
  });
}
