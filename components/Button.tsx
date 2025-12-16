import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  fullWidth = false, 
  className = '', 
  ...props 
}) => {
  const baseStyles = "inline-flex items-center justify-center px-4 py-2 text-sm font-medium tracking-normal focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed rounded-md border transition-all duration-200 ease-out active:scale-[0.98]";
  
  const variants = {
    // Professional: No heavy glow, just solid colors
    primary: "bg-primary-600 text-white border-primary-600 hover:bg-primary-500 hover:border-primary-500 shadow-sm",
    secondary: "bg-black text-neutral-300 border-neutral-700 hover:border-neutral-500 hover:text-white hover:bg-neutral-900",
    danger: "bg-red-950 text-red-400 border-red-900 hover:bg-red-900 hover:border-red-800",
    ghost: "text-neutral-400 border-transparent hover:text-white hover:bg-neutral-900",
  };

  const widthClass = fullWidth ? "w-full" : "";

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${widthClass} ${className}`} 
      {...props}
    >
      {children}
    </button>
  );
};