"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UploadCloud, FileText, CheckCircle2, AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { CVAnalysisResult } from "@/types";
import { ModalShell } from "@/components/ui/modal-shell";

const UPLOAD_CONSENT_KEY = "pasbana_upload_consent_v1";

interface CVDropzoneProps {
  onAnalysisComplete?: (result: CVAnalysisResult) => void;
  autoRedirect?: boolean;
}

export function CVDropzone({ onAnalysisComplete, autoRedirect = true }: CVDropzoneProps) {
  const router = useRouter();
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "uploading" | "extracting" | "scoring" | "completed" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingConsentFile, setPendingConsentFile] = useState<File | null>(null);
  const [consentChecked, setConsentChecked] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateFile = (selectedFile: File): boolean => {
    const validTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",
    ];

    const lowerName = selectedFile.name.toLowerCase();
    if (!validTypes.includes(selectedFile.type) && !lowerName.endsWith(".pdf") && !lowerName.endsWith(".docx")) {
      setErrorMessage("Format berkas harus berupa PDF atau DOCX.");
      return false;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setErrorMessage("Ukuran berkas melebihi batas maksimal 5 MB.");
      return false;
    }

    setErrorMessage(null);
    return true;
  };

  const hasUploadConsent = (): boolean => {
    if (typeof window === "undefined") return true;
    try {
      return localStorage.getItem(UPLOAD_CONSENT_KEY) === "accepted";
    } catch {
      return false;
    }
  };

  const handleFiles = (files: FileList | null) => {
    if (files && files[0]) {
      const selectedFile = files[0];
      if (validateFile(selectedFile)) {
        if (!hasUploadConsent()) {
          setConsentChecked(false);
          setPendingConsentFile(selectedFile);
          return;
        }
        setFile(selectedFile);
        startAnalysis(selectedFile);
      } else {
        setFile(selectedFile);
        setStatus("error");
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    }
  };

  const handleConfirmUploadConsent = () => {
    if (!consentChecked || !pendingConsentFile) return;
    try {
      localStorage.setItem(UPLOAD_CONSENT_KEY, "accepted");
    } catch {
      // ignore storage failure
    }
    const chosen = pendingConsentFile;
    setPendingConsentFile(null);
    setFile(chosen);
    startAnalysis(chosen);
  };

  const handleCancelUploadConsent = () => {
    setPendingConsentFile(null);
    setConsentChecked(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const startAnalysis = async (selectedFile: File) => {
    setStatus("uploading");
    setErrorMessage(null);

    try {
      setStatus("extracting");
      const result = await api.uploadCV(selectedFile);

      setStatus("scoring");
      await new Promise((r) => setTimeout(r, 800));

      setStatus("completed");
      if (onAnalysisComplete) {
        onAnalysisComplete(result);
      }

      if (autoRedirect) {
        await new Promise((r) => setTimeout(r, 600));
        router.push(`/user/dashboard/riwayat/${encodeURIComponent(result.cvId)}`);
      }
    } catch (err: unknown) {
      setStatus("error");
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Terjadi kesalahan saat memproses CV. Silakan coba kembali.");
      }
    }
  };

  const resetUpload = () => {
    setFile(null);
    setStatus("idle");
    setErrorMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-4">
      <div
        tabIndex={status === "idle" ? 0 : -1}
        role="button"
        aria-label="Area pengunggahan berkas CV digital"
        onKeyDown={(e) => {
          if (status === "idle" && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => status === "idle" && fileInputRef.current?.click()}
        className={`relative p-6 sm:p-9 border-2 border-dashed rounded-2xl text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f2c56] ${
          dragActive
            ? "border-[#ce2731] bg-slate-50"
            : "border-slate-300 bg-[#f8fafc] hover:border-[#0f2c56]"
        } ${status === "idle" ? "cursor-pointer group" : "cursor-default"}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx"
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
          disabled={status !== "idle"}
        />

        {status === "idle" && (
          <div className="space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0f2c56] group-hover:bg-[#ce2731] text-white flex items-center justify-center transition-colors">
              <UploadCloud className="w-7 h-7 text-white" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#0f2c56] font-heading">
                Tarik berkas CV Anda ke sini atau{" "}
                <span className="underline decoration-2 underline-offset-4">
                  klik untuk memilih
                </span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 font-medium">
                Mendukung format dokumen digital <strong className="text-[#0f2c56]">PDF</strong> atau{" "}
                <strong className="text-[#0f2c56]">DOCX</strong> (Maksimal 5 MB)
              </p>
            </div>
            <div className="inline-flex items-center text-[11px] text-white bg-[#ce2731] px-3.5 py-1.5 rounded-full font-semibold max-w-lg">
              <span>Pastikan berkas berbasis teks digital, bukan hasil foto/scan gambar dokumen</span>
            </div>
          </div>
        )}

        {status !== "idle" && file && (
          <div className="space-y-4 max-w-md mx-auto">
            <div className="flex items-center justify-center gap-3 p-3.5 bg-white border border-slate-200 rounded-xl text-left">
              <div className="w-10 h-10 rounded-xl bg-[#0f2c56] text-white flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-[#0f2c56] truncate">{file.name}</p>
                <p className="text-[11px] text-slate-500 font-mono">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
              {status === "completed" ? (
                <CheckCircle2 className="w-5 h-5 text-[#0f2c56] shrink-0" />
              ) : status === "error" ? (
                <AlertCircle className="w-5 h-5 text-[#ce2731] shrink-0" />
              ) : (
                <Loader2 className="w-5 h-5 text-[#ce2731] animate-spin shrink-0" />
              )}
            </div>

            {status !== "error" && (
              <div className="grid grid-cols-3 gap-2 text-[11px] font-bold">
                <div
                  className={`p-2 rounded-lg text-center ${
                    status === "uploading"
                      ? "bg-[#0f2c56] text-white"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  1. Unggah Berkas
                </div>
                <div
                  className={`p-2 rounded-lg text-center ${
                    status === "extracting"
                      ? "bg-[#0f2c56] text-white"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  2. Ekstraksi Teks
                </div>
                <div
                  className={`p-2 rounded-lg text-center ${
                    status === "scoring" || status === "completed"
                      ? "bg-[#ce2731] text-white"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  3. Skor 5 Dimensi
                </div>
              </div>
            )}

            {status === "error" && (
              <div className="space-y-3">
                <p className="text-xs text-white bg-[#ce2731] p-3 rounded-xl font-semibold">
                  {errorMessage || "Gagal memproses berkas CV."}
                </p>
                <button
                  type="button"
                  onClick={resetUpload}
                  className="text-xs font-bold text-[#0f2c56] hover:underline"
                >
                  Coba Unggah Ulang Berkas Lain
                </button>
              </div>
            )}

            {status === "completed" && (
              <div className="p-3 bg-[#0f2c56] rounded-xl text-white text-xs flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-[#ce2731]" aria-hidden="true" />
                  CV berhasil dianalisa secara objektif!
                </span>
                <button
                  type="button"
                  onClick={resetUpload}
                  className="text-[11px] text-white/80 underline hover:text-white"
                >
                  Ganti File
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <p className="text-[11px] text-slate-500 text-center flex flex-wrap items-center justify-center gap-1.5">
        <ShieldCheck className="w-3.5 h-3.5 text-[#0f2c56] shrink-0" />
        <span>
          Berkas CV diproses aman dengan sanitasi PII sesuai{" "}
          <Link href="/privacy" className="font-bold text-[#0f2c56] hover:text-[#ce2731] underline">
            Kebijakan Privasi
          </Link>{" "}
          &amp;{" "}
          <Link href="/terms" className="font-bold text-[#0f2c56] hover:text-[#ce2731] underline">
            Syarat Ketentuan
          </Link>
          .
        </span>
      </p>

      {pendingConsentFile && (
        <ModalShell
          onClose={handleCancelUploadConsent}
          ariaLabel="Persetujuan Pemrosesan Data CV (UU PDP)"
          badge="Persetujuan UU PDP"
          headerPills={
            <>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/15 text-white/95 text-[10px] font-bold uppercase tracking-wider">
                PII Masking
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/15 text-white/95 text-[10px] font-bold uppercase tracking-wider">
                UU No. 27/2022
              </span>
            </>
          }
          title="Persetujuan Pemrosesan Berkas CV"
          subtitle={`Berkas terpilih: ${pendingConsentFile.name}`}
          size="md"
          footer={
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCancelUploadConsent}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-white border border-slate-200 text-[#0f2c56] hover:border-[#0f2c56] text-xs font-bold cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={!consentChecked}
                onClick={handleConfirmUploadConsent}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#ce2731] hover:bg-[#0f2c56] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-extrabold cursor-pointer transition-colors"
              >
                Setuju &amp; Analisis CV
              </button>
            </div>
          }
        >
          <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
            <div className="p-3.5 rounded-2xl bg-[#edf2f9] border border-slate-200/80 space-y-1.5 text-[#0f2c56]">
              <p className="font-extrabold">Jaminan Perlindungan Data Anda:</p>
              <ul className="list-disc pl-4 space-y-1 text-[11.5px] text-slate-700">
                <li>Atribut sensitif (tanggal lahir, agama, status pernikahan, gender) disanitasi otomatis sebelum dianalisis AI.</li>
                <li>Evaluasi bersifat pendampingan objektif berbasis 5 dimensi ATS.</li>
                <li>Anda dapat menghapus dokumen CV maupun akun secara permanen kapan saja di menu Privasi &amp; CV.</li>
              </ul>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-white cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#0f2c56] rounded cursor-pointer shrink-0"
              />
              <span className="text-[11.5px] font-medium text-[#0f2c56]">
                Saya telah membaca dan menyetujui{" "}
                <Link href="/privacy" className="font-bold text-[#ce2731] underline">
                  Kebijakan Privasi
                </Link>{" "}
                serta{" "}
                <Link href="/terms" className="font-bold text-[#ce2731] underline">
                  Syarat &amp; Ketentuan
                </Link>{" "}
                pemrosesan dokumen CV Pasbana.
              </span>
            </label>
          </div>
        </ModalShell>
      )}
    </div>
  );
}
