"use client";

import {
  canRenderMediaOnWeb,
  getEncodableVideoCodecs,
  renderMediaOnWeb,
  type WebRendererContainer,
  type WebRendererVideoCodec,
} from "@remotion/web-renderer";
import {
  VideoFromSpec,
  getCompositionTiming,
} from "@/lib/motion-kit/render";
import type { VideoSpec } from "@/lib/motion-kit/types";

const CODEC_PREFERENCE: WebRendererVideoCodec[] = [
  "h264",
  "h265",
  "av1",
  "vp9",
  "vp8",
];

const BASE_1080P_PIXELS = 1920 * 1080;
const BASE_1080P_BITRATE_BPS = 10_000_000; // 10 Mbps reference at 1080p

export function computeScaledVideoBitrate(width: number, height: number): {
  primaryBitrate: number;
  compatibilityBitrate: number;
} {
  const pixels = Math.max(1, width * height);
  const scaled = Math.round(BASE_1080P_BITRATE_BPS * (pixels / BASE_1080P_PIXELS));
  const primaryBitrate = Math.max(4_000_000, Math.min(14_000_000, scaled));
  const compatibilityBitrate = Math.max(2_000_000, Math.round(primaryBitrate * 0.45));
  return { primaryBitrate, compatibilityBitrate };
}

export interface ExportProgressState {
  progress: number;
  renderedFrames: number;
  encodedFrames: number;
  stageLabel: string;
}

export interface ExportVideoResult {
  blob: Blob;
  filename: string;
  container: WebRendererContainer;
  codec: WebRendererVideoCodec;
  bitrateBps: number;
  usedFallback: boolean;
  note?: string;
}

interface RenderCandidate {
  codec: WebRendererVideoCodec;
  container: WebRendererContainer;
  bitrateBps: number;
  isFallback: boolean;
}

function sanitizeFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "kinoframe-video";
}

function getContainersForCodec(codec: WebRendererVideoCodec): WebRendererContainer[] {
  if (codec === "vp8" || codec === "vp9") {
    return ["mp4", "webm"];
  }
  return ["mp4"];
}

export async function exportVideoWithFallback(params: {
  spec: VideoSpec;
  signal?: AbortSignal;
  onProgress?: (state: ExportProgressState) => void;
}): Promise<ExportVideoResult> {
  const { spec, signal, onProgress } = params;
  const timing = getCompositionTiming(spec);
  const { primaryBitrate, compatibilityBitrate } = computeScaledVideoBitrate(
    timing.width,
    timing.height
  );

  // Discover encodable codecs for MP4 and WebM up front
  const [mp4CodecsPrimary, mp4CodecsCompat, webmCodecsCompat] = await Promise.all([
    getEncodableVideoCodecs("mp4", { videoBitrate: primaryBitrate }).catch(
      () => [] as WebRendererVideoCodec[]
    ),
    getEncodableVideoCodecs("mp4", { videoBitrate: compatibilityBitrate }).catch(
      () => [] as WebRendererVideoCodec[]
    ),
    getEncodableVideoCodecs("webm", { videoBitrate: compatibilityBitrate }).catch(
      () => [] as WebRendererVideoCodec[]
    ),
  ]);

  const candidates: RenderCandidate[] = [];

  // 1. Primary path: preferred MP4 codecs at scaled 10 Mbps@1080p bitrate
  for (const codec of CODEC_PREFERENCE) {
    if (mp4CodecsPrimary.includes(codec)) {
      candidates.push({
        codec,
        container: "mp4",
        bitrateBps: primaryBitrate,
        isFallback: false,
      });
    }
  }

  // 2. Compatibility fallback path: lower bitrate across codec preference order
  for (const codec of CODEC_PREFERENCE) {
    for (const container of getContainersForCodec(codec)) {
      const supportedList =
        container === "mp4" ? mp4CodecsCompat : webmCodecsCompat;
      if (supportedList.includes(codec)) {
        candidates.push({
          codec,
          container,
          bitrateBps: compatibilityBitrate,
          isFallback: true,
        });
      }
    }
  }

  // If browser codec probing returned empty (e.g. restricted API), still try h264 compatibility directly
  if (candidates.length === 0) {
    candidates.push(
      {
        codec: "h264",
        container: "mp4",
        bitrateBps: primaryBitrate,
        isFallback: false,
      },
      {
        codec: "h264",
        container: "mp4",
        bitrateBps: compatibilityBitrate,
        isFallback: true,
      },
      {
        codec: "vp8",
        container: "webm",
        bitrateBps: compatibilityBitrate,
        isFallback: true,
      }
    );
  }

  const failureReasons: string[] = [];

  for (const candidate of candidates) {
    if (signal?.aborted) {
      throw new Error("Export cancelled.");
    }

    try {
      const capability = await canRenderMediaOnWeb({
        width: timing.width,
        height: timing.height,
        container: candidate.container,
        videoCodec: candidate.codec,
        videoBitrate: candidate.bitrateBps,
        muted: true,
      });

      if (!capability.canRender) {
        const issueSummary = capability.issues
          .map((i) => i.message)
          .join("; ");
        failureReasons.push(
          `${candidate.codec}/${candidate.container}@${Math.round(candidate.bitrateBps / 1_000_000)}Mbps: ${issueSummary || "unsupported"}`
        );
        continue;
      }

      onProgress?.({
        progress: 0,
        renderedFrames: 0,
        encodedFrames: 0,
        stageLabel: candidate.isFallback
          ? `Compatibility export (${candidate.codec.toUpperCase()} · ${Math.round(candidate.bitrateBps / 1_000_000)} Mbps)`
          : `Exporting ${candidate.codec.toUpperCase()} (${Math.round(candidate.bitrateBps / 1_000_000)} Mbps)`,
      });

      const result = await renderMediaOnWeb({
        composition: {
          id: "kinoframe-video",
          component: VideoFromSpec,
          width: timing.width,
          height: timing.height,
          fps: timing.fps,
          durationInFrames: timing.totalFrames,
          defaultProps: { spec },
        },
        inputProps: { spec },
        container: candidate.container,
        videoCodec: candidate.codec,
        videoBitrate: candidate.bitrateBps,
        muted: true,
        signal: signal ?? null,
        onProgress: (prog) => {
          onProgress?.({
            progress: prog.progress,
            renderedFrames: prog.renderedFrames,
            encodedFrames: prog.encodedFrames,
            stageLabel: candidate.isFallback
              ? `Compatibility export (${candidate.codec.toUpperCase()})`
              : `Encoding ${candidate.codec.toUpperCase()}`,
          });
        },
      });

      const blob = await result.getBlob();
      const baseName = sanitizeFilename(spec.title);
      const filename = `${baseName}.${candidate.container}`;

      return {
        blob,
        filename,
        container: candidate.container,
        codec: candidate.codec,
        bitrateBps: candidate.bitrateBps,
        usedFallback: candidate.isFallback,
        note:
          candidate.isFallback && failureReasons.length > 0
            ? `Fell back to ${candidate.codec.toUpperCase()} (${Math.round(candidate.bitrateBps / 1_000_000)} Mbps) after: ${failureReasons[0]}`
            : undefined,
      };
    } catch (err) {
      if (signal?.aborted) {
        throw new Error("Export cancelled.");
      }
      const msg = err instanceof Error ? err.message : "Render failed";
      failureReasons.push(`${candidate.codec}/${candidate.container}: ${msg}`);
    }
  }

  throw new Error(
    `Browser could not encode video with any supported codec. Details: ${failureReasons.slice(0, 3).join(" | ")}`
  );
}
