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
    secondary: "bg-neutral-200 dark:bg-black text-neutral-700 dark:text-neutral-300 border-neutral-300 dark:border-neutral-700 hover:border-neutral-400 dark:hover:border-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-300 dark:hover:bg-neutral-900",
    danger: "bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-400 border-red-300 dark:border-red-900 hover:bg-red-200 dark:hover:bg-red-900 hover:border-red-400 dark:hover:border-red-800",
    ghost: "text-neutral-600 dark:text-neutral-400 border-transparent hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900",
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