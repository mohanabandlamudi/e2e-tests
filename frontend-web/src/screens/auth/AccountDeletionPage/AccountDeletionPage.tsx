"use client";

import Image from "next/image";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { pngIcons } from "@/assets";
import { ROUTES } from "@/constants/routes";
import { ACCOUNT_DELETION_MD } from "./AccountDeletionPage.data";

export function AccountDeletionPage() {
  return (
    <div className="min-h-screen bg-white font-plus-jakarta-sans">
      <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-5 py-4 flex items-center gap-4">
        <Link href={ROUTES.HOME} className="flex items-center">
          <Image
            src={pngIcons.logoColored}
            alt="MyBibleIQ Logo"
            width={72}
            height={55}
            className="h-auto w-[72px] object-contain"
            priority
            quality={95}
          />
        </Link>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-5 py-8 sm:py-10">
        <div className="max-w-none text-[#4b5563] leading-relaxed break-words bg-[#f9fafb] rounded-xl p-5 sm:p-8 border border-gray-200">
          <ReactMarkdown
            components={{
              h1: ({ ...props }) => (
                <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-[#1f2937] mb-3 sm:mb-4" {...props} />
              ),
              h2: ({ ...props }) => (
                <h2
                  className="text-base sm:text-lg md:text-xl font-extrabold text-[#111827] first:mt-0 mt-6 sm:mt-7 md:mt-8 mb-2"
                  {...props}
                />
              ),
              h3: ({ ...props }) => (
                <h3
                  className="text-sm sm:text-base md:text-lg font-extrabold text-[#111827] first:mt-0 mt-5 sm:mt-6 md:mt-7 mb-1 block"
                  {...props}
                />
              ),
              p: ({ ...props }) => (
                <p
                  className="mb-2 last:mb-0 leading-6 sm:leading-7 text-[11px] sm:text-xs md:text-sm break-words"
                  {...props}
                />
              ),
              ol: ({ ...props }) => (
                <ol
                  className="list-decimal list-outside pl-5 sm:pl-6 mb-4 last:mb-0 space-y-1.5 marker:text-gray-400 text-[11px] sm:text-xs md:text-sm break-words"
                  {...props}
                />
              ),
              ul: ({ ...props }) => (
                <ul
                  className="list-disc list-outside pl-5 sm:pl-6 my-2 mb-4 last:mb-0 space-y-1.5 marker:text-gray-400 text-[11px] sm:text-xs md:text-sm break-words"
                  {...props}
                />
              ),
              li: ({ ...props }) => <li className="break-words pl-1" {...props} />,
              strong: ({ ...props }) => <strong className="font-bold text-[#111827]" {...props} />,
            }}
          >
            {ACCOUNT_DELETION_MD}
          </ReactMarkdown>
        </div>
      </div>
    </div>
  );
}
