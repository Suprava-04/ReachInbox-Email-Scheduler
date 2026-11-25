import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import Papa from "papaparse";
import { X, Upload, FileText } from "lucide-react";

interface ComposeEmailProps {
  onClose: () => void;
  onSchedule: (emailData: {
    subject: string;
    body: string;
    recipients: string[];
    startTime: string;
    delay: number;
    hourlyLimit: number;
  }) => void;
}

function ComposeEmail({ onClose, onSchedule }: ComposeEmailProps) {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [recipients, setRecipients] = useState<string[]>([]);
  const [fileName, setFileName] = useState("");
  const [startTime, setStartTime] = useState("");
  const [delay, setDelay] = useState(2);
  const [hourlyLimit, setHourlyLimit] = useState(200);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleFileUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (
      !file.name.toLowerCase().endsWith(".csv") &&
      !file.name.toLowerCase().endsWith(".txt")
    ) {
      setError("Please upload a CSV or TXT file.");
      return;
    }

    setFileName(file.name);
    setError("");

    Papa.parse(file, {
      skipEmptyLines: true,
      complete: (result) => {
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        const foundEmails = result.data
          .flatMap((row) => Array.isArray(row) ? row : [row])
          .map((value) => String(value).trim())
          .filter((value) => emailPattern.test(value));

        const uniqueEmails = [
          ...new Set(foundEmails.map((email) => email.toLowerCase()))
        ];

        setRecipients(uniqueEmails);
      },
      error: () => {
        setError("Unable to read the uploaded file.");
      }
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!subject.trim() || !body.trim()) {
      setError("Please enter both subject and email body.");
      return;
    }

    if (recipients.length === 0) {
      setError("Please upload a file containing valid email addresses.");
      return;
    }

    if (!startTime || new Date(startTime).getTime() <= Date.now()) {
      setError("Please select a future start time.");
      return;
    }

    if (delay < 1 || hourlyLimit < 1) {
      setError("Delay and hourly limit must be at least 1.");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("https://reachinbox-backend-hjgn.onrender.com/api/campaigns", { 
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          subject: subject.trim(),
          body: body.trim(),
          recipients,
          scheduledAt: new Date(startTime).toISOString(),
          minDelaySeconds: delay,
          hourlyLimit,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Campaign scheduling failed.");
      }

      alert(
        `Campaign scheduled successfully!\n${result.recipientCount} recipients added.`
      );

      onSchedule({
        subject,
        body,
        recipients,
        startTime,
        delay,
        hourlyLimit,
      });

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the backend."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">

        <div className="flex justify-between items-center p-6 border-b">
          <div>
            <h2 className="text-xl font-bold">Compose New Email</h2>
            <p className="text-sm text-slate-500 mt-1">
              Prepare your email campaign
            </p>
          </div>

          <button onClick={onClose} type="button">
            <X size={22} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">

          <div>
            <label className="block font-medium mb-2">Email Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Enter your email subject"
              className="w-full border rounded-lg p-3 outline-violet-500"
            />
          </div>

          <div>
            <label className="block font-medium mb-2">Email Body</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your email message..."
              rows={5}
              className="w-full border rounded-lg p-3 outline-violet-500 resize-y"
            />
          </div>

          <div>
            <label className="block font-medium mb-2">
              Upload Email Leads (CSV/TXT)
            </label>

            <label className="flex items-center gap-3 border-2 border-dashed rounded-lg p-5 cursor-pointer hover:bg-violet-50">
              <Upload className="text-violet-600" />

              <div>
                <p className="font-medium">Choose a CSV or TXT file</p>
                <p className="text-xs text-slate-500">
                  Upload your recipient email list
                </p>
              </div>

              <input
                type="file"
                accept=".csv,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            {fileName && (
              <div className="mt-3 flex items-center gap-2 text-sm text-slate-600">
                <FileText size={18} />
                {fileName}
              </div>
            )}

            <p className="mt-2 text-sm text-violet-700 font-medium">
              {recipients.length} valid unique email addresses detected
            </p>
          </div>

          <div>
            <label className="block font-medium mb-2">
              Start Date and Time
            </label>

            <input
              type="datetime-local"
              value={startTime}
              min={new Date(Date.now() + 60000).toISOString().slice(0, 16)}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full border rounded-lg p-3"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-medium mb-2">
                Delay Between Emails (seconds)
              </label>

              <input
                type="number"
                min="1"
                value={delay}
                onChange={(e) => setDelay(Number(e.target.value))}
                className="w-full border rounded-lg p-3"
              />
            </div>

            <div>
              <label className="block font-medium mb-2">
                Emails Per Hour
              </label>

              <input
                type="number"
                min="1"
                value={hourlyLimit}
                onChange={(e) => setHourlyLimit(Number(e.target.value))}
                className="w-full border rounded-lg p-3"
              />
            </div>
          </div>

          {error && (
            <p className="text-red-600 text-sm">{error}</p>
          )}

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-5 py-3 border rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-3 bg-violet-600 text-white rounded-lg hover:bg-violet-700 disabled:opacity-50"
            >
              {submitting ? "Scheduling..." : "Schedule Emails"}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}

export default ComposeEmail;
