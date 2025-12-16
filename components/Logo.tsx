
import React from 'react';

export const Logo = ({ className = "w-8 h-8" }: { className?: string }) => (
  <div className={`relative ${className} select-none`}>
    {/* 
      Renders the static logo file as requested.
      Ensure 'voltzyblue.png' exists in your /public folder.
    */}
    <img 
      src="/voltzyblue.png" 
      alt="Voltzy" 
      className="w-full h-full object-contain"
      draggable={false}
    />
  </div>
);
