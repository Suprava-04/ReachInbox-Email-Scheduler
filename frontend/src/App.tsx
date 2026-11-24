
import { useState, useEffect } from "react";
import ComposeEmail from "./components/ComposeEmail";
import {
  LayoutDashboard,
  Send,
  Clock,
  Settings,
  Plus,
  Search,
  Bell,
  ChevronDown,
  Mail,
  RefreshCw,
} from "lucide-react";

interface Recipient {
  id: string;
  email: string;
  status: "PENDING" | "QUEUED" | "SENT" | "FAILED";
  sentAt: string | null;
  error: string | null;
}

interface Campaign {
  id: string;
  subject: string;
  body: string;
  scheduledAt: string;
  status: string;
  createdAt: string;
  recipients: Recipient[];
}

function App() {
  const [activeTab, setActiveTab] = useState("Scheduled");
  const [showCompose, setShowCompose] = useState(false);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchCampaigns = async () => {
    try {
      setError("");

      const response = await fetch(
        "https://reachinbox-backend-hjgn.onrender.com/api/campaigns"
      );

      if (!response.ok) {
        throw new Error("Unable to load campaigns.");
      }

      const data = await response.json();
      setCampaigns(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const allRecipients = campaigns.flatMap(
    (campaign) => campaign.recipients
  );

  const scheduledCount = allRecipients.filter(
    (recipient) =>
      recipient.status === "PENDING" ||
      recipient.status === "QUEUED"
  ).length;

  const sentCount = allRecipients.filter(
    (recipient) => recipient.status === "SENT"
  ).length;

  const failedCount = allRecipients.filter(
    (recipient) => recipient.status === "FAILED"
  ).length;

  const visibleCampaigns = campaigns
    .filter((campaign) =>
      campaign.recipients.some((recipient) => {
        if (activeTab === "Scheduled") {
          return (
            recipient.status === "PENDING" ||
            recipient.status === "QUEUED"
          );
        }

        return recipient.status === "SENT";
      })
    )
    .filter((campaign) => {
      const search = searchTerm.toLowerCase();

      return (
        campaign.subject.toLowerCase().includes(search) ||
        campaign.recipients.some((recipient) =>
          recipient.email.toLowerCase().includes(search)
        )
      );
    });

  const navigationItems = [
    { label: "Dashboard", icon: LayoutDashboard },
    { label: "Scheduled Emails", icon: Clock },
    { label: "Sent Emails", icon: Send },
    { label: "Settings", icon: Settings },
  ];

  return (
    <div className="flex min-h-screen w-full bg-slate-50 text-slate-900">

      <aside className="w-64 shrink-0 min-h-screen bg-white border-r border-slate-200 p-6">
        <h1 className="text-2xl font-bold text-violet-700 mb-10">
          ReachInbox
        </h1>

        <nav className="space-y-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.label}
                onClick={() => {
                  if (item.label === "Scheduled Emails") {
                    setActiveTab("Scheduled");
                  } else if (item.label === "Sent Emails") {
                    setActiveTab("Sent");
                  }
                }}
                className={`flex items-center gap-3 w-full rounded-lg p-3 text-left transition ${
                  (item.label === "Scheduled Emails" &&
                    activeTab === "Scheduled") ||
                  (item.label === "Sent Emails" &&
                    activeTab === "Sent")
                    ? "bg-violet-50 text-violet-700"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      <main className="flex-1 min-w-0 p-6 md:p-8">

        <header className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold">Email Dashboard</h2>
            <p className="text-slate-500 mt-1">
              Manage your email campaigns
            </p>
          </div>

          <div className="flex items-center gap-4">
            <button className="text-slate-500 hover:text-violet-700">
              <Bell size={22} />
            </button>

            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 font-bold">
                U
              </div>

              <div>
                <p className="font-semibold text-sm">User</p>
                <p className="text-xs text-slate-500">
                  user@example.com
                </p>
              </div>

              <ChevronDown size={16} />
            </div>
          </div>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
          <div className="bg-white rounded-xl p-6 border border-slate-200">
            <p className="text-slate-500 text-sm">Scheduled Emails</p>
            <h3 className="text-3xl font-bold mt-3">
              {scheduledCount}
            </h3>
          </div>

          <div className="bg-white rounded-xl p-6 border border-slate-200">
            <p className="text-slate-500 text-sm">Sent Emails</p>
            <h3 className="text-3xl font-bold mt-3">
              {sentCount}
            </h3>
          </div>

          <div className="bg-white rounded-xl p-6 border border-slate-200">
            <p className="text-slate-500 text-sm">Failed Emails</p>
            <h3 className="text-3xl font-bold mt-3">
              {failedCount}
            </h3>
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-6">

          <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
            <div>
              <h3 className="text-xl font-bold">Your Emails</h3>
              <p className="text-sm text-slate-500 mt-1">
                Track your scheduled and sent emails
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={fetchCampaigns}
                className="flex items-center gap-2 border px-4 py-3 rounded-lg hover:bg-slate-50"
              >
                <RefreshCw size={17} />
                Refresh
              </button>

              <button
                onClick={() => setShowCompose(true)}
                className="flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 text-white px-5 py-3 rounded-lg"
              >
                <Plus size={18} />
                Compose New Email
              </button>
            </div>
          </div>

          <div className="flex gap-8 border-b border-slate-200 mb-6">
            {["Scheduled", "Sent"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-3 font-medium transition ${
                  activeTab === tab
                    ? "text-violet-700 border-b-2 border-violet-600"
                    : "text-slate-500 hover:text-violet-700"
                }`}
              >
                {tab} Emails
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 border border-slate-200 rounded-lg px-4 py-3 mb-6 max-w-md">
            <Search size={18} className="text-slate-400" />

            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search emails..."
              className="outline-none w-full text-sm bg-transparent"
            />
          </div>

          {loading ? (
            <p className="py-12 text-center text-slate-500">
              Loading campaigns...
            </p>
          ) : error ? (
            <div className="py-12 text-center text-red-600">
              {error}
              <button
                onClick={fetchCampaigns}
                className="block mx-auto mt-3 underline"
              >
                Try again
              </button>
            </div>
          ) : visibleCampaigns.length === 0 ? (
            <div className="py-16 text-center">
              <div className="mx-auto mb-4 w-14 h-14 bg-violet-50 rounded-full flex items-center justify-center">
                <Mail className="text-violet-600" size={26} />
              </div>

              <h4 className="font-semibold text-lg">
                No {activeTab.toLowerCase()} emails yet
              </h4>

              <p className="text-slate-500 text-sm mt-2">
                Your {activeTab.toLowerCase()} emails will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleCampaigns.map((campaign) => (
                <div
                  key={campaign.id}
                  className="border border-slate-200 rounded-lg p-4"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <h4 className="font-semibold">
                      {campaign.subject}
                    </h4>

                    <span className="text-xs text-slate-500">
                      {new Date(campaign.scheduledAt).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-sm text-slate-500 mt-2">
                    {campaign.recipients.length} recipients
                  </p>

                  <div className="mt-3 space-y-2">
                    {campaign.recipients
                      .filter((recipient) =>
                        activeTab === "Scheduled"
                          ? recipient.status === "PENDING" ||
                            recipient.status === "QUEUED"
                          : recipient.status === "SENT"
                      )
                      .filter((recipient) =>
                        recipient.email.toLowerCase().includes(
                          searchTerm.toLowerCase()
                        )
                      )
                      .map((recipient) => (
                        <div
                          key={recipient.id}
                          className="flex justify-between items-center text-sm border-t pt-2"
                        >
                          <span>{recipient.email}</span>

                          <span
                            className={
                              recipient.status === "SENT"
                                ? "text-green-600"
                                : "text-amber-600"
                            }
                          >
                            {recipient.status}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          )}

        </section>
      </main>

      {showCompose && (
        <ComposeEmail
          onClose={() => setShowCompose(false)}
          onSchedule={() => {
            setShowCompose(false);
            fetchCampaigns();
          }}
        />
      )}
    </div>
  );
}

export default App;
