
'use client';

import React from 'react';
import { Header } from '@/components/Header';
import { Button } from '@/components/Button';

export default function DocsPage() {
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main className="min-h-screen bg-white dark:bg-black text-neutral-700 dark:text-neutral-300">
      <Header />
      
      <div className="flex max-w-7xl mx-auto pt-10">
        
        {/* SIDEBAR NAVIGATION */}
        <aside className="hidden lg:block w-64 sticky top-24 h-[calc(100vh-6rem)] pr-8 border-r border-neutral-200 dark:border-neutral-900 overflow-y-auto">
            <h4 className="text-sm font-bold text-neutral-900 dark:text-white mb-4 uppercase tracking-wider">Documentation</h4>
            <nav className="space-y-1">
                <button onClick={() => scrollTo('intro')} className="block w-full text-left text-sm text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white py-1 transition-colors">Introduction</button>
                <button onClick={() => scrollTo('architecture')} className="block w-full text-left text-sm text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white py-1 transition-colors">Architecture</button>
                <button onClick={() => scrollTo('security')} className="block w-full text-left text-sm text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white py-1 transition-colors">Security</button>
                
                <h4 className="text-sm font-bold text-neutral-900 dark:text-white mt-8 mb-4 uppercase tracking-wider">API Reference</h4>
                <button onClick={() => scrollTo('auth')} className="block w-full text-left text-sm text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white py-1 transition-colors">Authentication</button>
                <button onClick={() => scrollTo('upload')} className="block w-full text-left text-sm text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white py-1 transition-colors">Upload File</button>
                <button onClick={() => scrollTo('pull')} className="block w-full text-left text-sm text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white py-1 transition-colors">Remote Pull</button>
                <button onClick={() => scrollTo('list')} className="block w-full text-left text-sm text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white py-1 transition-colors">List Files</button>
            </nav>
        </aside>

        {/* MAIN CONTENT */}
        <div className="flex-1 px-4 lg:px-12 pb-24">
            
            {/* INTRO */}
            <section id="intro" className="mb-20">
                <h1 className="text-4xl font-bold text-neutral-900 dark:text-white mb-6 tracking-tight">Voltzy API & Infrastructure</h1>
                <p className="text-lg text-neutral-600 dark:text-neutral-400 leading-relaxed mb-8">
                    Voltzy is a private, high-performance file hosting service designed for developers and power users. 
                    Unlike traditional hosts, Voltzy operates on a strict invite-only basis, ensuring premium bandwidth and 
                    storage availability for authorized personnel.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-neutral-100 dark:bg-neutral-900/30 border border-neutral-300 dark:border-neutral-800 p-4 rounded-lg">
                        <h3 className="text-neutral-900 dark:text-white font-bold mb-1">10GB+ Limits</h3>
                        <p className="text-sm text-neutral-600 dark:text-neutral-500">Support for massive file transfers via streaming architecture.</p>
                    </div>
                    <div className="bg-neutral-100 dark:bg-neutral-900/30 border border-neutral-300 dark:border-neutral-800 p-4 rounded-lg">
                        <h3 className="text-neutral-900 dark:text-white font-bold mb-1">Embed Spoofing</h3>
                        <p className="text-sm text-neutral-600 dark:text-neutral-500">Customize how your links appear on Discord and Telegram.</p>
                    </div>
                    <div className="bg-neutral-100 dark:bg-neutral-900/30 border border-neutral-300 dark:border-neutral-800 p-4 rounded-lg">
                        <h3 className="text-neutral-900 dark:text-white font-bold mb-1">Raw Performance</h3>
                        <p className="text-sm text-neutral-600 dark:text-neutral-500">Direct S3/B2 piping ensures minimal latency.</p>
                    </div>
                </div>
            </section>

            {/* ARCHITECTURE */}
            <section id="architecture" className="mb-20 border-t border-neutral-200 dark:border-neutral-900 pt-10">
                <h2 className="text-2xl font-bold text-neutral-900 dark:text-white mb-4">Technology Stack</h2>
                <p className="text-neutral-600 dark:text-neutral-400 mb-6">
                    Voltzy is built on a modern, scalable stack designed to handle high-concurrency uploads without RAM bottlenecks.
                </p>
                
                <div className="space-y-6">
                    <div>
                        <h3 className="text-neutral-900 dark:text-white font-bold text-lg mb-2 flex items-center gap-2">
                            <span className="w-2 h-2 bg-green-500 rounded-full"></span> Node.js & Next.js
                        </h3>
                        <p className="text-sm text-neutral-600 dark:text-neutral-400 pl-4 border-l border-neutral-300 dark:border-neutral-800 ml-1">
                            The core is a custom Node.js server wrapping a Next.js frontend. This allows us to handle API streams directly while serving a React-based UI.
                        </p>
                    </div>
                    <div>
                        <h3 className="text-neutral-900 dark:text-white font-bold text-lg mb-2 flex items-center gap-2">
                            <span className="w-2 h-2 bg-blue-500 rounded-full"></span> Stream Piping (Busboy)
                        </h3>
                        <p className="text-sm text-neutral-600 dark:text-neutral-400 pl-4 border-l border-neutral-300 dark:border-neutral-800 ml-1">
                            We do not buffer files to disk or RAM. Incoming streams are piped byte-for-byte directly to Backblaze B2 Object Storage. This allows a 512MB RAM server to handle a 50GB file upload.
                        </p>
                    </div>
                    <div>
                        <h3 className="text-neutral-900 dark:text-white font-bold text-lg mb-2 flex items-center gap-2">
                            <span className="w-2 h-2 bg-red-500 rounded-full"></span> Backblaze B2 & Cloudflare
                        </h3>
                        <p className="text-sm text-neutral-600 dark:text-neutral-400 pl-4 border-l border-neutral-300 dark:border-neutral-800 ml-1">
                            Enterprise-grade object storage guarantees durability. Downloads are proxied or signed via Cloudflare to ensure global CDN caching and speed.
                        </p>
                    </div>
                </div>
            </section>

            {/* SECURITY */}
            <section id="security" className="mb-20 border-t border-neutral-200 dark:border-neutral-900 pt-10">
                <h2 className="text-2xl font-bold text-neutral-900 dark:text-white mb-4">Security & Privacy</h2>
                <ul className="list-disc list-inside text-neutral-600 dark:text-neutral-400 space-y-2">
                    <li><strong className="text-neutral-900 dark:text-white">Invite Only:</strong> The attack surface is minimized by restricting upload access to vetted users.</li>
                    <li><strong className="text-neutral-900 dark:text-white">Metadata Isolation:</strong> File metadata is stored in MongoDB, separated from the raw file blobs.</li>
                    <li><strong className="text-neutral-900 dark:text-white">Garbage Collection:</strong> An automated daemon runs hourly to scrub expired files from both the database and physical storage, ensuring no data lingers past its retention policy.</li>
                </ul>
            </section>

            {/* API AUTH */}
            <section id="auth" className="mb-16 border-t border-neutral-200 dark:border-neutral-900 pt-10">
                <h2 className="text-2xl font-bold text-neutral-900 dark:text-white mb-6">Authentication</h2>
                <p className="text-neutral-600 dark:text-neutral-400 mb-4">All API requests must include your API Key in the Authorization header.</p>
                <div className="bg-neutral-100 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-md p-4 overflow-x-auto">
                    <code className="text-sm font-mono text-primary-400">Authorization: Bearer vz_a1b2c3d4...</code>
                </div>
            </section>

            {/* ENDPOINT: UPLOAD */}
            <section id="upload" className="mb-16">
                <div className="flex items-center gap-3 mb-4">
                    <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border border-green-300 dark:border-green-900/50 px-2 py-1 rounded text-xs font-bold font-mono">POST</span>
                    <h2 className="text-xl font-bold text-neutral-900 dark:text-white font-mono">/api/files/upload</h2>
                </div>
                <p className="text-neutral-600 dark:text-neutral-400 mb-6">Upload a file using `multipart/form-data`. You can optionally include Embed Spoofing fields.</p>

                <h3 className="text-sm font-bold text-neutral-900 dark:text-white mb-2">Parameters</h3>
                <table className="w-full text-left text-sm mb-6 border border-neutral-300 dark:border-neutral-800">
                    <thead className="bg-neutral-100 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 font-mono">
                        <tr>
                            <th className="p-3">Field</th>
                            <th className="p-3">Type</th>
                            <th className="p-3">Description</th>
                        </tr>
                    </thead>
                    <tbody className="text-neutral-700 dark:text-neutral-300 divide-y divide-neutral-300 dark:divide-neutral-800">
                        <tr>
                            <td className="p-3 font-mono text-primary-400">file</td>
                            <td className="p-3">Binary</td>
                            <td className="p-3">The file content (Max 10GB default).</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-mono text-neutral-600 dark:text-neutral-400">embedTitle</td>
                            <td className="p-3">String</td>
                            <td className="p-3">(Optional) Spoofed title for Discord.</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-mono text-neutral-600 dark:text-neutral-400">embedDesc</td>
                            <td className="p-3">String</td>
                            <td className="p-3">(Optional) Spoofed description.</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-mono text-neutral-600 dark:text-neutral-400">embedColor</td>
                            <td className="p-3">Hex</td>
                            <td className="p-3">(Optional) Sidebar color (e.g., #FF0000).</td>
                        </tr>
                    </tbody>
                </table>

                <h3 className="text-sm font-bold text-neutral-900 dark:text-white mb-2">Example (cURL)</h3>
                <div className="bg-neutral-100 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-md p-4 overflow-x-auto">
<pre className="text-sm font-mono text-neutral-700 dark:text-neutral-300">
{`curl -X POST https://voltzy.lol/api/files/upload \\
  -H "Authorization: Bearer YOUR_KEY" \\
  -F "embedTitle=Free Nitro" \\
  -F "embedColor=#FF0000" \\
  -F "file=@./hack.exe"`}
</pre>
                </div>
            </section>

             {/* ENDPOINT: PULL */}
             <section id="pull" className="mb-16">
                <div className="flex items-center gap-3 mb-4">
                    <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border border-green-300 dark:border-green-900/50 px-2 py-1 rounded text-xs font-bold font-mono">POST</span>
                    <h2 className="text-xl font-bold text-neutral-900 dark:text-white font-mono">/api/files/pull</h2>
                </div>
                <p className="text-neutral-600 dark:text-neutral-400 mb-6">Server-side remote upload. We download the file from the URL and pipe it to storage.</p>

                <h3 className="text-sm font-bold text-neutral-900 dark:text-white mb-2">JSON Body</h3>
                <div className="bg-neutral-100 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-md p-4 overflow-x-auto">
<pre className="text-sm font-mono text-neutral-700 dark:text-neutral-300">
{`{
  "url": "https://example.com/movie.mp4",
  "embedTitle": "My Movie",
  "embedDesc": "Watch now"
}`}
</pre>
                </div>
            </section>

             {/* ENDPOINT: LIST */}
             <section id="list" className="mb-16">
                <div className="flex items-center gap-3 mb-4">
                    <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border border-blue-300 dark:border-blue-900/50 px-2 py-1 rounded text-xs font-bold font-mono">GET</span>
                    <h2 className="text-xl font-bold text-neutral-900 dark:text-white font-mono">/api/files</h2>
                </div>
                <p className="text-neutral-600 dark:text-neutral-400 mb-6">Returns a JSON array of your active files.</p>
            </section>

        </div>
      </div>
    </main>
  );
}
