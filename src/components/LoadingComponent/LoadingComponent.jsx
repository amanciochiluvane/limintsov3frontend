import React from 'react';
import './LoadingComponent.css';
import LogoIcon from "../../assets/limintso.png"

const LoadingComponent = () => {
  return (
    <div className="loading-container">
      <div className="loading-logo">
        <img 
          src={LogoIcon}
          alt="Company Logo" 
          className="logo-image"
        />
        <div className="pulse-ring"></div>
      </div>
    </div>
  );
};

export default LoadingComponent;