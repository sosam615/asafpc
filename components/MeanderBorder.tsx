import React from 'react';

export const MeanderBorder = ({ className = "" }: { className?: string }) => {
  return (
    <div className={`w-full h-4 bg-repeat-x ${className}`} 
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M2 2h10v2H4v2h10v2H2v2h10v2H2v2h12V2H2z' fill='%23c05636' fill-opacity='0.2' fill-rule='evenodd'/%3E%3C/svg%3E")`,
        backgroundSize: '20px 20px'
      }}
    />
  );
};