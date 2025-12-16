
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { FileMetadata } from '../types';
import { formatBytes, formatDate, getDaysUntil } from '../services/utils';
import { Button } from './Button';
import { api } from '../services/api';
import { Logo } from './Logo';
import { ExclamationTriangleIcon } from '@heroicons/react/20/solid';

interface DownloadViewProps {
  file: FileMetadata;
}

// --- AD BLOCK DETECTOR UTILITY ---
const detectAdBlock = async (): Promise<boolean> => {
  return new Promise((resolve) => {
    // Method 1: Bait Element (Standard Detection)
    const bait = document.createElement('div');
    // Common ad classes that blockers target
    bait.className = 'pub_300x250 pub_300x250m pub_728x90 text-ad textAd text_ad text_ads text-ads text-ad-links ad-text adSense adBlock adBox adsbox ad-placement';
    bait.style.width = '1px';
    bait.style.height = '1px';
    bait.style.position = 'absolute';
    bait.style.left = '-10000px';
    bait.style.top = '-1000px';
    document.body.appendChild(bait);

    // Allow a small tick for CSS to apply
    setTimeout(() => {
        const isBlocked = 
            bait.offsetParent === null || 
            bait.offsetHeight === 0 || 
            bait.offsetLeft === 0 || 
            window.getComputedStyle(bait).display === 'none' ||
            window.getComputedStyle(bait).visibility === 'hidden';
        
        document.body.removeChild(bait);
        resolve(isBlocked);
    }, 100);
  });
};

// --- ADSTERRA UNITS CONFIGURATION ---
const AdUnit = ({ zoneId }: { zoneId: string }) => {
  const containerStyle = "flex items-center justify-center bg-transparent overflow-hidden text-[10px] text-neutral-700 font-mono";

  switch (zoneId) {
    
    // 1. POPUNDER (ID: 28090839)
    // Run this generally in the background. Invisible.
    case 'popunder':
      return (
        <div dangerouslySetInnerHTML={{ __html: `
            <script type="text/javascript" src="https://pilesteroidprogramming.com/e5/da/1c/e5da1cbd6c206cc88ccd606a37fc31e6.js"></script>
        `}} />
      );
    
    // 2. SOCIAL BAR (ID: 28097289)
    // Floating notifications / chat heads. High CPM.
    case 'social_bar':
      return (
        <div dangerouslySetInnerHTML={{ __html: `
            <script type="text/javascript" src="https://pilesteroidprogramming.com/c3/58/c7/c358c76f5b6f40fa5f291a85bde075f4.js"></script>
        `}} />
      );

    // 3. NATIVE BANNER (ID: 27947859)
    // Blends into the card content.
    case 'native_banner':
      return (
        <div className="w-full h-full min-h-[100px] relative z-10 flex justify-center items-center">
           <div className="w-full" dangerouslySetInnerHTML={{ __html: `
              <script async="async" data-cfasync="false" src="https://pilesteroidprogramming.com/22f3af78a1b3a328df062ff6c7d1036a/invoke.js"></script>
              <div id="container-22f3af78a1b3a328df062ff6c7d1036a"></div>
           `}} />
        </div>
      );

    // 4. BANNER 728x90 (ID: 28097434)
    // Top placement.
    case 'banner_728':
      return (
        <div className="w-full max-w-[728px] h-[90px] mx-auto overflow-hidden">
           <div className="w-full h-full" dangerouslySetInnerHTML={{ __html: `
                <script type="text/javascript">
                    atOptions = {
                        'key' : '76ec13d8b8cb10c4f4e26518ffa722b4',
                        'format' : 'iframe',
                        'height' : 90,
                        'width' : 728,
                        'params' : {}
                    };
                </script>
                <script type="text/javascript" src="https://pilesteroidprogramming.com/76ec13d8b8cb10c4f4e26518ffa722b4/invoke.js"></script>
           `}} />
        </div>
      );

    default:
      return null;
  }
};

export const DownloadView: React.FC<DownloadViewProps> = ({ file: initialFile }) => {
  const [file, setFile] = useState<FileMetadata | null>(initialFile.id === 'loading' ? null : initialFile);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  
  // AdBlock State
  const [adBlockDetected, setAdBlockDetected] = useState(false);
  const [checkingAdBlock, setCheckingAdBlock] = useState(true);

  useEffect(() => {
    // 1. Run Smart AdBlock Detection
    const checkProtection = async () => {
        const isBlocked = await detectAdBlock();
        if (isBlocked) {
            setAdBlockDetected(true);
        }
        setCheckingAdBlock(false);
    };
    checkProtection();

    // 2. Fetch File Data
    const fetchFreshData = async () => {
        if (initialFile.id && initialFile.id !== 'loading') {
            const fresh = await api.getFile(initialFile.id);
            if (fresh) {
                setFile(fresh);
            } else {
                setError(true);
            }
        }
    };
    fetchFreshData();
  }, [initialFile.id]);

  const handleCopyLink = async () => {
    const url = window.location.href;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    // Strict Lock: Do not allow download if AdBlock is active
    if (adBlockDetected) {
        alert("Please disable adblocker to download file.");
        return;
    }

    if (!file) return;
    const downloadUrl = `/api/download/${file.id}`;
    window.location.href = downloadUrl;
  };

  if (error) {
      return (
        <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4">
             <div className="border border-neutral-800 p-8 text-center bg-neutral-900/30">
                 <h1 className="text-xl font-bold text-white mb-2">404</h1>
                 <p className="text-neutral-500">File not found.</p>
             </div>
        </div>
      );
  }

  // Loading State
  if (!file || checkingAdBlock) {
      return (
        <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4">
            <div className="animate-pulse flex flex-col items-center">
                <p className="text-neutral-600 text-xs font-mono">SECURING CONNECTION...</p>
            </div>
        </div>
      );
  }

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4 relative overflow-x-hidden">
      
      {/* --- INVISIBLE ADS (Always Rendered) --- */}
      <AdUnit zoneId="popunder" />
      <AdUnit zoneId="social_bar" />

      {/* --- TOP BANNER --- */}
      <div className={`mb-8 w-full flex justify-center transition-opacity duration-500 ${adBlockDetected ? 'opacity-0' : 'opacity-100'}`}>
         <AdUnit zoneId="banner_728" />
      </div>

      {/* --- MAIN CONTENT --- */}
      <div className="w-full max-w-lg relative z-10">
        
        {/* Header */}
        <div className={`text-center mb-8 transition-opacity duration-300 ${adBlockDetected ? 'opacity-20 blur-sm' : 'opacity-100'}`}>
          <div className="flex justify-center mb-6">
            <Logo className="w-10 h-10 opacity-90" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2 break-all tracking-tight">{file.name}</h1>
          <p className="text-neutral-500 text-xs font-mono uppercase tracking-widest">{formatBytes(file.size)} • {formatDate(file.uploadedAt)}</p>
        </div>

        {/* ADBLOCK LOCK SCREEN OVERLAY */}
        {adBlockDetected ? (
            <div className="bg-red-950/20 border border-red-900/50 rounded-lg p-8 text-center backdrop-blur-md shadow-2xl relative z-50">
                <div className="flex justify-center mb-4">
                    <ExclamationTriangleIcon className="w-12 h-12 text-red-500 animate-pulse" />
                </div>
                <h2 className="text-xl font-bold text-white mb-2">Adblock Detected</h2>
                <p className="text-neutral-400 text-sm mb-6 max-w-xs mx-auto">
                    We rely on ads to keep file hosting free and fast. Please disable adblocker to download file.
                </p>
                <div className="text-xs text-neutral-600 font-mono uppercase tracking-widest border border-red-900/30 p-2 rounded bg-red-950/10">
                    DOWNLOAD BLOCKED
                </div>
                <button 
                    onClick={() => window.location.reload()} 
                    className="mt-6 text-sm text-white hover:text-primary-400 underline decoration-dotted underline-offset-4"
                >
                    I've disabled it, Refresh Page
                </button>
            </div>
        ) : (
            /* File Card (Visible only if no AdBlock) */
            <div className="bg-black border border-neutral-800 rounded-lg p-0 mb-6 relative">
            
                <div className="grid grid-cols-2 divide-x divide-neutral-800 border-b border-neutral-800">
                    <div className="p-4 text-center">
                        <span className="text-neutral-600 text-[10px] block mb-1 uppercase tracking-wider">Downloads</span>
                        <span className="text-white font-mono text-sm">{file.downloads}</span>
                    </div>
                    <div className="p-4 text-center">
                        <span className="text-neutral-600 text-[10px] block mb-1 uppercase tracking-wider">Expires</span>
                        <span className="text-white font-mono text-sm">{getDaysUntil(file.expiresAt)}</span>
                    </div>
                </div>
                
                <div className="p-6 relative">
                    <div className="relative mb-6">
                        {/* Primary Button */}
                        <Button 
                            fullWidth 
                            onClick={handleDownload}
                            className="h-12 text-sm font-bold rounded-md"
                        >
                            Download File
                        </Button>
                    </div>
                    
                    {/* --- NATIVE BANNER (Inside Card) --- */}
                    <div className="bg-neutral-900/20 rounded border border-neutral-800/50 overflow-hidden min-h-[100px] mt-4">
                        <AdUnit zoneId="native_banner" />
                    </div>
                </div>
            </div>
        )}

        {/* Footer Actions */}
        {!adBlockDetected && (
            <div className="text-center">
                <button
                onClick={handleCopyLink}
                className={`text-[10px] font-mono hover:underline transition-colors uppercase tracking-widest ${copied ? 'text-primary-500' : 'text-neutral-600'}`}
                >
                    {copied ? 'LINK COPIED' : 'COPY LINK'}
                </button>
            </div>
        )}

      </div>
    </div>
  );
};
