"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { FormField } from "@/components/layout/form-field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { keepMemberImage } from "@/components/owner/member-image";
import { submitJoinRequest } from "@/lib/api/gym-join";
import {
  JOIN_IMAGE_INVALID,
  JOIN_SENT,
  imageBytesMatch,
  joinContactError,
  joinNameError,
  joinSubmitMessage,
  readJoinPayload,
} from "@/lib/gym-join";

const joinSchema = z.object({
  fullName: z.string().superRefine((value, ctx) => {
    const message = joinNameError(value);
    if (message) {
      ctx.addIssue({ code: "custom", message });
    }
  }),
  contact: z.string().superRefine((value, ctx) => {
    const message = joinContactError(value);
    if (message) {
      ctx.addIssue({ code: "custom", message });
    }
  }),
});

type JoinValues = z.infer<typeof joinSchema>;

type Detector = {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
};

export function JoinScreen() {
  const [joinCode, setJoinCode] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div className="space-y-2 rounded-xl border border-border bg-card px-5 py-4">
        <p className="font-medium">{JOIN_SENT}</p>
      </div>
    );
  }
  if (!joinCode) {
    return <ScanStep onCode={setJoinCode} />;
  }
  return <JoinForm joinCode={joinCode} onSent={() => setSent(true)} onScanAgain={() => setJoinCode(null)} />;
}

function ScanStep({ onCode }: { onCode: (joinCode: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [scanning, setScanning] = useState(false);
  const [pasted, setPasted] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!scanning) {
      return;
    }
    let stop = false;
    let stream: MediaStream | null = null;
    let timer = 0;

    async function run() {
      try {
        const DetectorCtor = (globalThis as { BarcodeDetector?: new (options: { formats: string[] }) => Detector }).BarcodeDetector;
        if (!DetectorCtor || !navigator.mediaDevices?.getUserMedia) {
          setMessage("This browser cannot scan a code. Paste it instead.");
          setScanning(false);
          return;
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        const video = videoRef.current;
        if (!video || stop) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        video.srcObject = stream;
        await video.play();
        const detector = new DetectorCtor({ formats: ["qr_code"] });
        const tick = async () => {
          if (stop) {
            return;
          }
          try {
            const found = await detector.detect(video);
            const raw = found[0]?.rawValue;
            if (raw) {
              const read = readJoinPayload(raw);
              if ("error" in read) {
                setMessage(read.error);
                setScanning(false);
                return;
              }
              onCode(read.joinCode);
              setScanning(false);
              return;
            }
          } catch {
            // The next frame tries again. A bad frame is not a join request.
          }
          timer = window.setTimeout(() => void tick(), 300);
        };
        void tick();
      } catch {
        if (!stop) {
          setMessage("The camera is not available. Paste the code instead.");
          setScanning(false);
        }
      }
    }

    void run();
    return () => {
      stop = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [scanning, onCode]);

  return (
    <div className="space-y-4">
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {scanning ? (
        <video ref={videoRef} muted playsInline className="aspect-square w-full rounded-xl border border-border bg-card object-cover" />
      ) : null}
      <Button type="button" className="h-9" onClick={() => { setMessage(null); setScanning(true); }}>
        Scan gym code
      </Button>
      <form
        className="space-y-3"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const read = readJoinPayload(pasted);
          if ("error" in read) {
            setMessage(read.error);
            return;
          }
          setMessage(null);
          onCode(read.joinCode);
        }}
      >
        <FormField
          id="join-paste"
          label="Or paste the code"
          value={pasted}
          autoComplete="off"
          onChange={(event) => setPasted(event.target.value)}
        />
        <Button type="submit" variant="outline" className="h-9">
          Continue
        </Button>
      </form>
    </div>
  );
}

function JoinForm({
  joinCode,
  onSent,
  onScanAgain,
}: {
  joinCode: string;
  onSent: () => void;
  onScanAgain: () => void;
}) {
  const form = useForm<JoinValues>({
    resolver: zodResolver(joinSchema),
    defaultValues: { fullName: "", contact: "" },
  });
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const errors = form.formState.errors;

  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        if (pending) {
          return;
        }
        if (!image) {
          setMessage(JOIN_IMAGE_INVALID);
          return;
        }
        const bytes = new Uint8Array(await image.arrayBuffer());
        if (!imageBytesMatch(image.type, bytes)) {
          setMessage(JOIN_IMAGE_INVALID);
          return;
        }
        setPending(true);
        setMessage(null);
        try {
          await submitJoinRequest({
            joinCode,
            fullName: values.fullName,
            contact: values.contact,
            image,
          });
          onSent();
        } catch (error) {
          setMessage(joinSubmitMessage(error));
        } finally {
          setPending(false);
        }
      })}
    >
      <p className="text-sm text-muted-foreground">The gym approves this request. Sending it does not create a membership.</p>
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <FormField id="join-name" label="Full name" autoComplete="name" error={errors.fullName?.message} {...form.register("fullName")} />
      <FormField id="join-contact" label="Contact" autoComplete="tel" error={errors.contact?.message} {...form.register("contact")} />
      <div className="space-y-2">
        <Label htmlFor="join-photo">Photo</Label>
        <input
          id="join-photo"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="block w-full text-sm"
          onChange={(event) => {
            const file = event.target.files?.[0] ?? null;
            event.target.value = "";
            setMessage(null);
            if (!file) {
              setImage(null);
              setPreview(null);
              return;
            }
            void keepMemberImage(file).then((copy) => {
              if (!copy) {
                setImage(null);
                setPreview(null);
                setMessage(JOIN_IMAGE_INVALID);
                return;
              }
              void copy.arrayBuffer().then((buffer) => {
                if (!imageBytesMatch(copy.type, new Uint8Array(buffer))) {
                  setImage(null);
                  setPreview(null);
                  setMessage(JOIN_IMAGE_INVALID);
                  return;
                }
                setImage(copy);
                setPreview(URL.createObjectURL(copy));
              });
            });
          }}
        />
        {preview ? (
          // The preview is a local file, not a remote image.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Selected photo" className="size-20 rounded-lg object-cover" />
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="h-9" disabled={pending}>
          {pending ? "Sending" : "Send request"}
        </Button>
        <Button type="button" variant="outline" className="h-9" onClick={onScanAgain} disabled={pending}>
          Scan again
        </Button>
      </div>
    </form>
  );
}
