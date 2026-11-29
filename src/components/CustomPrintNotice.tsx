import { Sparkles } from 'lucide-react';

const notice = 'Thoughtfully chosen pieces for the moments that make your everyday yours.';

function NoticeContent() {
  return (
    <span className="inline-flex shrink-0 items-center gap-3 px-8 text-sm font-medium text-navy-700 sm:text-base">
      <Sparkles className="h-4 w-4 shrink-0 text-navy-500" aria-hidden="true" />
      <span className="font-semibold">Welcome to Purvika Creations</span>
      <span className="text-navy-600">{notice}</span>
      <span className="text-navy-300" aria-hidden="true">•</span>
    </span>
  );
}

export function CustomPrintNotice() {
  return (
    <aside className="custom-print-notice border-y border-navy-200 bg-navy-100 py-3" aria-label="Purvika Creations welcome message">
      <div className="overflow-hidden">
        <div className="custom-print-track flex w-max">
          <NoticeContent />
          <span aria-hidden="true"><NoticeContent /></span>
        </div>
      </div>
    </aside>
  );
}
