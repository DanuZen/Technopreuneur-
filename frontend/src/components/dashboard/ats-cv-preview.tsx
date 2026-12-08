"use client";

import { Download, Printer, Edit3 } from "lucide-react";
import { CVProfileData } from "@/types";
import {
  cleanInstitutionName,
  formatDegreeAndField,
  buildHarvardExperiences,
  buildHarvardLeadership,
  downloadHarvardCvPdf,
} from "@/lib/cv-pdf-download";

interface AtsCvPreviewProps {
  profile: CVProfileData;
  onEdit?: () => void;
  hideToolbar?: boolean;
  fitViewport?: boolean;
}

export function AtsCvPreview({
  profile,
  onEdit,
  hideToolbar = false,
  fitViewport = false,
}: AtsCvPreviewProps) {
  const handleDownloadPdf = () => {
    downloadHarvardCvPdf(profile);
  };

  const handlePrint = () => {
    window.print();
  };

  const harvardExperiences = buildHarvardExperiences(profile);
  const harvardLeadership = buildHarvardLeadership(profile);
  const defaultLocation = profile.city?.trim() || "Indonesia";
  const educationList =
    profile.education && profile.education.length > 0
      ? profile.education
      : [
          {
            institution: "Perguruan Tinggi / Institusi Pendidikan",
            degree: "Sarjana (S1)",
            field: "Teknologi Informasi",
            graduationYear: "2026",
          },
        ];

  const portfolioLink = profile.portfolioProjects?.[0]?.link;

  return (
    <div
      className={
        fitViewport
          ? "h-full flex items-center justify-center print:block"
          : "space-y-4"
      }
    >
      {/* Action Toolbar */}
      {!hideToolbar && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white rounded-2xl border border-slate-200/90 shadow-sm print:hidden">
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full bg-emerald-500"
              aria-hidden="true"
            />
            <span className="text-xs font-semibold text-slate-800">
              Format Harvard ATS 1-Kolom Terverifikasi
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 transition flex items-center gap-1.5 min-h-[36px]"
              >
                <Edit3
                  className="w-3.5 h-3.5 text-slate-600"
                  aria-hidden="true"
                />
                <span>Edit Data</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-4 py-2 bg-[#ce2731] hover:bg-[#0f2c56] text-white text-xs font-semibold rounded-lg shadow-sm transition flex items-center gap-1.5 min-h-[36px] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Unduh PDF</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm transition flex items-center gap-1.5 min-h-[36px] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cetak</span>
            </button>
          </div>
        </div>
      )}

      {/* HARVARD ATS DOCUMENT PAPER SHEET (A4: 210mm x 297mm) */}
      <div
        className={`bg-white rounded-2xl border border-slate-200 shadow-md text-slate-900 mx-auto print:w-[210mm] print:min-h-[297mm] print:h-auto print:aspect-auto print:max-w-none print:shadow-none print:border-none print:p-0 print:overflow-visible ${
          fitViewport
            ? "px-6 py-5 sm:px-8 sm:py-6 space-y-3 w-full xl:w-auto xl:h-full xl:max-h-full xl:aspect-[210/297] overflow-y-auto scrollbar-none"
            : "p-8 sm:p-12 space-y-5 w-full max-w-[794px] sm:min-h-[1123px]"
        }`}
      >
        {/* 1. HARVARD HEADER: Name & Contact Line */}
        <header className="border-b border-slate-800 pb-2 text-center space-y-1">
          <h1
            className={`font-bold tracking-wide text-slate-950 uppercase ${
              fitViewport ? "text-lg sm:text-xl" : "text-2xl sm:text-3xl"
            }`}
          >
            {profile.fullName}
          </h1>
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[11px] text-slate-700">
            <span>{defaultLocation}</span>
            {profile.contactEmail && (
              <>
                <span>•</span>
                <span>{profile.contactEmail}</span>
              </>
            )}
            {profile.contactPhone && (
              <>
                <span>•</span>
                <span>{profile.contactPhone}</span>
              </>
            )}
            {profile.headline && (
              <>
                <span>•</span>
                <span className="font-medium text-slate-800">
                  {profile.headline}
                </span>
              </>
            )}
            {portfolioLink && (
              <>
                <span>•</span>
                <span className="underline text-slate-900">{portfolioLink}</span>
              </>
            )}
          </div>
        </header>

        {/* 2. EDUCATION (Harvard Standard First Section) */}
        <section className="space-y-1.5">
          <h2 className="text-[11px] font-bold uppercase tracking-widest text-slate-950 border-b border-slate-400 pb-0.5">
            Education
          </h2>
          <div className="space-y-2">
            {educationList.map((edu, idx) => {
              const instName = cleanInstitutionName(edu.institution);
              const degreeLine = formatDegreeAndField(
                edu.degree,
                edu.field,
                profile.headline
              );
              const gradYear = edu.graduationYear || "2026";
              return (
                <div key={idx} className="text-[11.5px] leading-snug space-y-0.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-bold text-slate-950">{instName}</span>
                    <span className="text-[11px] text-slate-700 shrink-0">
                      {defaultLocation}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="italic text-slate-800">
                      {degreeLine}
                      {edu.gpa?.trim() ? `. IPK ${edu.gpa.trim()}` : ""}
                    </span>
                    <span className="text-[11px] text-slate-700 shrink-0">
                      Lulus {gradYear}
                    </span>
                  </div>
                  {edu.coursework?.trim() && (
                    <p className="text-[11px] text-slate-700 pt-0.5 leading-normal">
                      <span className="font-semibold text-slate-900">
                        Relevant Coursework / Honors:{" "}
                      </span>
                      {edu.coursework}
                    </p>
                  )}
                  {idx === 0 && profile.summary && (
                    <p className="text-[11px] text-slate-700 pt-0.5 leading-normal">
                      <span className="font-semibold text-slate-900">
                        Fokus &amp; Kualifikasi:{" "}
                      </span>
                      {profile.summary}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. EXPERIENCE (Harvard Standard Organization/Location + Role/Dates + Action Bullets) */}
        {harvardExperiences.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-[11px] font-bold uppercase tracking-widest text-slate-950 border-b border-slate-400 pb-0.5">
              Experience
            </h2>
            <div className="space-y-2.5">
              {harvardExperiences.map((exp, idx) => (
                <div key={idx} className="text-[11.5px] leading-snug space-y-1">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-bold text-slate-950">
                        {exp.organization}
                      </span>
                      <span className="text-[11px] text-slate-700 shrink-0">
                        {exp.location}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="italic font-medium text-slate-800">
                        {exp.roleTitle}
                      </span>
                      <span className="text-[11px] text-slate-700 shrink-0">
                        {exp.period}
                      </span>
                    </div>
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-800 leading-normal">
                    {exp.bullets.map((b, bIdx) => (
                      <li key={bIdx}>{b}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 4. LEADERSHIP & ACTIVITIES / PORTFOLIO */}
        <section className="space-y-1.5">
          <h2 className="text-[11px] font-bold uppercase tracking-widest text-slate-950 border-b border-slate-400 pb-0.5">
            Leadership &amp; Activities
          </h2>
          <div className="text-[11.5px] leading-snug space-y-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-bold text-slate-950">
                {harvardLeadership.organization}
              </span>
              <span className="text-[11px] text-slate-700 shrink-0">
                {harvardLeadership.location}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="italic font-medium text-slate-800">
                {harvardLeadership.roleTitle}
              </span>
              <span className="text-[11px] text-slate-700 shrink-0">
                {harvardLeadership.period}
              </span>
            </div>
            <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-800 leading-normal">
              {harvardLeadership.bullets.map((b, bIdx) => (
                <li key={bIdx} className="break-words">
                  {b}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 5. SKILLS & INTERESTS (Harvard Key-Value Block) */}
        {profile.skills && (
          <section className="space-y-1.5">
            <h2 className="text-[11px] font-bold uppercase tracking-widest text-slate-950 border-b border-slate-400 pb-0.5">
              Skills &amp; Interests
            </h2>
            <div className="text-[11px] text-slate-800 space-y-0.5 leading-normal">
              <p>
                <span className="font-bold text-slate-950">Technical:</span>{" "}
                {profile.skills.technical?.join(", ") || "-"}
              </p>
              {profile.skills.tools && profile.skills.tools.length > 0 && (
                <p>
                  <span className="font-bold text-slate-950">
                    Tools &amp; Software:
                  </span>{" "}
                  {profile.skills.tools.join(", ")}
                </p>
              )}
              <p>
                <span className="font-bold text-slate-950">Language:</span>{" "}
                {profile.languages && profile.languages.length > 0
                  ? profile.languages.join(", ")
                  : "Bahasa Indonesia (Fasih), Bahasa Inggris (Profesional)"}
              </p>
              {(() => {
                const combinedInterests = [
                  ...(profile.interests || []),
                  ...(profile.skills.soft || []),
                ].filter((v, idx, arr) => v && arr.indexOf(v) === idx);
                if (combinedInterests.length === 0) return null;
                return (
                  <p>
                    <span className="font-bold text-slate-950">
                      Interests &amp; Competencies:
                    </span>{" "}
                    {combinedInterests.join(", ")}
                  </p>
                );
              })()}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
