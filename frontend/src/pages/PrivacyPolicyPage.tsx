import { Link } from "react-router-dom";
import { Shield, Lock, Eye, Cpu, Database, Trash2, ArrowLeft } from "lucide-react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export default function PrivacyPolicyPage() {
  useDocumentTitle("Privacy policy — LetUsMeet");
  const lastUpdated = "May 15, 2026";

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 sm:py-20">
      <Link to="/" className="inline-flex items-center gap-2 text-neutral-500 hover:text-brand-green transition-colors mb-12 font-medium">
        <ArrowLeft size={18} />
        Back to home
      </Link>

      <header className="mb-16">
        <h1 className="text-4xl sm:text-6xl font-black text-brand-charcoal mb-6 tracking-tight">
          Privacy policy
        </h1>
        <p className="text-xl text-neutral-600 leading-relaxed font-medium">
          LetUsMeet is a zero-knowledge scheduling platform. This policy outlines how we protect your data with client-side encryption.
        </p>
        <div className="mt-8 inline-block px-4 py-2 bg-neutral-100 rounded-full text-sm font-bold text-neutral-500 uppercase tracking-wider">
          Last updated: {lastUpdated}
        </div>
      </header>

      <div className="grid gap-12 sm:gap-16">
        {/* Data Privacy */}
        <section>
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-brand-green/10 text-brand-green-dark rounded-2xl">
              <Shield size={28} />
            </div>
            <h2 className="text-2xl font-black text-brand-charcoal uppercase tracking-tight">Data privacy & encryption</h2>
          </div>
          <div className="prose prose-neutral max-w-none text-neutral-600 leading-relaxed space-y-4">
            <p>
              LetUsMeet uses <strong>client-side end-to-end encryption</strong>. All poll content—including titles, descriptions, time slots, and participant responses—is encrypted on your device before it leaves your browser.
            </p>
            <p className="font-bold text-brand-charcoal border-l-4 border-brand-green pl-6 py-2">
              LetUsMeet does not store or have access to the decryption keys required to view your data.
              Encrypted content remains inaccessible to LetUsMeet and its hosting providers.
            </p>
          </div>
        </section>

        {/* Data Categories */}
        <section>
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-blue-500/10 text-blue-600 rounded-2xl">
              <Database size={28} />
            </div>
            <h2 className="text-2xl font-black text-brand-charcoal uppercase tracking-tight">Data processing</h2>
          </div>
          <div className="bg-white border border-neutral-200 rounded-[2.5rem] p-8 shadow-sm">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-neutral-100">
                  <th className="pb-4 font-black uppercase text-xs tracking-widest text-neutral-400">Category</th>
                  <th className="pb-4 font-black uppercase text-xs tracking-widest text-neutral-400">Stored state</th>
                  <th className="pb-4 font-black uppercase text-xs tracking-widest text-neutral-400">Visibility</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-50">
                <tr>
                  <td className="py-4 font-bold text-brand-charcoal">Poll content & responses</td>
                  <td className="py-4 text-neutral-500">Ciphertext</td>
                  <td className="py-4 text-brand-red font-bold">Zero-knowledge</td>
                </tr>
                <tr>
                  <td className="py-4 font-bold text-brand-charcoal">User account</td>
                  <td className="py-4 text-neutral-500">Email, display name</td>
                  <td className="py-4 text-neutral-500">Authorized personnel</td>
                </tr>
                <tr>
                  <td className="py-4 font-bold text-brand-charcoal">Analytics</td>
                  <td className="py-4 text-neutral-500">Aggregated usage data</td>
                  <td className="py-4 text-neutral-500">Authorized personnel</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* AI Processing */}
        <section className="bg-neutral-900 text-white rounded-[3rem] p-8 sm:p-12">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-white/10 text-brand-green rounded-2xl">
              <Cpu size={28} />
            </div>
            <h2 className="text-2xl font-black uppercase tracking-tight">AI data processing</h2>
          </div>
          <div className="space-y-6">
            <p className="text-lg text-neutral-300 leading-relaxed">
              When you use "Add times with AI," your text is sent to the Google Gemini API, a third-party AI sub-processor, to extract dates and times.
            </p>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
              <h3 className="font-bold mb-2 flex items-center gap-2">
                <Eye size={18} className="text-brand-red" />
                Transient plaintext disclosure
              </h3>
              <p className="text-sm text-neutral-400">
                Your text is sent in plaintext during the API request. Once parsed, the suggested times are returned to your browser and encrypted when you create the poll. LetUsMeet does not store raw AI queries.
              </p>
            </div>
          </div>
        </section>

        {/* Master Keys */}
        <section>
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-brand-red/10 text-brand-red rounded-2xl">
              <Lock size={28} />
            </div>
            <h2 className="text-2xl font-black text-brand-charcoal uppercase tracking-tight">Key management</h2>
          </div>
          <div className="prose prose-neutral max-w-none text-neutral-600 leading-relaxed">
            <p>
              LetUsMeet uses the <strong>WebAuthn PRF extension</strong> to derive master keys on demand. These keys wrap individual poll encryption keys.
            </p>
            <p className="mt-6 p-6 bg-neutral-100 rounded-3xl border border-neutral-200 font-bold text-brand-charcoal">
              Master keys are never sent to our servers. They stay on your local device.
            </p>
          </div>
        </section>

        {/* Deletion */}
        <section>
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-neutral-800 text-white rounded-2xl">
              <Trash2 size={28} />
            </div>
            <h2 className="text-2xl font-black text-brand-charcoal uppercase tracking-tight">Account deletion</h2>
          </div>
          <div className="prose prose-neutral max-w-none text-neutral-600 leading-relaxed">
            <p>
              Account deletion uses <strong>cryptographic shredding</strong>. Deleting your account permanently removes your keystore entries, leaving the encrypted poll data in the ledger unrecoverable.
            </p>
          </div>
        </section>

        <footer className="pt-12 border-t border-neutral-100">
          <p className="text-sm text-neutral-500">
            For privacy inquiries, contact <span className="font-bold text-brand-charcoal">letusmeet+privacy@vrwarp.com</span>.
          </p>
        </footer>
      </div>
    </div>
  );
}
