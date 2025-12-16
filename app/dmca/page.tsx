'use client';

import React from 'react';
import { Header } from '@/components/Header';

export default function DmcaPage() {
  return (
    <main className="min-h-screen bg-black text-neutral-300">
      <Header />
      <div className="container mx-auto px-4 py-16 max-w-3xl">
        <h1 className="text-3xl font-bold text-white mb-8 tracking-tight border-l-4 border-primary-600 pl-4">
          DMCA / Copyright Infringement Policy
        </h1>
        
        <div className="space-y-8 text-sm leading-relaxed text-neutral-400">
          <p>
            Voltzy respects the intellectual property rights of others and expects its users to do the same. 
            In accordance with the Digital Millennium Copyright Act of 1998 ("DMCA"), we will respond expeditiously to claims of copyright infringement committed using the Voltzy service that are reported to our Designated Copyright Agent identified below.
          </p>

          <div className="bg-neutral-900/30 border border-neutral-800 p-6 rounded-xl">
            <h2 className="text-white font-bold text-lg mb-4">Filing a DMCA Notice</h2>
            <p className="mb-4">
              If you are a copyright owner, authorized to act on behalf of one, or authorized to act under any exclusive right under copyright, please report alleged copyright infringements taking place on or through the Site by completing the following DMCA Notice of Alleged Infringement and delivering it to our Designated Copyright Agent.
            </p>
            <p className="mb-4">
              Upon receipt of Notice as described below, Voltzy will take whatever action, in its sole discretion, it deems appropriate, including removal of the challenged content from the Site.
            </p>
          </div>

          <div>
            <h3 className="text-white font-bold text-base mb-2">Required Information</h3>
            <p className="mb-4">To file a notice, you must provide a written communication (by email) that sets forth the items specified below:</p>
            <ul className="list-disc list-outside ml-5 space-y-2 marker:text-primary-600">
              <li>
                Identify the copyrighted work that you claim has been infringed, or - if multiple copyrighted works are covered by this Notice - you may provide a representative list of the copyrighted works that you claim have been infringed.
              </li>
              <li>
                Identify the material or link you claim is infringing (or the subject of infringing activity) and that access to which is to be disabled, including at a minimum, if applicable, the URL of the link shown on the Site where such material may be found.
              </li>
              <li>
                Provide your mailing address, telephone number, and, if available, email address.
              </li>
              <li>
                Include both of the following statements in the body of the Notice:
                <div className="mt-2 pl-4 border-l-2 border-neutral-700 italic text-neutral-500">
                  "I hereby state that I have a good faith belief that the disputed use of the copyrighted material is not authorized by the copyright owner, its agent, or the law (e.g., as a fair use)."
                </div>
                <div className="mt-2 pl-4 border-l-2 border-neutral-700 italic text-neutral-500">
                  "I hereby state that the information in this Notice is accurate and, under penalty of perjury, that I am the owner, or authorized to act on behalf of the owner, of the copyright or of an exclusive right under the copyright that is allegedly infringed."
                </div>
              </li>
              <li>
                Provide your full legal name and your electronic or physical signature.
              </li>
            </ul>
          </div>

          <div className="bg-primary-950/20 border border-primary-900/30 p-6 rounded-xl">
            <h3 className="text-primary-400 font-bold text-base mb-2">Designated Copyright Agent</h3>
            <p>All DMCA notices should be sent via email to:</p>
            <a href="mailto:legal@voltzy.lol" className="text-white font-mono mt-2 block hover:underline">legal@voltzy.lol</a>
          </div>
          
          <p className="text-xs text-neutral-600 mt-8">
            Please note that if you knowingly misrepresent that material or activity on the Service is infringing your copyright, you may be held liable for damages (including costs and attorneys' fees) under Section 512(f) of the DMCA.
          </p>
        </div>
      </div>
    </main>
  );
}